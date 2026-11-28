"""Deterministic requirement parser (specs/06). Conservative: anything not understood is an
`unknown` node with its text kept, mixed AND/OR without parentheses is `unknown`, and nothing
is ever dropped. Output is a tree of plain dicts (JSON-serializable).

Node shapes:
  {"op": "all"|"any", "children": [...]}
  {"type": "course", "id": "LE/EECS 2030" | None, "text": "EECS 2030", "resolved": bool, "min_grade": "C"?}
  {"type": "gpa", "min": 5.0, "text": ...}
  {"type": "credits", "min": 6, "text": ...}        # filter text not interpreted
  {"type": "permission", "text": ...}
  {"type": "equivalent", "text": "or equivalent"}
  {"type": "standing", "text": ...}
  {"type": "unknown", "text": ...}
"""

from __future__ import annotations

import re
from collections.abc import Callable
from typing import Any

Node = dict[str, Any]

# --- sectionizer -----------------------------------------------------------------------------

_LABELS: list[tuple[str, str]] = [
    ("prereq_or_coreq", r"pre-?\s?req\w*\s+(?:or|and/or)\s+co-?\s?req\w*"),
    ("prerequisite", r"pre-?\s?req\w*"),
    ("corequisite", r"co-?\s?req\w*"),
    ("exclusion", r"course\s+credit\s+exclusions?"),
    ("crosslist", r"cross-?\s?listed(?:\s+(?:to|with))?"),
    ("previously", r"previously\s+offered\s+as"),
    ("notopen", r"not\s+open\s+to"),
    ("opento", r"open\s+to"),
    ("integrated", r"integrated\s+with"),
    ("note", r"notes?"),
]
_LABEL_RE = re.compile(
    r"(?:(?<=^)|(?<=[\s.;)]))(?P<label>"
    + "|".join(f"(?P<k{i}>{pat})" for i, (_, pat) in enumerate(_LABELS))
    + r")\s*:",
    re.IGNORECASE | re.MULTILINE,
)


def _kind_of(m: re.Match[str]) -> str:
    for i, (kind, _) in enumerate(_LABELS):
        if m.group(f"k{i}"):
            return kind
    raise AssertionError("unreachable")


def split_sections(text: str) -> tuple[str, list[tuple[str, str, str]]]:
    """Split text into (leading body, [(kind, section_text, raw_chunk)]), labels found anywhere.

    raw_chunk is the label plus its text exactly as published (whitespace collapsed); nothing is lost:
    body + every raw_chunk covers the whole input.
    """
    text = text.replace(chr(13) + chr(10), chr(10)).replace(chr(13), chr(10))
    ms = list(_LABEL_RE.finditer(text))
    if not ms:
        return " ".join(text.split()), []
    body = " ".join(text[: ms[0].start()].split())
    out: list[tuple[str, str, str]] = []
    for i, m in enumerate(ms):
        end = ms[i + 1].start() if i + 1 < len(ms) else len(text)
        out.append(
            (_kind_of(m), " ".join(text[m.end() : end].split()), " ".join(text[m.start() : end].split()))
        )
    return body, out


# --- tokenizer -------------------------------------------------------------------------------

_NUMWORDS = {
    "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6, "seven": 7, "eight": 8,
    "nine": 9, "ten": 10, "twelve": 12, "fifteen": 15, "eighteen": 18, "twenty-four": 24,
    "thirty": 30, "sixty": 60,
}  # fmt: skip
_NUM = r"(?:\d+(?:\.\d+)?|" + "|".join(_NUMWORDS) + r")"

_REF = re.compile(
    r"(?:(?P<fac>[A-Z]{2})\s*/\s*)?(?P<subj>[A-Z]{2,6})\s*(?P<num>\d{4}[A-Z]?)(?:\s+(?P<cr>\d+(?:\.\d+)?))?\b"
)
_ABBR_NUM = re.compile(r"(?P<num>\d{4}[A-Z]?)(?:\s+(?P<cr>\d+\.\d+))?\b")
_GRADE = re.compile(
    r"\s*\(?\s*(?:with\s+)?(?:a\s+)?(?:minimum|min\.?)\s+(?:final\s+)?(?:course\s+)?grade(?:\s+of)?\s+"
    r"(?P<g>[A-F]\+?|\d(?:\.\d)?%?)\s*\)?",
    re.IGNORECASE,
)
_PERMISSION = re.compile(
    r"(?:with\s+)?(?:(?:the\s+)?(?:written\s+|prior\s+)?(?:departmental|instructor'?s?|course\s+director'?s?|"
    r"department'?s?|program|school'?s?|director'?s?)\s+)?permission"
    r"(?:\s+(?:of|by|from)\s+(?:the\s+)?[A-Za-z' ]+?(?=\s*[,;(]|\s+or\s|\s+and\s|\.?$))?",
    re.IGNORECASE,
)
_EQUIV = re.compile(r"(?:or\s+)?(?:an?\s+)?(?:approved\s+)?equivalent(?:\s+course)?", re.IGNORECASE)
_GPA = re.compile(
    r"(?:a\s+|an\s+)?(?:(?:major|cumulative|overall|minimum)\s+)*(?:grade point average|GPA)"
    r"(?:\s+of)?(?:\s+(?:at least|minimum of|not less than))?\s*(?P<v>\d+(?:\.\d+)?)(?:\s+or\s+(?:better|higher|above))?",
    re.IGNORECASE,
)
_CREDITS = re.compile(
    rf"(?:a\s+minimum\s+of\s+|at\s+least\s+|minimum\s+of\s+)?(?P<n>{_NUM})\s+(?:university\s+)?credits?\b",
    re.IGNORECASE,
)
_CONN = re.compile(r"\s*(?P<c>and/or|,\s*(?:and|or)\b|;|\band\b|\bor\b|,)\s*", re.IGNORECASE)
_NONE = re.compile(r"^\s*(?:none|n/?a|nil)\.?\s*$", re.IGNORECASE)


def _num(s: str) -> float:
    return float(_NUMWORDS[s.lower()]) if s.lower() in _NUMWORDS else float(s)


Resolver = Callable[[str | None, str, str], str | None]


def _tokenize(text: str, resolve: Resolver) -> list[tuple[str, Any]]:
    """Tokens: ("atom", node) | ("conn", "and"|"or") | ("(", None) | (")", None)."""
    toks: list[tuple[str, Any]] = []
    i, n = 0, len(text)
    last_subj: tuple[str | None, str] | None = None  # for "EECS 1021, 1022"
    unknown: list[str] = []

    def flush() -> None:
        if unknown:
            t = " ".join("".join(unknown).split()).strip(" ,;")
            if t:
                toks.append(("atom", {"type": "unknown", "text": t}))
            unknown.clear()

    while i < n:
        ch = text[i]
        if ch.isspace():
            unknown.append(" ") if unknown else None
            i += 1
            continue
        if ch in "()":
            flush()
            toks.append((ch, None))
            i += 1
            continue
        m = _CONN.match(text, i)
        if m and m.end() > i and ((toks and toks[-1][0] in ("atom", ")")) or unknown):
            c = m.group("c").lower()
            flush()
            if c == ";":
                op = "and"
            elif c == ",":
                op = "list"  # neutral: adopts the explicit connector used in the same group
            elif c == "and/or":
                op = "or"
            else:
                op = "or" if "or" in c else "and"
            toks.append(("conn", op))
            i = m.end()
            continue
        m = _GPA.match(text, i)
        if m:
            flush()
            toks.append(("atom", {"type": "gpa", "min": float(m.group("v")), "text": m.group(0).strip()}))
            i = m.end()
            continue
        m = _CREDITS.match(text, i)
        if m and not _REF.match(text, i):
            flush()
            # absorb the filter phrase up to the next connector at depth 0 so the text stays whole
            j = i + m.end() - i
            k = j
            while k < n and not re.match(r"\s*(?:[;(]|,\s*(?:and|or)\b|\band\b|\bor\b)", text[k:]):
                k += 1
            phrase = " ".join(text[i:k].split()).strip(" ,")
            ments = sorted(
                {r for x in _REF.finditer(phrase) if (r := resolve(x.group("fac"), x.group("subj"), x.group("num")))}
            )
            toks.append(("atom", {"type": "credits", "min": _num(m.group("n")), "text": phrase, "mentions": ments}))
            i = k
            continue
        m = _PERMISSION.match(text, i)
        if m and "permission" in m.group(0).lower():
            flush()
            toks.append(("atom", {"type": "permission", "text": " ".join(m.group(0).split())}))
            i = m.end()
            continue
        m = _EQUIV.match(text, i)
        if m and (i == 0 or text[i - 1].isspace() or text[i - 1] in ",("):
            # "or equivalent" arrives as: conn(or) handled above, so here it is a bare "equivalent"
            flush()
            toks.append(("atom", {"type": "equivalent", "text": m.group(0).strip()}))
            i = m.end()
            continue
        m = _REF.match(text, i)
        if m and (i == 0 or not text[i - 1].isalnum()):
            flush()
            fac, subj, num, cr = m.group("fac"), m.group("subj"), m.group("num"), m.group("cr")
            node = _course_node(fac, subj, num, cr, m.group(0).strip(), resolve)
            i = m.end()
            g = _GRADE.match(text, i)
            if g:
                node["min_grade"] = g.group("g").upper()
                i = g.end()
            toks.append(("atom", node))
            last_subj = (fac, subj)
            continue
        if last_subj and toks and toks[-1][0] == "conn":
            m = _ABBR_NUM.match(text, i)
            if m and not unknown:
                flush()
                node = _course_node(last_subj[0], last_subj[1], m.group("num"), m.group("cr"), m.group(0).strip(), resolve)
                i = m.end()
                g = _GRADE.match(text, i)
                if g:
                    node["min_grade"] = g.group("g").upper()
                    i = g.end()
                toks.append(("atom", node))
                continue
        unknown.append(ch)
        i += 1
    flush()
    return toks


def _course_node(
    fac: str | None, subj: str, num: str, _cr: str | None, text: str, resolve: Resolver
) -> Node:
    cid = resolve(fac, subj, num)
    node: Node = {"type": "course", "id": cid, "text": " ".join(text.split()), "resolved": cid is not None}
    if cid is None and fac:
        node["id"] = f"{fac}/{subj} {num}"  # explicit but outside this catalogue: boundary node
    return node


# --- structure -------------------------------------------------------------------------------


def _unknown(text: str) -> Node:
    return {"type": "unknown", "text": text}


def _mentions(toks: list[tuple[str, Any]]) -> list[str]:
    ids: list[str] = []
    for kind, val in toks:
        if kind == "atom" and val.get("type") == "course" and val.get("resolved"):
            ids.append(val["id"])
        elif kind == "atom":
            ids.extend(val.get("mentions", []))
    return sorted(set(ids))


def _build(toks: list[tuple[str, Any]], raw: str) -> Node:
    """Parse tokens into a tree. Mixed and/or at one level without parentheses => unknown."""
    pos = 0

    def group() -> Node | None:
        nonlocal pos
        atoms: list[Node] = []
        ops: set[str] = set()
        expect_atom = True
        while pos < len(toks):
            kind, val = toks[pos]
            if kind == ")":
                break
            if kind == "(":
                pos += 1
                inner = group()
                if pos < len(toks) and toks[pos][0] == ")":
                    pos += 1
                if inner is not None:
                    atoms.append(inner)
                expect_atom = False
                continue
            if kind == "conn":
                if val != "list":
                    ops.add(val)
                pos += 1
                expect_atom = True
                continue
            atoms.append(val)
            expect_atom = False
            pos += 1
        _ = expect_atom
        if not atoms:
            return None
        if len(atoms) == 1:
            return atoms[0]
        if len(ops) > 1:
            return {**_unknown(raw), "mentions": _mentions(toks)}
        return {"op": "any" if ops == {"or"} else "all", "children": atoms}  # only commas => all

    tree = group()
    while pos < len(toks):  # stray ')' : keep going, never drop text
        pos += 1
        more = group()
        if more is not None:
            tree = {"op": "all", "children": [tree, more] if tree else [more]}
    return tree if tree is not None else _unknown(raw)


def walk(node: Node) -> list[Node]:
    out = [node]
    for c in node.get("children", []):
        out.extend(walk(c))
    return out


def _status(tree: Node) -> str:
    leaves = [n for n in walk(tree) if "children" not in n]
    bad = [n for n in leaves if n.get("type") in ("unknown", "credits", "standing")]
    if not bad:
        return "structured"
    if len(leaves) == 1 and leaves[0].get("type") == "unknown":
        return "unparsed"
    return "partial"


_NOT_A_RULE = re.compile(
    r"^(?:previously offered as|course credit exclusions?|language of instruction|prior to\s+(?:fall|winter|summer)"
    r"|not open to|open to)\b",
    re.IGNORECASE,
)
_NOT_A_RULE_INLINE = re.compile(
    r"\s+(?:course credit exclusions?|previously offered as|language of instruction)\b.*$", re.IGNORECASE
)


_TEMPORAL = re.compile(r"\s*\(?\s*prior to\s+(?:fall|winter|summer)[^)]*?(?:\d{4})\s*\)?", re.IGNORECASE)


def _strip_temporal(sentence: str, notes: list[str]) -> str:
    """"(prior to Summer 2001)" says when the rule applied, not what it requires: keep as a note."""
    for m in _TEMPORAL.finditer(sentence):
        notes.append(m.group(0).strip(" ()"))
    return _TEMPORAL.sub("", sentence).strip(" ,.")


def _split_sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[a-z)\d])\.\s+(?=[A-Z])", text.strip())
    return [p.strip().rstrip(".").strip() for p in parts if p.strip(" .")]


_BARE_LABEL = re.compile(r"^(?:pre-?\s?req\w*|co-?\s?req\w*)\s+(?=[A-Z]{2}\s*/|[A-Z]{2,6}\s*\d{4})", re.IGNORECASE)


def parse_requirement(text: str, resolve: Resolver) -> dict[str, Any]:
    """Parse one requirement section's text. Returns {tree, parse_status, raw_text}."""
    raw = " ".join(text.split())
    # a bare leading label without a colon ("Prerequisites ED/EDST 1000 3.0; ...") is not a requirement
    if not raw or _NONE.match(raw):
        return {"tree": {"op": "all", "children": []}, "parse_status": "structured", "raw_text": raw}
    body = _BARE_LABEL.sub("", raw, count=1)
    sentences = _split_sentences(body)
    # Trailing remarks that are not requirements (kept in raw_text and reported in notes).
    notes = [x for x in sentences[1:] if _NOT_A_RULE.match(x)]
    sentences = [x for i, x in enumerate(sentences) if i == 0 or not _NOT_A_RULE.match(x)]
    if sentences and _NOT_A_RULE_INLINE.search(sentences[0]):
        m = _NOT_A_RULE_INLINE.search(sentences[0])
        assert m
        notes.append(m.group(0).strip())
        sentences[0] = sentences[0][: m.start()].strip(" ,.")
    sentences = [_strip_temporal(x, notes) for x in sentences]
    trees: list[Node] = []
    for s in sentences:
        toks = _tokenize(s, resolve)
        trees.append(_build(toks, s) if toks else _unknown(s))
    tree = trees[0] if len(trees) == 1 else {"op": "all", "children": trees}
    # later sentences usually qualify the first one ("For BCOM students ..."): they stay as
    # parsed children, but any that are not purely structured make the whole rule partial.
    status = _status(tree)
    if len(trees) > 1 and status == "structured":
        status = "partial"
    return {"tree": tree, "parse_status": status, "raw_text": raw, "notes": notes}


def references(tree: Node) -> tuple[list[str], list[str]]:
    """(firm, loose) resolved course ids. Firm = course nodes; loose = mentioned inside text that
    was not structured (unknown/credits nodes). The reverse graph keeps the two apart."""
    firm = sorted({n["id"] for n in walk(tree) if n.get("type") == "course" and n.get("resolved")})
    loose = sorted({m for n in walk(tree) for m in n.get("mentions", [])} - set(firm))
    return firm, loose
