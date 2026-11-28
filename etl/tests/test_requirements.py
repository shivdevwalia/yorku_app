from yorkindex_etl.requirements import parse_requirement, references, split_sections


def resolve(fac, subj, num):
    """Pretend catalogue: every explicit faculty resolves; bare codes resolve to AP."""
    return f"{fac or 'AP'}/{subj} {num}"


def course(cid, **kw):
    return {"type": "course", "id": cid, "resolved": True, **kw}


def strip(node):
    """Drop display-only 'text' so tests compare structure."""
    if isinstance(node, dict):
        return {k: strip(v) for k, v in node.items() if k != "text"}
    if isinstance(node, list):
        return [strip(x) for x in node]
    return node


def tree(text):
    return strip(parse_requirement(text, resolve)["tree"])


def status(text):
    return parse_requirement(text, resolve)["parse_status"]


def test_sections_found_mid_line_and_nothing_lost():
    text = "Intro. Prerequisite: A 1000 3.00. Course credit exclusion: B 2000 3.00. Note: hello."
    body, secs = split_sections(text)
    assert body == "Intro."
    assert [k for k, _, _ in secs] == ["prerequisite", "exclusion", "note"]
    assert "B 2000" in secs[1][1]
    assert " ".join([body] + [c for _, _, c in secs]) == text


def test_label_typos_and_prereq_or_coreq():
    _, secs = split_sections("Prerequiste: X. Co-requsitie: Y. Prerequisite or corequisite: Z.")
    assert [k for k, _, _ in secs] == ["prerequisite", "corequisite", "prereq_or_coreq"]


def test_prose_mentioning_prerequisite_without_colon_is_not_a_section():
    body, secs = split_sections("There are no prerequisites for this course.")
    assert secs == [] and "no prerequisites" in body


def test_single_course_with_grade():
    assert tree("AP/FR 2200 6.00 with a minimum grade of C.") == course("AP/FR 2200", min_grade="C")


def test_grade_in_parentheses():
    t = tree("AP/FR 1080 6.00 (with a minimum grade of C+) or AP/FR 1081 3.00")
    assert t["op"] == "any" and t["children"][0]["min_grade"] == "C+"


def test_or_with_permission():
    t = tree("AP/GKM 2010 3.00 or permission by the department.")
    assert t["op"] == "any"
    assert t["children"][0]["id"] == "AP/GKM 2010"
    assert t["children"][1]["type"] == "permission"
    assert status("AP/GKM 2010 3.00 or permission by the department.") == "structured"


def test_or_equivalent():
    t = tree("AP/ECON 3210 3.00 or AP/ECON 3500 3.00 or equivalent.")
    assert [c.get("type") for c in t["children"]] == ["course", "course", "equivalent"]


def test_abbreviated_alternatives_share_the_subject():
    t = tree("LE/EECS 1021 3.00, 1022 3.00 or 1023")
    assert t == {
        "op": "any",
        "children": [course("LE/EECS 1021"), course("LE/EECS 1022"), course("LE/EECS 1023")],
    }


def test_bare_subject_codes_without_faculty():
    t = tree("GWST1501 9.00 or GWST1502 6.00")
    assert [c["id"] for c in t["children"]] == ["AP/GWST 1501", "AP/GWST 1502"]


def test_and_list():
    t = tree("AP/HRM 2600 3.00, AP/HRM 3410 3.00 and AP/HRM 3490 3.00.")
    assert t["op"] == "all" and len(t["children"]) == 3


def test_parentheses_group_and_or():
    t = tree("(LE/EECS 1021 3.00 or LE/EECS 1022 3.00) and LE/MATH 1090 3.00")
    assert t["op"] == "all"
    assert t["children"][0]["op"] == "any" and t["children"][1]["id"] == "LE/MATH 1090"


def test_mixed_and_or_without_parentheses_is_unknown_not_guessed():
    text = "LE/EECS 1021 3.00 or LE/EECS 1022 3.00 and LE/MATH 1090 3.00"
    r = parse_requirement(text, resolve)
    assert r["tree"]["type"] == "unknown" and r["parse_status"] == "unparsed"
    assert r["raw_text"] == text
    assert r["tree"]["mentions"] == ["LE/EECS 1021", "LE/EECS 1022", "LE/MATH 1090"]


def test_unresolved_reference_is_a_boundary_node_not_an_error():
    r = parse_requirement("XX/FAKE 1000 3.00", lambda f, s, n: None)
    node = r["tree"]
    assert node["type"] == "course" and node["resolved"] is False and node["id"] == "XX/FAKE 1000"
    assert references(r["tree"]) == ([], [])


def test_none_means_no_requirement():
    r = parse_requirement("None.", resolve)
    assert r["tree"] == {"op": "all", "children": []} and r["parse_status"] == "structured"


def test_credits_phrase_is_partial_and_keeps_text():
    r = parse_requirement("66 credits including AP/ADMS 2400 3.00.", resolve)
    assert r["parse_status"] == "partial"
    node = r["tree"]
    assert node["type"] == "credits" and node["min"] == 66 and "ADMS 2400" in node["text"]
    assert references(r["tree"]) == ([], ["AP/ADMS 2400"])


def test_gpa_is_not_a_course_grade():
    t = tree("LE/EECS 1021 3.00 and a major GPA of at least 4.50")
    assert t["children"][1] == {"type": "gpa", "min": 4.5}


def test_second_sentence_makes_rule_partial():
    r = parse_requirement("AP/ADMS 2400 3.00. For BCOM students only.", resolve)
    assert r["parse_status"] == "partial"
    assert r["tree"]["op"] == "all"


def test_unrecognized_text_is_unknown_and_kept():
    r = parse_requirement("Enrolment in the Honours program", resolve)
    assert r["tree"]["type"] == "unknown" and r["parse_status"] == "unparsed"
    assert "Honours" in r["raw_text"]


def test_references_firm_and_loose():
    r = parse_requirement("AP/AA 1000 3.00 or AP/BB 1000 3.00", resolve)
    assert references(r["tree"]) == (["AP/AA 1000", "AP/BB 1000"], [])


def test_trailing_non_rule_remarks_go_to_notes_and_stay_in_raw_text():
    text = "AP/AA 1000 6.00 or permission of the department. Course credit exclusion AS/IT 4120 6.00"
    r = parse_requirement(text, resolve)
    assert r["parse_status"] == "structured"
    assert r["raw_text"] == text
    assert r["notes"] and "exclusion" in r["notes"][0].lower()
    r2 = parse_requirement("AP/AA 1000 3.00. Previously offered as AP/BB 3563 6.00.", resolve)
    assert r2["parse_status"] == "structured" and r2["notes"]


def test_prior_to_season_year_is_a_note_not_unknown():
    r = parse_requirement("AK/ADMS 2600 3.00 or AK/ADMS 3480 3.00 (prior to Summer 2001).", resolve)
    assert r["parse_status"] == "structured"
    assert r["notes"] == ["prior to Summer 2001"]
    assert r["tree"]["op"] == "any" and len(r["tree"]["children"]) == 2


def test_bare_leading_label_without_colon_is_ignored():
    text = "Prerequisites ED/EDST 1000 3.0; ED/EDST 1100 3.0; ED/EDST 1200 3.0"
    r = parse_requirement(text, resolve)
    assert r["parse_status"] == "structured"
    assert r["raw_text"] == text  # original text is kept whole
    assert [c["id"] for c in r["tree"]["children"]] == ["ED/EDST 1000", "ED/EDST 1100", "ED/EDST 1200"]


def test_gpa_or_better_does_not_create_a_connector():
    t = parse_requirement("GPA of 4.50 or better; LE/EECS 2101 3.00", resolve)
    gpa = [n for n in t["tree"]["children"] if n.get("type") == "gpa"]
    assert gpa and gpa[0]["min"] == 4.5


def test_approved_equivalent_is_one_equivalent_node():
    t = parse_requirement("AP/HEB 3000 or approved equivalent", resolve)["tree"]
    assert [n.get("type") for n in t["children"]] == ["course", "equivalent"]
