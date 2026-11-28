# Roadmap

Order follows what UofT Index shipped: directory and course pages first, trees and requirements engine next, then planning tools, then community and insights. Each milestone should be usable and honest on its own.

## M0: Source verification (before building features)

**Status: run 2026-11-28. Results in [11-m0-source-verification.md](11-m0-source-verification.md).** Catalogue (10,612 courses, all faculties), checklists, dates and course history are collectable anonymously; section data is not (Passport York login). Remaining M0 items: owner decision on the section-data options, rights questions, rating-source check.

Goal: confirm what can be collected, so scope is realistic.
- Re-verify S1 (Kuali API) and S3 (checklists) still work for the target calendar year.
- **Investigate section data (S4)**: find any working anonymous or exported route; record result.
- Check whether York publishes course evaluation results anywhere (S7).
- Decide rights questions in [10-open-questions.md](10-open-questions.md) that gate retention and public display.
- Exit: a one-page decision on which of M3/P-features are feasible.

## Status (2026-11-28, local build, nothing published)

| Milestone | State |
| --- | --- |
| M0 | Probes done; M0-2 to M0-6 open |
| M1 | Built: pipeline, validator, API, directory, course pages, static pages. Full-catalogue fetch running; spot check and history (M1-10) open |
| M2 | Built on the data fetched so far: requirement parser, parse status, reverse graph, course page requirements, course tree page, course chart, subject pages, per-faculty coverage table. Gold set and accuracy target open |
| M3 | Compare (M3-1) built. Sections, timetable and `.ics` blocked on DEC-3 |
| M4 to M6 | Not started |

## M1: Catalogue site

- Pipeline: fetch, normalize, publish the full undergraduate catalogue (all faculties).
- Pages: home, directory (search/filter/sort), course page with raw requirement text, exclusions and cross-lists, static pages, report button, theme toggle, disclaimer.
- Freshness and provenance shown.
- Exit: every undergraduate course findable and correct against the calendar on a spot check of at least 5 courses from **each** faculty present in the catalogue (including small ones: SB, LW, ED, EU), at least 50 in total.

## M2: Requirements and trees

- Prerequisite engine with gold set; structured display with "not interpreted" fallback.
- Course tree page with text parity; "leads to" lists.
- Subject pages.
- Exit: gold-set accuracy target met (set in M0; propose ≥95% on reviewed cases); unknowns visibly labelled.

## M3: Planning (needs section data)

- Sections, meetings, instructors from S4 if available.
- Timetable with clash detection, share link, `.ics` export from verified data only.
- Compare 2–4 courses.
- If S4 is unavailable: ship Compare, skip timetable, keep the "terms offered" claim off.
- Exit: ≥3 courses with verified sections reconciled against York's own view.

## M4: People and programs

- Instructor directory and pages with takedown flow live at launch.
- Program ingestion for **all faculties** from the Kuali program API (155 programs, 967 degree variants), parsed with the requirement engine. Lassonde XLSX checklists are supplementary (sequencing, cross-checks).
- Program trees for every faculty, with a per-faculty coverage report (structured / partial / unparsed).
- Exit: every program variant renders with no inferred or substituted content; unparsed rule text shown verbatim and labelled; per-faculty coverage published on the methodology page.

## M5: Community and planning depth

- Reviews with moderation, grade reports, ratings with confidence labels and shrunk sorting.
- Degree planner (local only), suggested sections.
- Cold-start plan: seed with a launch push through student groups and subreddits; no fake or scraped reviews.

## M6: Extras

- Q&A assistant, release notes page, department pages, drop rates (only with a term of snapshots), transcript-assisted import evaluated for privacy risk first.

## Dependencies

```
M0 ─► M1 ─► M2 ─► M4
        └──► M3 (needs S4)
M1 ─► M5 (reviews need course pages)
M2 + M4 ─► M5 planner
```

## Delivery practices

- One milestone at a time; serialize overlapping changes.
- Each milestone ends with a short review note: what shipped, what is unknown, what was cut.
- Final user approval before any public deployment.
