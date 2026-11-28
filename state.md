# state.md: read this first

Shared tracker for every agent and chat session working on this repo. **Read this whole file before doing anything else, then read [`implementation.md`](implementation.md).** Update it before you stop.

Last updated: 2026-11-28 (spec and M0 session)

## Protocol

1. **Start:** read this file, then `implementation.md`, then only the specs your task needs (`specs/00-overview.md` indexes them). Run `git status` and `git log -5` and compare with "Repo state" below. If they differ, trust git and fix this file.
2. **Claim:** before starting a task, set its status to `in-progress` in the table, add your session label and today's date, and save the file. If a task is already `in-progress` and its date is under 24 hours old, do not take it; pick another or ask the user.
3. **Work:** stay inside the claimed task's scope. Follow the ground rules in `implementation.md`.
4. **Record:** when you finish or stop, set the status (`done`, `blocked`, `todo`), list files touched, put real command output (or "not run") under Validation, and write a handoff note in the Session log.
5. **Never mark a task `done` without its acceptance criteria checked.** Never record a test result you did not see.
6. **Conflicts:** two tasks must not edit the same files at once. At most two implementation sessions run concurrently, on independent tasks.
7. **Stop and ask the user** for: any decision in the Decisions table, merging, public deployment, publishing York data, contacting York, anything needing a login, or any change that contradicts a spec.
8. Keep this file short. Move old session-log entries to `docs/state-archive.md` when the log passes about 15 entries.

Status values: `todo`, `in-progress`, `blocked`, `done`, `cancelled`.

## Repo state

- Branch: `feat/m1-catalogue` (from `docs/whole-york-scope`), local only, not pushed. Docs branch `docs/whole-york-scope`, created 2026-11-28 from `origin/main` (`36c1057`). The earlier branch `feat/yorku-index-specs` was merged into `main` via PR #9 (merged 2026-11-28); do not reuse it. Changes on the current branch are committed locally, **not pushed**, no PR.
- The repo was reset on 2026-11-28 to restart the project. The old code is deleted in this branch's commit and recoverable from git history (`244be82` and earlier, branch `feat/lassonde-course-atlas`).
- Files now in the repo: `AGENTS.md`, `CLAUDE.md` (both point agents to this file), `.gitignore` (ignores `data/`, databases, `.env`, downloaded XLSX/PDF, build output), `SOURCES.md`, `implementation.md`, `state.md`, `specs/` (`00` to `11`).
- No application code, dependencies, tests or CI exist yet.
- Backup of the previous uncommitted work (old `prototype/`, generated `data/catalog.json`, old docs, uncommitted diff) is at `C:\Users\shivd\yorku-app-backup-2026-11-28`, outside the repo. `catalog.json` was a gitignored local snapshot and is not a cleared dataset; do not commit it.

## Current focus

Milestone **M0** (source verification) is mostly complete. Next: owner decisions DEC-1, DEC-3, DEC-5, then **M1** (catalogue site).

## Decisions

| ID | Decision | Status | Answer / date |
| --- | --- | --- | --- |
| DEC-1 | Stack | **resolved** | 2026-11-28, owner: Next.js + TypeScript frontend, Python ETL, **PostgreSQL** (not SQLite) for scale; full-text search via Postgres `tsvector` |
| DEC-2 | Product name | **resolved** | 2026-11-28, owner: "YorkU Navigator" (replaces placeholder "YorkU Index"; trademark check not done) |
| DEC-3 | Section-data route: Registrar request / manual owner export / catalogue-only / crowdsource | open | Owner 2026-11-28: proceed catalogue-only, local only; M3 sections stay blocked |
| DEC-4 | Reviews: accounts vs anonymous | open | Needed before M5 |
| DEC-5 | Rights: public display, redistribution, retention | open | Owner states they are authorized to access York sites; republication rights not settled |
| DEC-6 | LLM use and budget | open | Default: offline only, deterministic parser first |
| DEC-7 | Scope of faculties | **resolved** | 2026-11-28, owner: all of York's undergraduate faculties, not only Lassonde |

Resolved decisions go here with the date, never deleted.

## Task tracker

Task details and acceptance criteria are in `implementation.md`. Only status lives here.

### M0 Source verification
| Task | Status | Owner / date | Notes |
| --- | --- | --- | --- |
| M0-1 Probe sources | done | spec session, 2026-11-28 | `specs/11-m0-source-verification.md` |
| M0-2 Sample timetables PDF and `cn1` page | todo | | |
| M0-3 Kuali change-rate measurement | todo | | Needs a second fetch at least a week after 2026-11-28 |
| M0-4 Kuali count vs calendar listing | todo | | |
| M0-5 Bounded historical-search coverage run | todo | | Use `curl`; `urllib` got 403 |
| M0-6 Owner decisions DEC-3 and DEC-5 | todo | | Needs the user |

### M1 Catalogue site (not started; needs DEC-1)
| Task | Status | Owner / date | Notes |
| --- | --- | --- | --- |
| M1-1 Scaffold | done | impl session, 2026-11-28 | `etl/` (Python), `web/` (Next.js 16), `docker-compose.yml`; commands below ran clean |
| M1-2 Catalogue fetcher | done | impl session, 2026-11-28 | Full fetch complete (10,612 details, 0 failures) and published: 9,815 courses (10,612 variants), 11 faculties, 239 subjects |
| M1-3 Normalizer | done | impl session, 2026-11-28 | All 10,612 index ids parse; unit tests in `etl/tests/test_normalize.py` |
| M1-4 Schema and database | done | impl session, 2026-11-28 | PostgreSQL, versioned schema swap, `tsvector` search; determinism test passes |
| M1-5 Provenance | done | impl session, 2026-11-28 | In API (`provenance`) and course page "Source" block |
| M1-6 Validator and atomic publish | done | impl session, 2026-11-28 | Mass-loss, id drift, missing detail, malformed id all rejected in `etl/tests/test_publish.py` |
| M1-7 Read API | done | impl session, 2026-11-28 | `/api/v1/courses`, `/courses/{id}`, `/subjects`, `/terms`; types in `web/src/lib/types.ts`. `/terms` returns no terms and says offerings are unknown |
| M1-8 Directory and course pages | in-progress | impl session, 2026-11-28 | Built and curl-checked (200s). **Keyboard, both-theme and phone checks not done** (no browser run); do not mark done until they are |
| M1-9 Static pages | done | impl session, 2026-11-28 | about, methodology, privacy, terms, disclaimer, report, freshness line in footer. Report channel not configured (`NEXT_PUBLIC_REPORT_URL`); page says so |
| M1-10 Course history | todo | | |

### M2 Requirements and trees (needs M1)
| Task | Status | Owner / date | Notes |
| --- | --- | --- | --- |
| M2-1 Gold set | todo | | |
| M2-2 Deterministic parser | in-progress | impl session, 2026-11-28 | `etl/yorkindex_etl/requirements.py`, 21 unit tests. Gold set (M2-1) still needed before done |
| M2-3 Parse status | done | impl session, 2026-11-28 | Stored per requirement row; raw text always kept; DB check constraint |
| M2-4 LLM fallback | todo | | Needs DEC-6 |
| M2-5 Reverse graph | done | impl session, 2026-11-28 | `course_unlock`, firm vs loose; test in `test_publish.py` |
| M2-6 Requirements display | done | impl session, 2026-11-28 | `ReqView` on the course page, status badge, original text collapsed |
| M2-7 Course tree page | in-progress | impl session, 2026-11-28 | Built, screenshot-checked at desktop, text version included. Keyboard and screen-reader pass not done. Graph does not group OR alternatives |
| M2-8 Course relationship chart | in-progress | impl session, 2026-11-28 | `/chart` built on real parsed data (no old snapshot used). Needs full catalogue, accessibility pass |
| M2-9 Subject pages | done | impl session, 2026-11-28 | `/subjects`, `/subjects/{code}`; program links wait for M4 |
| M2-10 Parse-quality report | done | impl session, 2026-11-28 | Per-faculty table on `/methodology` and `/api/v1/parse-report`. Only faculty AP present until the fetch finishes |

### M3 to M6
| Milestone | Status | Notes |
| --- | --- | --- |
| M3 Planning | blocked | M3-1 Compare **built** (`/compare`, no best-value highlight by design). M3-2 to M3-5 need DEC-3 |
| M4 People and programs | todo | Needs M2; instructors need DEC-3. Tasks M4-1 to M4-3c cover programs for **all faculties** from the Kuali program API; see `implementation.md` |
| M5 Community | todo | Needs DEC-4 |
| M6 Extras | todo | |

## Facts established (do not re-derive)

- **Anonymous and working (2026-11-28):** Kuali catalogue index (10,612 courses, 240 subjects, all undergrad faculties), Kuali course detail, academic calendar site, Lassonde checklist hub (35 files), registrar term dates, Courses FAQ, Historical Courses Search (title, effective and expiry session only).
- **Needs Passport York login:** Class Schedule (`cds`), exam schedules (`cde`, `curexam`), Visual Schedule Builder. Do not automate or bypass.
- **Kuali detail records carry no terms-offered or section fields.**
- **Programs for every faculty are available anonymously** from the Kuali program API (155 programs, 967 degree variants, requirement text per variant). Lassonde XLSX checklists are supplementary only. Details in `specs/11-m0-source-verification.md` (addendum). Parser consistency across faculties is not yet measured.
- **Historical search is client-sensitive:** `curl` got 200, Python `urllib` got 403 for the same URL. Do not disguise the client; on 403, stop and mark the source unavailable.
- **Catalogue pinning:** 2026-2027 catalogue ID `691dc968c6306e23358308fc`; do not switch years silently.
- No official York course-evaluation ratings found; ratings will be community reviews.
- UofT Index (the model site): analysis in `specs/01-uoftindex-analysis.md`. Its list and tree pages render client-side, so their filters and layouts were not observed.

## Open items

- `main` is protected (changes only through a pull request). Ask the user before pushing a branch, opening a PR, or merging. Never use an admin override.
- Not yet measured: how consistently program requirement text is structured across faculties, and how many variants parse cleanly.
- Rights questions in `specs/10-open-questions.md` remain unresolved; they gate public launch.

## Blockers

| Blocker | Affects | Waiting on |
| --- | --- | --- |
| No anonymous section-data route | M3-2 to M3-5, instructors, drop rates | DEC-3 |
| Stack not confirmed | M1 | DEC-1 |
| Rights not settled | Public launch, raw-data retention | DEC-5 |

## Commands

Windows; use Node 22 (`C:/Program Files/nodejs`), the nvm default is Node 10 and will not work.

| Purpose | Command | Result 2026-11-28 |
| --- | --- | --- |
| Start Postgres | `docker compose up -d db` (port 5433) | healthy |
| ETL install | `cd etl; python -m venv .venv; .venv/Scripts/python -m pip install -e ".[dev]"` | ok |
| ETL lint / types / tests | `.venv/Scripts/python -m ruff check .` / `-m mypy yorkindex_etl` / `-m pytest -q` | clean / clean / 26 passed (7 need Postgres, use db `yorkindex_test`) |
| Fetch catalogue | `python -m yorkindex_etl fetch --budget N [--limit M]` | ran; output in gitignored `data/` |
| Build + publish | `python -m yorkindex_etl publish` (needs `DATABASE_URL`) | works on a subset; full run pending |
| Web install | `cd web; npm install` | 0 vulnerabilities |
| Web lint / types / tests / build | `npm run lint` / `typecheck` / `test` / `build` | clean / clean / 8 passed / ok |
| Web dev | `npm run dev` (reads `DATABASE_URL`, default is the compose DB) | pages and API return 200 |

## Session log

Newest first. Each entry: date, session label, what was done, files touched, validation, handoff.

### 2026-11-28 | QA pass (owner: test everything built, fix what breaks)
- Tested: ETL and web suites, 45 routes and API calls (all pages, filters, bad input, SQL-ish input, 404s), 403 random courses (40 per faculty) on 4 routes each (page, tree page, course API, tree API), slug round trip for all 9,815 ids.
- Bugs found and fixed: (1) search matched whole words only, so "algo" returned nothing (typeahead and directory); now prefix matching via `prefixQuery` in `web/src/lib/queries.ts`; (2) search ranking put description matches ahead of code matches ("eecs 3" listed COOP first), fixed in `web/src/lib/graph.ts`; (3) `/courses/<missing>` returned HTTP 200 because `loading.tsx` streamed before `notFound()`, now 404 (list page moved to `app/courses/(list)/`); (4) parser: bare leading "Prerequisites" with no colon made the whole rule partial, "GPA of 4.50 or better" and "approved equivalent" split into bogus nodes; all fixed with tests.
- Not bugs: 239 subjects vs 240 in the index (York's index lists HH/PNUR 4533, its detail record says HH/NURS 4533; we store the detail id). ED is almost all partial because its prerequisites are free text.
- Known limitation, needs owner call (spec 06 says never guess): York writes "A or B; C" meaning (A or B) and C, but the parser treats mixed `or` and `;` as unknown, which is why most rules are partial (e.g. EECS 3101). Treating `;` as a top-level AND would raise structured coverage a lot but changes spec 06.
- Validation (seen): ETL pytest 52 passed, ruff and mypy clean; web lint, typecheck clean, vitest 9 passed. Not run: `next build` (dev server on port 3100 uses `.next`), browser, keyboard, dark theme and phone checks.

### 2026-11-28 | full publish (owner: EECS missing, make sure all faculties listed)
- Cause: the site was serving a partial publish; LE (Lassonde, incl. EECS 3101) was not yet in it. No code bug. Fetch finished (10,612 details, 0 failures) and `publish` ran.
- Validation (seen): `published: true`, 9,815 courses, 11 faculties (AP ED EU FA GL GS HH LE LW SB SC), `q=EECS 3101` returns LE/EECS 3101, home page links all 11 faculties. GS has only 3 courses (graduate faculty, undergrad calendar). 239 subjects vs 240 in the index not yet explained.
- Handoff: re-check the methodology coverage table, M2-1 gold set, 50-course spot check.

### 2026-11-28 | Navigator redesign (owner: take inspiration from uoftindex, not a copy; name it YorkU Navigator; use a designer agent)
- Owner chose the name YorkU Navigator (DEC-2 resolved). A designer subagent wrote `docs/design/ui-design-brief.md` (about 890 lines: brand, tokens with computed contrast, components, pages, graph spec, copy, accessibility, plan). I then implemented most of it in `web/`.
- Found and fixed while testing with more data: `subject.code` was the primary key but codes repeat across faculties (AP/ECON and GL/ECON) so the build crashed; now `(faculty_code, code)` (regression test added). `splitlines()` split JSONL records on Unicode line separators inside strings; now splits on newline only.
- Validation (seen): ETL `pytest` 49 passed, `ruff` and `mypy` clean; web `lint`, `typecheck`, `vitest` (8) and `next build` pass. All pages 200 on a 7,259-course partial catalogue (5 faculties so far). Screenshots viewed (light theme): home with the animated route hero, directory, course page, route map, chart, course page at 500 px width.
- Not verified: dark theme (the headless browser would not switch colour scheme), true 360 px phone width (headless Edge minimum is about 500 px), keyboard-only and screen-reader pass, contrast ratios on rendered pages (the brief's numbers are the designer's calculations, not re-measured), the Ctrl+K palette and filter sheet in a real browser.
- Not implemented from the brief: see the list at the end of the "Build status" section in `specs/05`.
- Handoff: fetch still running in the background. When details.jsonl has 10,612 lines, run `publish`, re-check the methodology coverage table, then M2-1 gold set and the 50-course spot check.

### 2026-11-28 | M2 build and UI redesign (owner: "build everything we can, make the UI beautiful, update the specs")
- Parser, reverse graph, parse status: `etl/yorkindex_etl/requirements.py`, `build.py`, `schema.sql` (`requirement`, `course_unlock`). Sections are now found anywhere in the text (the first version only matched line starts and missed exclusions written mid-line).
- Web: redesigned UI (tokens, hero, cards, sticky header, Ctrl+K search palette, theme toggle, compare tray), course page with requirements and "leads to", `/subjects`, `/subjects/{code}`, `/tree/courses/{slug}`, `/chart`, `/compare`, `/methodology` coverage table, API routes `search`, `tree`, `graph`, `parse-report`.
- Specs updated: 01, 04, 05, 06, 08, 09, `implementation.md` (DEC-1 row, M1-4 wording).
- Validation (seen): ETL `pytest` 48 passed, `ruff` clean, `mypy` clean; web `lint`, `typecheck` clean, `vitest` 8 passed, `next build` ok. Pages and API returned 200 against a 3,452-course partial catalogue. Screenshots viewed: home, course, tree, chart at desktop width, light theme.
- Not verified: dark theme visually, real phone width (headless Edge will not go below about 500 px), keyboard-only and screen-reader walk, any web test of the new components.
- Observed data: of 1,027 requirement sections in the first 2,650 courses, about 45% structured, 44% partly, 11% not interpreted (before the notes and temporal fixes). Partial results are mostly credit phrases, "for BCOM students" style standing, and legacy `AK/` codes.
- Not built (no data or needs a decision): sections, timetable, instructors, ratings, program trees (M4, needs the Kuali program fetch), degree planner, assistant. The viewing of uoftindex.com was not repeated; `specs/01` from the earlier session was used.
- Handoff: when the fetch reaches 10,612 details run `publish`, check the methodology table, write the gold set from real texts across at least 6 faculties (M2-1), then the 50-course spot check.

### 2026-11-28 | M1 implementation session
- DEC-1 resolved by owner (Next.js + TypeScript, Python ETL, PostgreSQL). Owner chose catalogue-only, local only.
- Built `etl/` (fetcher, normalizer, schema, build/validate/publish, CLI), `web/` (API, pages, static pages), `docker-compose.yml`.
- Fetcher found: all 10,612 index ids parse; 699 canonical ids have more than one variant (credit/language); suffixes include non-EN/FR language codes and odd spacing (`Cr= 3.00`, `6.00EN`).
- Validation: see Commands table. Full fetch started in the background; publish of the full set and the 50-course spot check (M1 exit) not done yet.
- Not done: M1-8 browser checks, M1-10 history, M1 exit spot check.
- Handoff: when `data/catalogue/691dc968c6306e23358308fc/details.jsonl` has 10,612 lines run `publish`, then spot check.

### 2026-11-28 | scope change: all of York
- Owner decided the site covers all of York, not just Lassonde (DEC-7 resolved).
- Verified PR #9 merged into `main` and `AGENTS.md` is present.
- Probed the Kuali program API (3 anonymous requests): 155 programs, 967 variants, all faculties, with requirement text.
- Updated `SOURCES.md`, specs 02, 03, 04, 05, 06, 09, 10, 11, `implementation.md` (scope line, M1 exit per faculty, M2-1/M2-10 per faculty, M4-1 to M4-3c rewritten) and this file.
- Validation: docs only; no code or tests exist. The probe results are recorded in `specs/11` (addendum).
- Handoff: committed locally on `docs/whole-york-scope`, not pushed. Next is DEC-1, DEC-3, DEC-5, then M1-1.

### 2026-11-28 | housekeeping (same chat, user said "do what makes best sense")
- Added `AGENTS.md` and `CLAUDE.md` (point to `state.md` first) and a new `.gitignore`.
- Copied the temp backup to `C:\Users\shivd\yorku-app-backup-2026-11-28`.
- Created branch `feat/yorku-index-specs`, committed, and pushed it at the user's request.
- Decisions DEC-1 to DEC-6 were not made; they remain open.
- Validation: no code or tests exist.
- Handoff: same as below; next is the user's answers to DEC-1, DEC-3, DEC-5, then M1-1.

### 2026-11-28 | spec and M0 session
- Cleared the repo to `.git` + `SOURCES.md` at the user's request; wrote `SOURCES.md`.
- Analyzed uoftindex.com; wrote `specs/00` to `specs/10`.
- Ran M0 source probes (about 25 anonymous requests); wrote `specs/11-m0-source-verification.md`, updated specs 03, 09, 10, 00.
- Wrote `implementation.md` and `state.md`.
- Validation: no code or tests exist. Source probe results are recorded in `specs/11`.
- Handoff: next is the user's answers to DEC-1, DEC-3, DEC-5, then M1-1.
