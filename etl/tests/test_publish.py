"""Publish tests need Postgres (docker compose up -d db). Skipped, not faked, when it is unreachable."""

import json
import os
from pathlib import Path

import psycopg
import pytest

from yorkindex_etl.build import ValidationError, build_and_publish

ADMIN_URL = os.environ.get(
    "TEST_ADMIN_URL", "postgresql://yorkindex:yorkindex_dev@localhost:5433/yorkindex"
)
# Tests use their own database so they never wipe the dev catalogue.
URL = ADMIN_URL.rsplit("/", 1)[0] + "/yorkindex_test"


def _reachable() -> bool:
    try:
        with psycopg.connect(ADMIN_URL, connect_timeout=2, autocommit=True) as c:
            exists = c.execute("select 1 from pg_database where datname='yorkindex_test'").fetchone()
            if not exists:
                c.execute("CREATE DATABASE yorkindex_test")
        psycopg.connect(URL, connect_timeout=2).close()
        return True
    except psycopg.Error:
        return False


pytestmark = pytest.mark.skipif(not _reachable(), reason="Postgres not reachable")


def _detail(pid, cid, title, lang="en", credits="3.00", req=""):
    from yorkindex_etl.normalize import normalize_detail

    d = normalize_detail(
        {
            "__catalogCourseId": cid,
            "pid": pid,
            "title": title,
            "credits": {"value": credits},
            "description": "About.\n" + req,
            "languageOfInstruction": {"name": "English" if lang == "en" else "French"},
            "groupFilter2": {"name": "Faculty of Science (SC)"},
            "subjectCode": {"description": "Math (MATH)"},
        }
    )
    assert d
    d["source_url"] = f"https://york.kuali.co/x/{pid}"
    d["retrieved_at"] = "2026-11-28T00:00:00Z"
    return d


def _write(dir_: Path, details, index_extra=()):
    dir_.mkdir(parents=True, exist_ok=True)
    (dir_ / "meta.json").write_text(
        json.dumps({"catalog_id": "t", "title": "York FW26/27 Undergrad Calendar", "retrieved_at": "2026-11-28T00:00:00Z"})
    )
    idx = [{"pid": d["pid"], "catalog_course_id": d["catalog_course_id"]} for d in details]
    idx += list(index_extra)
    (dir_ / "index.json").write_text(json.dumps(idx))
    (dir_ / "details.jsonl").write_text("\n".join(json.dumps(d) for d in details) + "\n")


@pytest.fixture(autouse=True)
def clean():
    def wipe():
        with psycopg.connect(URL, autocommit=True) as c:
            for s in ("catalogue", "catalogue_prev"):
                c.execute(f"DROP SCHEMA IF EXISTS {s} CASCADE")
            for (s,) in c.execute("select schema_name from information_schema.schemata where schema_name like 'cat\\_%'").fetchall():
                c.execute(f"DROP SCHEMA {s} CASCADE")

    wipe()
    yield
    wipe()


def _count():
    with psycopg.connect(URL) as c:
        return c.execute("select count(*) from catalogue.course").fetchone()[0]


def _many(n):
    return [_detail(f"p{i}", f"SC/MATH{1000 + i}", f"Course {i}") for i in range(n)]


def test_publish_groups_variants_and_keeps_provenance(tmp_path):
    ds = [
        _detail("a", "SC/MATH1000 Cr=3.00 EN", "Calc", req="Course credit exclusions: SC/MATH 2000 3.00."),
        _detail("b", "SC/MATH1000 Cr=6.00 EN", "Calc", credits="6.00"),
        _detail("c", "SC/MATH1000 Cr=3.00 FR", "Calcul", lang="fr"),
        _detail("d", "SC/MATH2000", "Next"),
    ]
    _write(tmp_path, ds)
    r = build_and_publish(URL, tmp_path, stamp="t1")
    assert r["published"] and r["courses"] == 2
    with psycopg.connect(URL) as c:
        row = c.execute("select variant_count, primary_pid, source_url, calendar_year, parser_version from catalogue.course where id='SC/MATH 1000'").fetchone()
        assert row[0] == 3 and row[1] == "a" and row[2] and row[3] == "2026-2027" and row[4]
        assert c.execute("select count(*) from catalogue.course_variant where course_id='SC/MATH 1000'").fetchone()[0] == 3
        rel = c.execute("select kind,to_course,target_known from catalogue.course_relation").fetchall()
        assert rel == [("exclusion", "SC/MATH 2000", True)]


def test_mass_loss_is_rejected_and_live_catalogue_untouched(tmp_path):
    _write(tmp_path / "good", _many(20))
    build_and_publish(URL, tmp_path / "good", stamp="g1")
    _write(tmp_path / "bad", _many(10))  # 50% drop
    with pytest.raises(ValidationError) as e:
        build_and_publish(URL, tmp_path / "bad", stamp="b1")
    assert any("dropped" in p for p in e.value.problems)
    assert _count() == 20
    with psycopg.connect(URL) as c:
        assert c.execute("select count(*) from information_schema.schemata where schema_name like 'cat\\_%'").fetchone()[0] == 0


def test_missing_detail_for_indexed_course_is_rejected(tmp_path):
    ds = _many(5)
    _write(tmp_path, ds, index_extra=[{"pid": "zz", "catalog_course_id": "SC/MATH9999"}])
    with pytest.raises(ValidationError):
        build_and_publish(URL, tmp_path, stamp="m1")


def test_malformed_id_in_index_is_rejected(tmp_path):
    _write(tmp_path, _many(5), index_extra=[{"pid": "zz", "catalog_course_id": "garbage"}])
    with pytest.raises(ValidationError) as e:
        build_and_publish(URL, tmp_path, stamp="m2")
    assert "malformed_id" in " ".join(e.value.problems)


def test_republish_swaps_atomically_and_keeps_previous(tmp_path):
    _write(tmp_path / "a", _many(10))
    build_and_publish(URL, tmp_path / "a", stamp="r1")
    _write(tmp_path / "b", _many(11))
    build_and_publish(URL, tmp_path / "b", stamp="r2")
    assert _count() == 11
    with psycopg.connect(URL) as c:
        assert c.execute("select count(*) from catalogue_prev.course").fetchone()[0] == 10


def test_rebuild_is_deterministic(tmp_path):
    _write(tmp_path, _many(15))
    build_and_publish(URL, tmp_path, stamp="d1")
    with psycopg.connect(URL) as c:
        first = c.execute("select id,title,credits,primary_pid from catalogue.course order by id").fetchall()
    build_and_publish(URL, tmp_path, stamp="d2")
    with psycopg.connect(URL) as c:
        second = c.execute("select id,title,credits,primary_pid from catalogue.course order by id").fetchall()
    assert first == second


def test_full_text_search_finds_by_code_and_title(tmp_path):
    _write(tmp_path, [_detail("a", "SC/MATH1000", "Differential Calculus"), _detail("b", "SC/MATH2000", "Linear Algebra")])
    build_and_publish(URL, tmp_path, stamp="s1")
    with psycopg.connect(URL) as c:
        q = lambda t: [r[0] for r in c.execute("select id from catalogue.course where search @@ websearch_to_tsquery('english', %s)", (t,)).fetchall()]
        assert q("calculus") == ["SC/MATH 1000"]


def test_requirements_and_reverse_graph_are_stored(tmp_path):
    ds = [
        _detail("a", "SC/MATH1000", "Calc"),
        _detail("b", "SC/MATH2000", "Next", req="Prerequisite: SC/MATH 1000 3.00 or permission of the department. Course credit exclusion: SC/MATH 1000 3.00."),
        _detail("c", "SC/MATH3000", "Mixed", req="Prerequisite: SC/MATH 1000 3.00 or SC/MATH 2000 3.00 and SC/MATH 2000 3.00."),
    ]
    _write(tmp_path, ds)
    build_and_publish(URL, tmp_path, stamp="q1")
    with psycopg.connect(URL) as c:
        reqs = c.execute("select course_id, parse_status from catalogue.requirement order by course_id").fetchall()
        assert reqs == [("SC/MATH 2000", "structured"), ("SC/MATH 3000", "unparsed")]
        unlocks = c.execute("select from_course, to_course, firm from catalogue.course_unlock order by 1, 2").fetchall()
        # structured rule gives a firm edge; the mixed and/or rule only gives loose mentions
        assert ("SC/MATH 1000", "SC/MATH 2000", True) in unlocks
        assert ("SC/MATH 1000", "SC/MATH 3000", False) in unlocks
        # the exclusion written in the same paragraph is a relation, not a requirement
        assert c.execute("select count(*) from catalogue.course_relation where kind='exclusion' and from_course='SC/MATH 2000'").fetchone()[0] == 1


def test_same_subject_code_in_two_faculties(tmp_path):
    a = _detail("a", "SC/MATH1000", "Calc")
    b = _detail("b", "SC/MATH2000", "Next")
    g = _detail("g", "GL/MATH1000", "Calcul")
    g["faculty"], g["course_id"] = "GL", "GL/MATH 1000"
    g["catalog_course_id"] = "GL/MATH1000"
    _write(tmp_path, [a, b, g])
    build_and_publish(URL, tmp_path, stamp="f1")
    with psycopg.connect(URL) as c:
        assert c.execute("select count(*) from catalogue.subject where code='MATH'").fetchone()[0] == 2
        assert c.execute("select count(*) from catalogue.course").fetchone()[0] == 3
