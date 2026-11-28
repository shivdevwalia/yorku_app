# Prerequisite engine

The differentiator. UofT Index used regex parsers plus an LLM, then added a nested-rules engine with grade minimums and checks against verified examples. Do the same, in this order, with verification built in.

## Goal

Turn York's free-text course and program rules into a structured tree that can power: readable display, course trees, "leads to" lists, program gap analysis, and (optionally) eligibility hints. Never present an unparsed or ambiguous rule as understood.

## Input

Course description fields from Kuali containing labelled sections such as: Prerequisite, Corequisite, Prerequisite or Corequisite, Course credit exclusion, Cross-listed to, Previously offered as, Notes, Not open to, Open to. Label variants and typos exist (`Pre-requisite`, `prerequiste`, `Co-requsitie`).

## Output: requirement tree

```
Node =
  | { op: "all",  children: Node[] }
  | { op: "any",  children: Node[] }
  | { op: "n_of", n: number, children: Node[] }
  | { op: "credits", min: number, from: Filter, children?: Node[] }
  | { type: "course", id: string, min_grade?: Grade, concurrent_ok?: boolean }
  | { type: "gpa", scope: "major"|"cumulative"|"program", min: number }
  | { type: "permission", by: string }
  | { type: "standing", text: string }        // e.g. year level, program enrolment
  | { type: "unknown", text: string }          // anything not understood
```

Plus: `kind` (prerequisite | corequisite | recommended), `parse_status`, `raw_text`, `notes`.

Eligibility is three-valued: **satisfied / unsatisfied / unknown**. Any `unknown`, `permission` or unparsed node yields `unknown` unless another branch decides it.

## Pipeline

1. **Normalize text.** Unescape HTML, strip whitespace, unify dashes and typos. Preserve a mapping back to raw text.
2. **Split labelled sections.** Section regex over the known labels. Do not treat `Note:` text containing requirements as noise.
3. **Extract course references.** Handle:
   - full: `LE/EECS 2030 3.00`, `EECS 2030`
   - abbreviated alternatives: `EECS 1021, 1022` → same subject
   - cross-faculty: `GL/MATH`, `SC/MATH`, `GL/MODR`
   - credit suffixes (`3.00`, `6.00`) must not be read as course numbers
   - resolve to canonical ids against the course index; unresolved refs become boundary nodes (outside coverage), not errors.
4. **Parse structure.** Deterministic rules first: AND (`and`, `,` in some contexts, `;`), OR (`or`, `/`), `one of`, `at least N credits`, `with a minimum grade of`, `cumulative GPA of at least`, `permission of`, `or equivalent`.
5. **LLM fallback** for text the rules cannot parse. LLM output must be JSON conforming to the node schema, validated, and every course id it emits must appear in the source text. Reject otherwise.
6. **Verify.** Compare against a hand-labelled gold set; reject a release if accuracy on the gold set drops. Spot-check a random sample per run.
7. **Store** tree, status, and raw text. Mark `partial` when any `unknown` node remains.

## Ambiguity rules (from the previous build's research)

- Mixed AND/OR without clear punctuation → `unknown`; do not guess grouping.
- Two prerequisite passages for the same course that differ → keep both, mark `conflict`. Do not union or intersect.
- Cross-list is not exclusion; exclusion is not equivalence.
- Aggregate GPA gates (e.g. "major GPA ≥ 4.50") are not per-course grade minimums.
- Corequisite is not a section-compatibility rule.
- Permission clauses are never satisfiable by data: always `unknown`.
- Historical names (old CSE codes) do not prove current identity; link only via explicit "previously offered as".

## Seed gold-set cases (from prior research; confirm against current catalogue)

| Case | Structure to check |
| --- | --- |
| MATH 2001 | AND of two prerequisites + exclusions |
| MATH 2030 | OR across MATH and ISCI codes |
| MATH 2022 | Course alternatives OR permission |
| MATH 2015 | Mixed AND/OR; two sources disagree |
| MATH 1019 | Crosslist EECS 1019 + exclusions (crosslist ≠ exclusion) |
| MATH 1014 | Faculty/credit-grouped alternatives |
| EECS 2021 | GPA gate AND OR-group of four courses |
| EECS 2011 | Two differing prerequisite passages |
| EECS 2032 | Grouping + corequisite + exclusions |

Target at least 12 reviewed cases spanning satisfied / unsatisfied / unknown before enabling any eligibility display.

## Unlocks (reverse graph)

Built from structured trees only. Courses with unparsed requirements may be missing from "leads to"; the UI says "may be incomplete" where relevant.

## Program requirements

Primary source, all faculties: Kuali program detail (`creditCompletionRequirements`, `degreeRequirements`, `graduationRequirements`; nested "complete all/any of the following" text with credit counts, e.g. "A minimum of six credits from the natural science (NATS)"). Output groups per [04-data-model.md](04-data-model.md). Parse with the same node schema as course rules plus group rules: `all`, `n_of`, `credits` (min credits from a filter such as a course category or subject). Faculty-wide rules referenced as "see the Faculty Rules" are linked, not interpreted. Honours GPA gates are `gpa` nodes. Anything not understood is `unknown` with raw text kept; the LLM fallback follows the same validation rules.

Supplementary, Lassonde only: XLSX checklists (structured cells), read directly from ZIP/XML keeping sheet, cell and original text; course pools stay pools; unsupported PDFs are flagged, not guessed. Use them for suggested year sequencing and to cross-check the Kuali parse of Lassonde programs, never to override it silently; record disagreements as conflicts.

## Display rules

- Show the tree as readable sentences ("EECS 1021 or EECS 1022, and a major GPA of at least 4.50"), with the original text one click away.
- Parse status badge: Structured / Partly interpreted / Not interpreted.
- Text parity with any graph.
