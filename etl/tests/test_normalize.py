from yorkindex_etl.build import subject_name
from yorkindex_etl.normalize import (
    extract_relations,
    normalize_detail,
    parse_course_id,
    split_description,
)


def test_plain_id():
    p = parse_course_id("LE/EECS2030")
    assert p and p.canonical == "LE/EECS 2030" and p.level == 2


def test_trailing_whitespace_and_padded_subject():
    p = parse_course_id("AP/IT  2030 Cr=6.00 IT")
    assert p and p.canonical == "AP/IT 2030" and p.credits == "6.00" and p.language == "it"


def test_credit_and_language_suffix():
    p = parse_course_id("AP/ADMS3000 Cr=3.00 EN")
    assert p and p.canonical == "AP/ADMS 3000" and p.credits == "3.00" and p.language == "en"


def test_odd_suffix_spacing_seen_in_live_index():
    for raw in ["GL/HIST3628 Cr=6.00EN", "GL/FRAN2260 3.00 Cr=3.00 FR", "GL/EN  2903 Cr= 3.00 EN"]:
        assert parse_course_id(raw), raw


def test_lowercase_cr_and_letter_suffix_number():
    assert parse_course_id("AP/ANTH4320 CR=3.00 EN")
    p = parse_course_id("SC/PHYS1010A")
    assert p and p.number == "1010A"


def test_malformed_returns_none():
    assert parse_course_id("LE/ENG ") is None
    assert parse_course_id("") is None
    assert parse_course_id("not a course") is None


def test_variants_share_canonical_id_but_differ_in_credits():
    a = parse_course_id("AP/ANTH2100 Cr=3.00 EN")
    b = parse_course_id("AP/ANTH2100 Cr=6.00 EN")
    assert a and b and a.canonical == b.canonical and a.credits != b.credits


def test_description_split_keeps_every_line():
    text = (
        "Intro to things.   \r\nPrerequisite: LE/EECS 1020 3.00.\r\n"
        "Course credit exclusions: AP/ADMS 1500 3.00, GL/ECON 2720 3.00.\r\nOpen to: Majors.\r\n"
    )
    body, req = split_description(text)
    assert body == "Intro to things."
    assert req.split("\n") == [
        "Prerequisite: LE/EECS 1020 3.00.",
        "Course credit exclusions: AP/ADMS 1500 3.00, GL/ECON 2720 3.00.",
        "Open to: Majors.",
    ]


def test_misspelled_prerequisite_label_is_kept_as_requirement_text():
    _, req = split_description("Pre-requisite: MATH 1300.\nPre requisite: MATH 1310.")
    assert "Pre-requisite" in req and "Pre requisite" in req


def test_relations_exclusion_and_crosslist_stay_distinct():
    req = (
        "Course credit exclusions: AP/ADMS 1500 3.00, GL/ECON 2720 3.00.\n"
        "Cross-listed to: GL/EN 3000 3.00."
    )
    rels = extract_relations(req)
    assert [(r["kind"], r["target"]) for r in rels] == [
        ("exclusion", "AP/ADMS 1500"),
        ("exclusion", "GL/ECON 2720"),
        ("crosslist", "GL/EN 3000"),
    ]


def test_normalize_detail_matches_live_shape():
    detail = {
        "__catalogCourseId": "AP/ADMB2510",
        "pid": "rkFUfEtjb",
        "title": "Bridging Course",
        "credits": {"credits": {"min": "3", "max": "3"}, "value": "3.00"},
        "description": "Text.\r\nCourse credit exclusions: AP/ADMS 1500 3.00.\r\n",
        "campusLocation": {"keele": True, "glendon": False},
        "languageOfInstruction": {"name": "English"},
        "groupFilter2": {"name": "Faculty of Liberal Arts & Professional Studies (AP)"},
    }
    n = normalize_detail(detail)
    assert n and n["course_id"] == "AP/ADMB 2510" and n["credits"] == "3.00"
    assert n["language"] == "en" and n["campuses"] == ["keele"]
    assert n["relations"][0]["target"] == "AP/ADMS 1500"


def test_normalize_detail_quarantines_bad_records():
    assert normalize_detail({"__catalogCourseId": "garbage", "pid": "x", "title": "t"}) is None
    assert normalize_detail({"__catalogCourseId": "LE/EECS2030", "pid": "", "title": "t"}) is None


def test_subject_name_strips_code_and_faculty_suffix():
    assert subject_name("Administrative Studies (ADMS) - Faculty of Liberal Arts and Professional Studies") == "Administrative Studies"
    assert subject_name("Plain Name") == "Plain Name"
