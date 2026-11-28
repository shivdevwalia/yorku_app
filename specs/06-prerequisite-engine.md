# Prerequisite engine

The differentiator. UofT Index used regex parsers plus an LLM, then added a nested-rules engine with grade minimums and checks against verified examples. Do the same, in this order, with verification built in.

## Goal

Turn York's free-text course and program rules into a structured tree that can power: readable display, course trees, "leads to" lists, program gap analysis, and (optionally) eligibility hints. Never present an unparsed or ambiguous rule as understood.

## Input

Course description fields from Kuali containing labelled sections such as: Prerequisite, Corequisite, Prerequisite or Corequisite, Course credit exclusion, Cross-listed to, Previously offered as, Notes, Not open to, Open to. Label variants and typos exist (`Pre-requisite`, `prerequiste`, `Co-requsitie`).

## As built (2026-11-28): `etl/yorkindex_etl/requirements.py`

Deterministic only. No LLM (DEC-6 stays at its offline-only default and nothing needs it yet).

1. **Sectionizer** (`split_sections`). Labels are found anywhere in the text, not only at line starts, because York often puts several on one line ("Prerequisite: ... Course credit exclusion: ..."). A label needs a colon, so prose such as "no prerequisites" is not treated as a section. Kinds: `prerequisite`, `corequisite`, `prereq_or_coreq`, `exclusion`, `crosslist`, `previously`, `notopen`, `opento`, `integrated`, `note`. Typos (`Prerequiste`, `Co-requsitie`) are matched. The body plus every raw chunk covers the whole input, so nothing is lost.
2. **Tokenizer.** Atoms: course reference (with optional faculty; credit suffix ignored; abbreviated alternatives "EECS 1021, 1022" share the subject; "with a minimum grade of C" attaches to the preceding course), GPA, credit phrase (`credits` node keeps its whole phrase, not interpreted), permission clause, "or equivalent". Anything else becomes an `unknown` atom with its text.
3. **Structure.** Parentheses group. At one level: only `and` (also `;`) gives `all`; only `or` gives `any`; plain commas are neutral and take the connector used in the same group ("A, B or C" is `any`). **Mixed `and` and `or` without parentheses becomes one `unknown` node holding the original text**; it is never guessed. The unknown node keeps `mentions` (resolved course ids found in it).
4. **Sentences.** A requirement section is split into sentences. Trailing remarks that are not requirements ("Previously offered as ...", "Course credit exclusion ...", "Language of Instruction ...", "Prior to Fall 2013") are moved to `notes` and stay in `raw_text`. A "(prior to Summer 2001)" qualifier is also a note. A second real sentence makes the rule `partial`.
5. **Resolution.** References resolve against the catalogue: explicit `FAC/SUBJ NNNN` must exist; a bare `SUBJ NNNN` resolves only when exactly one faculty has it. Unresolved references (for example legacy `AK/` codes) stay as `course` nodes with `resolved: false`, shown as "outside this catalogue", never an error.
6. **Status.** `structured` = no `unknown`, `credits` or `standing` leaf; `partial` = some; `unparsed` = the whole rule is one `unknown`. "None" is a structured empty `all`.

Added node type: `equivalent` ("or equivalent", cannot be checked from data, treated like permission). `credits` and `unknown` nodes carry `mentions`.

**Reverse graph.** `course_unlock` rows are `firm` (from a structured course node) or loose (course only mentioned inside `unknown` or `credits` text). The UI lists firm ones as "Leads to" and loose ones separately, labelled.

**Not done yet.** The 12-case gold set and accuracy target (M2-1), `standing` detection ("third-year standing", program enrolment), credit-filter interpretation ("6 credits at the 3000 level in ..."), cross-subject refs such as `AP/ADMS/DEMS 2700`, conflict marking when a course has two differing passages (both are stored as separate rows, not yet flagged), eligibility evaluation (not built; the site never says whether someone is eligible). Coverage on the first 3,673 fetched courses (alphabetical, faculty AP only): see the methodology page for current numbers.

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
