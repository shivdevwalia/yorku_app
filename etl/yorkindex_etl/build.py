"""Build a versioned catalogue schema from fetched records, validate it, and publish atomically.

Flow: load JSONL into schema `cat_<stamp>` -> validate (loss, id drift, orphans, malformed ids)
-> publish by renaming schemas inside one transaction (`catalogue` -> `catalogue_prev`,
`cat_<stamp>` -> `catalogue`). A rejected build is dropped and the live catalogue is untouched.
"""

from __future__ import annotations

import json
import re
import time
from importlib import resources
from pathlib import Path
from typing import Any

import psycopg

from . import PARSER_VERSION
from .normalize import COURSE_REF, parse_course_id
from .requirements import parse_requirement, references, split_sections

LIVE = "catalogue"
PREV = "catalogue_prev"
MAX_LOSS = 0.10  # more than 10% of previous courses missing => reject
_SAFE = re.compile(r"^[a-z0-9_]+$")


class ValidationError(Exception):
    def __init__(self, problems: list[str]) -> None:
        super().__init__("; ".join(problems))
        self.problems = problems


def _ident(name: str) -> str:
    if not _SAFE.match(name):
        raise ValueError(f"unsafe schema name {name!r}")
    return name


def _read_jsonl(path: Path) -> list[dict[str, Any]]:
    return [json.loads(x) for x in path.read_text(encoding="utf-8").split(chr(10)) if x.strip()]


def _calendar_year(meta: dict[str, Any]) -> str:
    title = meta.get("title") or ""
    m = re.search(r"(\d{2})/(\d{2})", title)  # "York FW26/27 Undergrad Calendar"
    return f"20{m[1]}-20{m[2]}" if m else "unknown"


def subject_name(description: str) -> str:
    """"Administrative Studies (ADMS) - Faculty of ..." -> "Administrative Studies"."""
    return re.sub(r"\s*\([A-Za-z0-9]+\)\s*(-.*)?$", "", description).strip() or description


def pick_primary(variants: list[dict[str, Any]]) -> dict[str, Any]:
    """English first, then variants without a language suffix, then lowest pid for determinism."""

    def key(v: dict[str, Any]) -> tuple[int, str]:
        lang = v.get("language")
        rank = 0 if lang == "en" else 1 if lang is None else 2
        return (rank, v["pid"])

    return min(variants, key=key)


def load_into_schema(
    conn: psycopg.Connection[Any], schema: str, data_dir: Path
) -> dict[str, int]:
    schema = _ident(schema)
    meta = json.loads((data_dir / "meta.json").read_text(encoding="utf-8"))
    index = json.loads((data_dir / "index.json").read_text(encoding="utf-8"))
    details = _read_jsonl(data_dir / "details.jsonl")
    year = _calendar_year(meta)

    ddl = resources.files("yorkindex_etl").joinpath("schema.sql").read_text(encoding="utf-8")
    with conn.cursor() as cur:
        cur.execute(f"CREATE SCHEMA {schema}")
        cur.execute(f"SET LOCAL search_path TO {schema}")
        cur.execute(ddl)

        issues: list[tuple[str, str, str]] = []
        by_pid = {d["pid"]: d for d in details}
        for row in index:
            if row["pid"] not in by_pid:
                code = "malformed_id" if not parse_course_id(row.get("catalog_course_id") or "") else "missing_detail"
                issues.append(("error", code, f"{row['pid']} {row.get('catalog_course_id')!r}"))

        groups: dict[str, list[dict[str, Any]]] = {}
        for d in details:
            groups.setdefault(d["course_id"], []).append(d)

        faculties: dict[str, str | None] = {}
        subjects: dict[tuple[str, str], str | None] = {}
        for d in details:
            name = d.get("faculty_name")
            if name and not faculties.get(d["faculty"]):
                faculties[d["faculty"]] = re.sub(r"\s*\([A-Z]{2}\)\s*$", "", name)
            faculties.setdefault(d["faculty"], None)
            desc = d.get("subject_description")
            if desc and not subjects.get((d["faculty"], d["subject"])):
                subjects[(d["faculty"], d["subject"])] = subject_name(desc)
            subjects.setdefault((d["faculty"], d["subject"]), None)

        for code, name in sorted(faculties.items()):
            cur.execute("INSERT INTO faculty (code, name) VALUES (%s, %s)", (code, name))
        for (fac, code), name in sorted(subjects.items()):
            cur.execute("INSERT INTO subject (code, faculty_code, name) VALUES (%s, %s, %s)", (code, fac, name))

        sections_by_course: dict[str, list[tuple[str, str, str]]] = {}
        for cid in sorted(groups):
            variants = groups[cid]
            p = pick_primary(variants)
            # re-derive sections from the stored text so parser improvements apply without re-fetching
            body, secs = split_sections(p["description"] + "\n" + p["raw_requirement_text"])
            p = {**p, "description": body, "raw_requirement_text": "\n".join(c for _, _, c in secs)}
            groups[cid] = [p if v["pid"] == p["pid"] else v for v in variants]
            sections_by_course[cid] = secs
            cur.execute(
                """INSERT INTO course (id, faculty_code, subject_code, number, level, title, credits,
                     language, description, raw_requirement_text, campuses, primary_pid, variant_count,
                     source_url, retrieved_at, calendar_year, parser_version)
                   VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
                (cid, p["faculty"], p["subject"], p["number"], p["level"], p["title"], p["credits"],
                 p["language"], p["description"], p["raw_requirement_text"], p["campuses"], p["pid"],
                 len(variants), p["source_url"], p["retrieved_at"], year, PARSER_VERSION),
            )
            for v in sorted(variants, key=lambda x: x["pid"]):
                cur.execute(
                    """INSERT INTO course_variant (pid, course_id, catalog_course_id, title, credits,
                         language, is_primary, source_url, retrieved_at)
                       VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s)""",
                    (v["pid"], cid, v["catalog_course_id"], v["title"], v["credits"], v["language"],
                     v["pid"] == p["pid"], v["source_url"], v["retrieved_at"]),
                )

        known = set(groups)
        seen_rel: set[tuple[str, str, str]] = set()
        for cid in sorted(groups):
            rels = [
                {"kind": kind, "target": f"{m[1]}/{m[2]} {m[3]}", "source_text": chunk}
                for kind, text, chunk in sections_by_course[cid]
                if kind in ("exclusion", "crosslist")
                for m in COURSE_REF.finditer(text)
            ]
            for r in rels:
                key = (cid, r["target"], r["kind"])
                if key in seen_rel or r["target"] == cid:
                    continue
                seen_rel.add(key)
                is_known = r["target"] in known
                cur.execute(
                    """INSERT INTO course_relation (from_course, to_course, kind, source_text, target_known)
                       VALUES (%s,%s,%s,%s,%s)""",
                    (cid, r["target"], r["kind"], r["source_text"], is_known),
                )
                if not is_known:
                    issues.append(("warning", "unknown_relation_target", f"{cid} -> {r['target']} ({r['kind']})"))

        by_code: dict[tuple[str, str], list[str]] = {}
        for cid in known:
            fac_subj, num = cid.rsplit(" ", 1)
            by_code.setdefault((fac_subj.split("/")[1], num), []).append(cid)

        def resolve(fac: str | None, subj: str, num: str) -> str | None:
            if fac:
                cand = f"{fac}/{subj} {num}"
                return cand if cand in known else None
            c = by_code.get((subj, num), [])
            return c[0] if len(c) == 1 else None  # ambiguous or unknown => unresolved

        parse_counts = {"structured": 0, "partial": 0, "unparsed": 0}
        unlock_rows: dict[tuple[str, str, str], bool] = {}
        for cid in sorted(groups):
            for ord_, (kind, text, _chunk) in enumerate(
                sec for sec in sections_by_course[cid] if sec[0] in ("prerequisite", "corequisite", "prereq_or_coreq")
            ):
                req = parse_requirement(text, resolve)
                parse_counts[req["parse_status"]] += 1
                cur.execute(
                    """INSERT INTO requirement (course_id, kind, ord, tree, parse_status, raw_text, parser_version)
                       VALUES (%s,%s,%s,%s,%s,%s,%s)""",
                    (cid, kind, ord_, json.dumps(req["tree"]), req["parse_status"], req["raw_text"], PARSER_VERSION),
                )
                firm, loose = references(req["tree"])
                for ref, is_firm in [(x, True) for x in firm] + [(x, False) for x in loose]:
                    if ref != cid:
                        ukey = (ref, cid, kind)
                        unlock_rows[ukey] = unlock_rows.get(ukey, False) or is_firm
        for (frm, to, kind), is_firm in sorted(unlock_rows.items()):
            cur.execute(
                "INSERT INTO course_unlock (from_course, to_course, kind, firm) VALUES (%s,%s,%s,%s)",
                (frm, to, kind, is_firm),
            )

        cur.execute("UPDATE subject s SET course_count = (SELECT count(*) FROM course c WHERE c.subject_code = s.code AND c.faculty_code = s.faculty_code)")
        cur.execute("UPDATE faculty f SET course_count = (SELECT count(*) FROM course c WHERE c.faculty_code = f.code)")
        for k, v in {
            "catalog_id": meta["catalog_id"],
            "calendar_year": year,
            "calendar_title": meta.get("title") or "",
            "index_count": str(len(index)),
            "retrieved_at": meta["retrieved_at"],
            "parser_version": PARSER_VERSION,
            "parse_counts": json.dumps(parse_counts),
            "built_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        }.items():
            cur.execute("INSERT INTO catalogue_meta (key, value) VALUES (%s, %s)", (k, v))
        for sev, code, detail in issues:
            cur.execute("INSERT INTO build_issue (severity, code, detail) VALUES (%s,%s,%s)", (sev, code, detail))

        cur.execute("SELECT count(*) FROM course")
        n_courses = cur.fetchone()[0]  # type: ignore[index]
    return {"courses": n_courses, "index": len(index), "details": len(details), "issues": len(issues)}


def validate_schema(conn: psycopg.Connection[Any], schema: str, live_exists: bool) -> list[str]:
    """Return a list of blocking problems (empty means publishable)."""
    schema = _ident(schema)
    problems: list[str] = []
    with conn.cursor() as cur:
        cur.execute(f"SELECT count(*) FROM {schema}.course")
        n = cur.fetchone()[0]  # type: ignore[index]
        if n == 0:
            problems.append("no courses in new build")
        cur.execute(f"SELECT count(*) FROM {schema}.build_issue WHERE severity = 'error'")
        errs = cur.fetchone()[0]  # type: ignore[index]
        if errs:
            cur.execute(f"SELECT code, detail FROM {schema}.build_issue WHERE severity='error' ORDER BY id LIMIT 5")
            sample = "; ".join(f"{c}: {d}" for c, d in cur.fetchall())
            problems.append(f"{errs} error issue(s), e.g. {sample}")
        cur.execute(f"SELECT count(*) FROM {schema}.course_variant v LEFT JOIN {schema}.course c ON c.id = v.course_id WHERE c.id IS NULL")
        if cur.fetchone()[0]:  # type: ignore[index]
            problems.append("dangling course_variant rows")
        cur.execute(f"SELECT count(*) FROM {schema}.course WHERE raw_requirement_text IS NULL OR title = ''")
        if cur.fetchone()[0]:  # type: ignore[index]
            problems.append("courses with empty title or null requirement text")
        if live_exists:
            cur.execute(f"SELECT count(*) FROM {LIVE}.course")
            old_n = cur.fetchone()[0]  # type: ignore[index]
            if old_n and n < old_n * (1 - MAX_LOSS):
                problems.append(f"course count dropped from {old_n} to {n} (more than {MAX_LOSS:.0%})")
            cur.execute(f"SELECT count(*) FROM {LIVE}.course o WHERE NOT EXISTS (SELECT 1 FROM {schema}.course c WHERE c.id = o.id)")
            missing = cur.fetchone()[0]  # type: ignore[index]
            if old_n and missing > old_n * MAX_LOSS:
                problems.append(f"id drift: {missing} of {old_n} previous course ids are missing")
    return problems


def _schema_exists(conn: psycopg.Connection[Any], name: str) -> bool:
    with conn.cursor() as cur:
        cur.execute("SELECT 1 FROM information_schema.schemata WHERE schema_name = %s", (name,))
        return cur.fetchone() is not None


def build_and_publish(database_url: str, data_dir: Path, stamp: str | None = None) -> dict[str, Any]:
    stamp = stamp or time.strftime("%Y%m%dt%H%M%S", time.gmtime())
    schema = _ident(f"cat_{stamp}")
    with psycopg.connect(database_url) as conn:
        live_exists = _schema_exists(conn, LIVE)
        try:
            with conn.transaction():
                stats = load_into_schema(conn, schema, data_dir)
        except Exception:
            conn.execute(f"DROP SCHEMA IF EXISTS {schema} CASCADE")
            conn.commit()
            raise
        problems = validate_schema(conn, schema, live_exists)
        if problems:
            conn.execute(f"DROP SCHEMA {schema} CASCADE")
            conn.commit()
            raise ValidationError(problems)
        with conn.transaction():
            conn.execute(f"DROP SCHEMA IF EXISTS {PREV} CASCADE")
            if live_exists:
                conn.execute(f"ALTER SCHEMA {LIVE} RENAME TO {PREV}")
            conn.execute(f"ALTER SCHEMA {schema} RENAME TO {LIVE}")
    return {"published": True, **stats}
