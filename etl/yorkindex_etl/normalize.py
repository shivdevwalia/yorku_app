"""Normalize Kuali course identifiers and records (specs/03 quirks, specs/04 model)."""

from __future__ import annotations

import re
from dataclasses import dataclass
from typing import Any

# Examples seen in the live index: "AP/ADMB2510", "AP/ADMS3000 Cr=3.00 EN", "AP/CH  3900 Cr=3.00 CH", "LE/ENG " (trailing space).
_ID_RE = re.compile(
    r"^\s*(?P<faculty>[A-Z]{2})/(?P<subject>[A-Z]{2,6}?)\s*(?P<number>\d{4}[A-Z]?)"
    r"(?:\s+\d+\.\d\d)?(?:\s+[Cc][Rr]=\s*(?P<credits>\d+(?:\.\d+)?))?(?:\s*(?P<lang>[A-Z]{2}))?\s*$"
)


@dataclass(frozen=True)
class ParsedId:
    faculty: str
    subject: str
    number: str
    credits: str | None  # from a "Cr=" suffix, when present
    language: str | None  # "en" / "fr" from an EN/FR suffix, when present

    @property
    def canonical(self) -> str:
        return f"{self.faculty}/{self.subject} {self.number}"

    @property
    def level(self) -> int:
        return int(self.number[0])


def parse_course_id(raw: str) -> ParsedId | None:
    """Return the parsed id, or None when the text does not match (caller must quarantine it)."""
    m = _ID_RE.match(raw or "")
    if not m:
        return None
    credits = m["credits"]
    if credits is not None:
        credits = f"{float(credits):.2f}"
    lang = m["lang"].lower() if m["lang"] else None
    return ParsedId(m["faculty"], m["subject"], m["number"], credits, lang)


_LANG_NAMES = {"english": "en", "french": "fr", "français": "fr"}


def language_code(detail_language: str | None, suffix_lang: str | None) -> str | None:
    if suffix_lang:
        return suffix_lang
    if detail_language:
        return _LANG_NAMES.get(detail_language.strip().lower())
    return None


def _clean(text: str | None) -> str:
    """Normalize line endings and trailing whitespace, keep content verbatim otherwise."""
    if not text:
        return ""
    lines = [ln.rstrip() for ln in text.replace("\r\n", "\n").replace("\r", "\n").split("\n")]
    return "\n".join(lines).strip()


# Lines in the description that carry requirement-type text. Raw lines are kept verbatim.
_REQ_LINE = re.compile(
    r"^\s*(pre-?\s?requisites?|co-?\s?requisites?|course credit exclusions?|cross-?listed|"
    r"integrated with|open to|note|notes)\b",
    re.IGNORECASE,
)
_EXCL_LINE = re.compile(r"^\s*course credit exclusions?\b", re.IGNORECASE)
_XLIST_LINE = re.compile(r"^\s*cross-?listed( to| with)?\b", re.IGNORECASE)
_COURSE_REF = re.compile(r"\b([A-Z]{2})/([A-Z]{2,6})\s*(\d{4}[A-Z]?)(?:\s+\d+\.\d\d)?")


def split_description(description: str) -> tuple[str, str]:
    """Return (description_body, raw_requirement_text). Nothing is dropped: every line goes to one."""
    body: list[str] = []
    req: list[str] = []
    for line in _clean(description).split("\n"):
        if not line.strip():
            continue
        (req if _REQ_LINE.match(line) else body).append(line.strip())
    return "\n".join(body), "\n".join(req)


def extract_relations(raw_requirement_text: str) -> list[dict[str, str | None]]:
    """Exclusion and cross-list relations. Each keeps its full source line."""
    out: list[dict[str, str | None]] = []
    for line in raw_requirement_text.split("\n"):
        if _EXCL_LINE.match(line):
            kind = "exclusion"
        elif _XLIST_LINE.match(line):
            kind = "crosslist"
        else:
            continue
        for m in _COURSE_REF.finditer(line):
            out.append({"kind": kind, "target": f"{m[1]}/{m[2]} {m[3]}", "source_text": line})
    return out


def normalize_detail(detail: dict[str, Any]) -> dict[str, Any] | None:
    """Reduce one Kuali course detail response to the fields we store. None => quarantine."""
    parsed = parse_course_id(str(detail.get("__catalogCourseId", "")))
    if parsed is None or not detail.get("pid") or not detail.get("title"):
        return None
    credits_obj = detail.get("credits") or {}
    inner = credits_obj.get("credits") or {}
    value = credits_obj.get("value") or parsed.credits
    description = detail.get("description") or ""
    body, req = split_description(description)
    subj = detail.get("subjectCode") or {}
    campus = detail.get("campusLocation") or {}
    return {
        "pid": detail["pid"],
        "catalog_course_id": detail["__catalogCourseId"],
        "course_id": parsed.canonical,
        "faculty": parsed.faculty,
        "subject": parsed.subject,
        "number": parsed.number,
        "level": parsed.level,
        "title": _clean(detail["title"]),
        "credits": f"{float(value):.2f}" if value not in (None, "") else None,
        "credits_min": inner.get("min"),
        "credits_max": inner.get("max"),
        "language": language_code(
            (detail.get("languageOfInstruction") or {}).get("name"), parsed.language
        ),
        "description": body,
        "raw_requirement_text": req,
        "campuses": sorted(k for k, v in campus.items() if v is True),
        "faculty_name": (detail.get("groupFilter2") or {}).get("name"),
        "subject_description": subj.get("description"),
        "date_start": detail.get("dateStart"),
        "relations": extract_relations(req),
    }
