# Implementation plan

Plan for building the York course-discovery site (product name "YorkU Navigator"). It turns the specs in [`specs/`](specs/00-overview.md) into ordered, checkable tasks.

- **Live progress lives in [`state.md`](state.md), not here.** This file changes only when the plan changes.
- Requirements and behavior: [`specs/`](specs/00-overview.md). If this plan and a spec disagree, stop and record it in `state.md` under Open items.
- Source inventory: [`SOURCES.md`](SOURCES.md). M0 findings: [`specs/11-m0-source-verification.md`](specs/11-m0-source-verification.md).
- **Scope: all of York's undergraduate faculties (owner decision, 2026-11-28).** Nothing is Lassonde-only. Quality is checked per faculty, and every coverage report lists faculties separately.

## Ground rules

1. Read `state.md` first. Claim a task there before starting it.
2. One milestone at a time. Tasks inside a milestone may run in parallel only if the task list marks them independent and their files do not overlap.
3. Unknown is not zero: unparsed rules, missing sections, missing grades are shown as unknown, never as "none" or "not offered".
4. Anonymous public sources only. Never automate a Passport York login. Never disguise the client or evade a 403; treat 403 as "source unavailable".
5. Fetcher limits: hostname allow-list (also after redirects), at most 2 concurrent requests, serialized start delay, per-run request budget, no automatic retry loops, generic user agent naming the project and no personal details.
6. No secrets or personal data in files, logs, commits or PRs.
7. Do not report tests or checks that were not run. Record real output in `state.md`.
8. Public deployment and merging to `main` need explicit user approval. A draft PR is a review handoff, not approval.
9. Keep raw source copies out of the repo unless the rights question is resolved (see below).

## Decisions pending (block the tasks that list them)

| ID | Decision | Blocks | Default if owner does not answer |
| --- | --- | --- | --- |
| DEC-1 | Stack: Next.js + TypeScript, Python ETL, PostgreSQL | M1 | **Resolved 2026-11-28** by the owner (PostgreSQL instead of SQLite) |
| DEC-2 | Product name: **YorkU Navigator** | M1 public pages | Resolved 2026-11-28 by the owner |
| DEC-3 | How to get section data: ask Registrar / manual owner export / catalogue-only / crowdsource | M3 | Catalogue-only, plus send the Registrar request |
| DEC-4 | Reviews: accounts or anonymous | M5 | Decide before M5 starts |
| DEC-5 | Rights: public display, redistribution, retention of York data | Public launch, raw-data retention | Retain parsed fields and provenance only; link to official pages |
| DEC-6 | LLM use and budget (offline parsing only vs runtime assistant) | M2 fallback parsing, M6 | Offline only, deterministic parser first |

## Repository layout (target)

```
/state.md                 tracker, read first
/implementation.md        this plan
/SOURCES.md               source inventory
/specs/                   requirements
/etl/                     fetchers, parsers, normalizer, validator, publisher
/etl/fixtures/            small permitted samples and gold sets
/web/                     frontend and API routes
/data/                    generated output, gitignored
/docs/                    runbooks as needed
```

Adjust only through DEC-1; record the final layout in `state.md`.

## Milestone M0: Source verification

Status mostly done; see `state.md`. Spec: `specs/09-roadmap.md`, `specs/11-m0-source-verification.md`.

| Task | Description | Done when |
| --- | --- | --- |
| M0-1 | Probe sources in `SOURCES.md` | Done 2026-11-28; report committed |
| M0-2 | Inspect the Sample Timetables PDF and `lassonde.yorku.ca/discover/cn1` for per-course term info | Findings appended to the M0 report |
| M0-3 | Measure Kuali change rate with two fetches at least a week apart | Diff counts recorded |
| M0-4 | Check Kuali count against the calendar listing for filtering gaps | Gap list or "none found" |
| M0-5 | Bounded historical-search run over a few subjects across faculties to check coverage and rate-limit behavior | Request count, failures and fields recorded |
| M0-6 | Owner decisions DEC-3 and DEC-5; Registrar request sent if chosen | Recorded in `state.md` decision log |

Exit: DEC-1, DEC-3 and DEC-5 have answers (or accepted defaults).

## Milestone M1: Catalogue site

Goal: every undergraduate course findable and correct, with provenance. Spec: `specs/02` (D1–D3, C4, S1, S2), `specs/04`, `specs/05`, `specs/08`.

Depends on: DEC-1.

| Task | Description | Acceptance |
| --- | --- | --- |
| M1-1 | Project scaffold in the chosen layout; lint, type-check, and one smoke test wired up | Commands documented in `state.md`; they run clean |
| M1-2 | `etl/fetch_catalogue`: pin catalogue ID, fetch Kuali index, fetch per-course details within a budget, write normalized records | Resumable; reports request count and failures; no raw responses committed |
| M1-3 | Normalizer: canonical ids (`LE/EECS 2030`), whitespace and suffix handling, language and credit variants linked but not merged | Unit tests cover quirks listed in `specs/03-data-sources.md` |
| M1-4 | Course schema, migrations, PostgreSQL versioned-schema build, full-text index | Rebuild from scratch is deterministic |
| M1-5 | Provenance on every record: source URL, retrieved-at, calendar year, parser version | Visible in API and UI |
| M1-6 | Validator and atomic publish: loss check (>10% course drop blocks), id drift, dangling refs, stale marking | A deliberately broken input is rejected in a test |
| M1-7 | Read API: `/courses`, `/courses/{id}`, `/subjects`, `/terms` | Types shared with the frontend |
| M1-8 | Pages: home, directory (search, filters, sort, URL state), course page with raw requirement text, exclusions, cross-lists | Keyboard accessible; both themes; phone layout |
| M1-9 | Static pages: about, methodology, privacy, terms, disclaimer; Report button; freshness line | All present and linked |
| M1-10 | Course history from the historical search (effective/expiry session), bounded and optional | Retired-course flag works for a sample set |

Parallelizable: M1-2/M1-3 with M1-1 once scaffold exists; M1-8/M1-9 after M1-7.

Exit: spot check against the official calendar of at least 5 courses from **each** faculty in the catalogue (including small ones such as SB, LW, ED, EU), at least 50 in total, shows no data errors; unknowns labeled; commands in `state.md` pass.

## Milestone M2: Requirements and trees

Goal: structured prerequisites and the course relationship chart. Spec: `specs/06`, `specs/05` (`/tree/courses`), `specs/02` (R1–R4).

Depends on: M1.

| Task | Description | Acceptance |
| --- | --- | --- |
| M2-1 | Gold set: at least 12 hand-labelled requirement cases from `specs/06` (satisfied, unsatisfied, unknown), **drawn from at least 6 different faculties** (the seed cases are mostly Lassonde and Math) | Fixtures committed with expected trees |
| M2-2 | Deterministic parser: section splitting, course reference extraction, AND/OR, n-of, credits, grade minimum, GPA, permission | Passes the gold set; ambiguity rules from `specs/06` enforced |
| M2-3 | Parse status per requirement: structured, partial, unparsed; raw text always kept | Schema enforces it |
| M2-4 | LLM fallback (only if DEC-6 allows): schema-validated JSON, every emitted course id must appear in source text | Rejections logged; offline only |
| M2-5 | Reverse graph ("leads to") from structured trees | Courses with unparsed rules flagged "may be incomplete" |
| M2-6 | Course page: readable requirements, status badge, original text collapsed | Matches `specs/05` |
| M2-7 | Course tree page: prerequisites left, unlocks right, OR groups grouped, depth control, text-equivalent nested list | Keyboard and screen-reader usable |
| M2-8 | **Course relationship chart** (all courses, or by subject/level/program filter): nodes by course, edges from prerequisite to unlocked course, grouped by level, colored by subject, unknown nodes distinct | Filterable; text/table alternative; states clearly that it is not an eligibility calculator |
| M2-9 | Subject pages | Link to related programs when M4 exists |
| M2-10 | Parse-quality report: percent structured, partial, unparsed; unresolved references; **broken down per faculty** | Generated per run |

Seed for M2-8 before the parser is done: the previous build's parsed Lassonde data (about 428 courses, reference-level edges only) may be used for a prototype. It lived in a gitignored local snapshot and is not a cleared dataset.

Exit: gold-set accuracy target met (propose at least 95% on reviewed cases, owner confirms); unknown rules visibly labeled.

## Milestone M3: Planning (blocked on DEC-3)

Goal: sections, timetable, compare. Spec: `specs/05` (`/timetable`, `/compare`), `specs/02` (P1–P3).

Depends on: M1, and an approved section-data route from DEC-3.

| Task | Description | Acceptance |
| --- | --- | --- |
| M3-1 | Compare 2–4 courses (needs only catalogue data) | Rows hidden when empty for all courses; best value only where defined |
| M3-2 | Section ingestion from the approved route | Actual meeting dates, times, exceptions, campus; no recurrence invented from term boundaries |
| M3-3 | Section linkage rules (primary/secondary meeting groups) verified on at least 3 courses | No Cartesian product of components |
| M3-4 | Timetable builder: weekly grid, clash detection naming the conflict, browser-local save, undo | Works on phone with day view |
| M3-5 | Share link and `.ics` export from verified dates only | Export disabled with a reason when dates unknown |

M3-1 can ship without section data. M3-2 to M3-5 do not start until DEC-3 produces a route.

Exit: at least 3 courses with sections reconciled against York's own view.

## Milestone M4: People and programs

Spec: `specs/05` (instructors, program trees), `specs/04`, `specs/07` (moderation, takedown).

Depends on: M2; instructors also depend on DEC-3.

| Task | Description | Acceptance |
| --- | --- | --- |
| M4-1 | Program ingestion for **all faculties** from the Kuali program API: index (155 programs), per-program detail (nested variants, 967), within a request budget; keep raw requirement text and provenance | All programs and variants stored; per-faculty counts match the index; no raw responses committed |
| M4-2 | Program requirement parser: group rules (`all`, `n_of`, `credits` from a filter), GPA gates, faculty-rule pointers, unknown text kept | Gold set of at least 12 programs spanning at least 6 faculties; ambiguous rules become `unknown`, not guesses |
| M4-3 | Program tree pages with picker (by faculty and degree), either/or groups, sequencing labelled "suggested" where a source gives it, share link | Matches `specs/05`; unparsed variants shown verbatim and labelled |
| M4-3b | Lassonde XLSX checklists as supplementary source: discover links from the hub, parse from ZIP/XML, pools stay pools; cross-check against the Kuali parse and record conflicts | 33 XLSX parse; 2 PDFs listed as unsupported; conflicts surfaced, never silently overridden |
| M4-3c | Per-faculty program coverage report (structured / partial / unparsed) published on the methodology page | Generated per run |
| M4-4 | Instructor directory and profiles (only with section data) | Takedown flow live at launch |
| M4-5 | Takedown and correction process: hide, delete history, purge caches | Test proves derived data is purged |

Exit: every program variant in every faculty renders with no inferred or substituted content; parse coverage is reported per faculty.

## Milestone M5: Community and planning depth

Spec: `specs/07`, `specs/05` (`/planner`).

Depends on: M1, DEC-4, M4 for the planner.

| Task | Description | Acceptance |
| --- | --- | --- |
| M5-1 | Separate writable community store | Catalogue rebuild never touches it |
| M5-2 | Reviews: submit, moderation queue, report abuse, rate limits | No fabricated or scraped reviews |
| M5-3 | Ratings with counts, confidence labels, shrunk sorting | Methodology page matches the implementation |
| M5-4 | Grade reports, unofficial label, minimum n before display | Individual submissions never shown |
| M5-5 | Degree planner, local-only, informational label | No login, no transcript scraping |
| M5-6 | Suggested sections (needs M3) | Conflict-minimizing, explains choices |

## Milestone M6: Extras

Assistant (needs DEC-6), release notes page, department pages, drop rates (only after a term of daily snapshots exists), transcript-assisted import (privacy review first). Each needs its own brief before starting.

## Validation by milestone

No test suite exists yet. Each milestone must add and run its own checks and record real results in `state.md`.

| Area | Check |
| --- | --- |
| Parser | Gold-set tests on every parser change |
| Ingestion | Fixture regression using small permitted samples; budget and allow-list tests |
| Publish | Broken-input rejection test |
| API/UI | Type-check, lint, build; contract types shared |
| Accessibility | Keyboard path for tree, chart and timetable; contrast in both themes |
| Data | 50-course spot check against the official calendar |

## Risks

| Risk | Mitigation |
| --- | --- |
| No anonymous section data | Catalogue-first; M3 gated by DEC-3 |
| Source blocks or changes | Validation gates, stale banners, last-valid retention, stop on 403 |
| Parser errors mislead students | Three-valued status, "not interpreted" labels, gold set, report button, link to the official calendar |
| Rights uncertainty | DEC-5 gates public launch; link out and retain only parsed fields |
| Review cold start | Seed through student communities; nothing fabricated |
| Instructor complaints | Takedown process live before instructor pages ship |
| LLM cost and hallucination | Offline only, validated output |

## Definition of done (any task)

1. Acceptance criteria met and checked, with real command output recorded in `state.md`.
2. No secrets, raw source dumps or personal data committed.
3. Spec updated if behavior changed.
4. `state.md` updated: task status, files touched, handoff note.
