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

- Branch: `docs/whole-york-scope`, created 2026-11-28 from `origin/main` (`36c1057`). The earlier branch `feat/yorku-index-specs` was merged into `main` via PR #9 (merged 2026-11-28); do not reuse it. Changes on the current branch are committed locally, **not pushed**, no PR.
- The repo was reset on 2026-11-28 to restart the project. The old code is deleted in this branch's commit and recoverable from git history (`244be82` and earlier, branch `feat/lassonde-course-atlas`).
- Files now in the repo: `AGENTS.md`, `CLAUDE.md` (both point agents to this file), `.gitignore` (ignores `data/`, databases, `.env`, downloaded XLSX/PDF, build output), `SOURCES.md`, `implementation.md`, `state.md`, `specs/` (`00` to `11`).
- No application code, dependencies, tests or CI exist yet.
- Backup of the previous uncommitted work (old `prototype/`, generated `data/catalog.json`, old docs, uncommitted diff) is at `C:\Users\shivd\yorku-app-backup-2026-11-28`, outside the repo. `catalog.json` was a gitignored local snapshot and is not a cleared dataset; do not commit it.

## Current focus

Milestone **M0** (source verification) is mostly complete. Next: owner decisions DEC-1, DEC-3, DEC-5, then **M1** (catalogue site).

## Decisions

| ID | Decision | Status | Answer / date |
| --- | --- | --- | --- |
| DEC-1 | Stack (proposed: Next.js + TypeScript, Python ETL, SQLite) | open | |
| DEC-2 | Product name (placeholder "YorkU Index") | open | |
| DEC-3 | Section-data route: Registrar request / manual owner export / catalogue-only / crowdsource | open | Recommended: catalogue-only now, send Registrar request in parallel |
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
| M1-1 Scaffold | todo | | |
| M1-2 Catalogue fetcher | todo | | |
| M1-3 Normalizer | todo | | |
| M1-4 Schema and database | todo | | |
| M1-5 Provenance | todo | | |
| M1-6 Validator and atomic publish | todo | | |
| M1-7 Read API | todo | | |
| M1-8 Directory and course pages | todo | | |
| M1-9 Static pages | todo | | |
| M1-10 Course history | todo | | |

### M2 Requirements and trees (needs M1)
| Task | Status | Owner / date | Notes |
| --- | --- | --- | --- |
| M2-1 Gold set | todo | | |
| M2-2 Deterministic parser | todo | | |
| M2-3 Parse status | todo | | |
| M2-4 LLM fallback | todo | | Needs DEC-6 |
| M2-5 Reverse graph | todo | | |
| M2-6 Requirements display | todo | | |
| M2-7 Course tree page | todo | | |
| M2-8 Course relationship chart | todo | | User asked for this; may prototype from old Lassonde snapshot |
| M2-9 Subject pages | todo | | |
| M2-10 Parse-quality report | todo | | |

### M3 to M6
| Milestone | Status | Notes |
| --- | --- | --- |
| M3 Planning | blocked | Needs DEC-3 for sections; M3-1 Compare can proceed after M1 |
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

None yet. Add the exact install, lint, type-check, test, build and run commands here when M1-1 lands, and record whether each passes.

## Session log

Newest first. Each entry: date, session label, what was done, files touched, validation, handoff.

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
