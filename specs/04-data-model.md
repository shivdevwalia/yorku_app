# Data model

Proposed relational model. Names are suggestions. All tables carry `created_at`, `updated_at`; imported rows also carry provenance (below).

## Provenance (on every imported row)

`source_id`, `source_url`, `retrieved_at`, `calendar_year`, `parser_version`, `status` (`ok` | `stale` | `quarantined` | `conflict`).

## Core entities

### faculty
`code` (e.g. LE, SC, AP, LA, HH), `name`.

### subject
`code` (EECS, MATH), `faculty_code`, `name`, `department_id?`.

### course
| Field | Notes |
| --- | --- |
| `id` | Canonical `LE/EECS 2030` |
| `faculty`, `subject`, `number` | Parsed parts |
| `credits` | Decimal, e.g. 3.00 |
| `title` | Official |
| `description` | Raw text from source |
| `level` | First digit of number |
| `kuali_pid`, `kuali_catalog_id` | For re-fetching |
| `language_variant` | `en` / `fr` / null |
| `summary`, `tags` | Optional, generated, flagged as generated |
| `raw_requirement_text` | Preserved verbatim, never deleted |

### course_relation
`from_course`, `to_course`, `kind` (`crosslist` | `exclusion` | `previously_offered_as` | `replaced_by`), `source_text`.
Cross-list ≠ exclusion ≠ equivalence.

### requirement
Structured prerequisite / corequisite for a course or program. See [06-prerequisite-engine.md](06-prerequisite-engine.md).
`id`, `owner_type` (`course` | `program`), `owner_id`, `kind` (`prerequisite` | `corequisite` | `recommended`), `tree` (JSON), `parse_status` (`structured` | `partial` | `unparsed`), `raw_text`, `parse_notes`.

### term
`code` (`2026FW`, `F26`, `W27`, `SU27`), `session`, `start`, `end`, `add_deadline`, `drop_deadline`, `closures[]`.

### offering
A course in a term: `course_id`, `term`, `campus`, `delivery_mode`, `status`. Absence of an offering row means **unknown**, not "not offered", unless the term's section feed is verified complete.

### section
`offering_id`, `section_code`, `type` (LECT/TUTR/LAB/SEMR…), `meeting_group` (primary/secondary linkage as York defines it), `instructor_ids[]`, `capacity?`, `enrolled?`, `waitlist?`, `notes`.

### meeting
`section_id`, `day`, `start_time`, `end_time`, `start_date`, `end_date`, `room`, `campus`, `exceptions`. Store actual dates; do not expand recurrence from term boundaries alone.

### instructor
`id`, `display_name`, `normalized_name`, `campus[]`, `hidden` (takedown flag). Name matching across sources is lossy; keep `alias` rows and a manual-merge table.

### program
`id`, `name`, `degree` (BA/BSc/BEng/BASc/BBA/BEd…), `level` (honours, specialized honours, ordinary, minor, certificate…), `faculty` (any York faculty), `stream`, `calendar_year`, `source_url`, `kuali_pid`, `parent_program_pid` (a variant belongs to a program such as "Actuarial Science"), `kind` (`program` | `planning-aid`), `status` (`extracted` | `partial` | `unsupported-format`), `raw_requirement_text` (kept verbatim).
Primary source: Kuali program API (all faculties). Lassonde XLSX checklists attach as a supplementary `checklist_source` for sequencing and cross-checks.

### program_requirement_group
`program_id`, `label`, `year_hint`, `rule` (`all` | `choose_n` | `choose_credits` | `pool`), `items[]` (course ids or pool descriptors), `source_cell` (sheet/cell reference for XLSX).

### As built (catalogue schema, M1 to M2)

Tables in the published `catalogue` schema: `faculty`, `subject`, `course`, `course_variant`, `course_relation`, `requirement`, `course_unlock`, `catalogue_meta`, `build_issue`.

- `course` carries provenance columns (`source_url`, `retrieved_at`, `calendar_year`, `parser_version`, `status`) and a generated `search` tsvector.
- `course_variant`: one row per Kuali record (`pid`). A canonical id with several records (credit weight or language) has one primary variant (English first) plus linked alternates; there are 699 such ids in 2026-2027. `catalog_course_id` keeps York's raw id for audit.
- `course_relation`: only `crosslist` and `exclusion` so far. `target_known` is false when the target is not in this catalogue (for example legacy `AK/` codes).
- `requirement`: one row per labelled requirement section of a course (`prerequisite`, `corequisite`, `prereq_or_coreq`), with `tree` (jsonb, node schema in [06](06-prerequisite-engine.md)), `parse_status` (`structured` | `partial` | `unparsed`) and `raw_text`. A course can have several rows when York lists the passage more than once; none is merged.
- `course_unlock`: reverse graph. `firm` is true when the prerequisite is a structured course node; false when the course was only mentioned inside text that is not fully interpreted (shown separately in the UI).
- `catalogue_meta` holds catalogue id, calendar year, retrieval time, parser version and per-run parse counts. `build_issue` holds malformed ids and unknown relation targets found during the build.
- Ids: canonical `FAC/SUBJ NNNN`; URL slug `FAC-SUBJ-NNNN`. Subject codes can be 2 to 6 letters; course numbers can end in a letter.

## Community entities

### review
`id`, `course_id`, `term?`, `instructor_id?`, `rating` (1–5), `difficulty?`, `workload?`, `text`, `grade_bucket?` (private), `author_id?`, `status` (`pending` | `published` | `removed`), `created_at`.

### grade_report
`course_id`, `term`, `grade_bucket` (A+…F), `n`. Aggregated; individual submissions not public.

### report (issue reports)
`page_url`, `entity_type`, `entity_id`, `message`, `status`.

### takedown_request
`instructor_id`, `requested_at`, `action` (`correct` | `hide` | `delete_history`), `status`.

## Derived / computed (rebuildable)

- `course_search_index` (full text over code, title, description).
- `unlocks` — reverse edges of `requirement` trees.
- `course_stats` — rating averages, review counts, confidence label.
- `drop_rate` (`offering_id`, `enrolled_add`, `enrolled_drop`, `is_lower_bound`) only if snapshots exist.
- `enrolment_snapshot` (`section_id`, `captured_at`, `enrolled`, `capacity`).

## Invariants

- Raw source text is always kept next to any parse of it.
- A requirement with `parse_status != structured` must render the raw text and a "not interpreted" label.
- Deleting or hiding an instructor must cascade to derived stats and caches.
- No private student data is stored server-side in v1. Timetables and plans live in the browser or in share-link payloads.
