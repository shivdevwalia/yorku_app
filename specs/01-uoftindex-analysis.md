# UofT Index analysis

Observed 2026-11-28 at https://uoftindex.com (v0.23.0, released Nov 16 2026). Sources: the live pages, `/methodology`, `/about`, `/about/releases`, and a rendered course page (`/courses/CSC108H1`).

**Limits of this analysis.** `/courses`, `/professors`, `/tree/*`, `/timetable` and `/compare` load their data client-side. Our capture got the page shell only, so list filters, sort options, tree rendering and compare rows are **not observed**. Items marked *(inferred)* come from release notes, not from seeing the page.

## How this build maps to it (2026-11-28)

Built from the "copy" list: course directory, course page, requirement display with exclusions, course tree with text parity and "leads to", compare (2 to 4, empty rows hidden), global search with a keyboard shortcut, theme toggle, report button, methodology page with the data table. Adapted: requirements are interpreted by a deterministic parser only (UofT Index also used an LLM) and every rule is labelled interpreted, partly or not. Added beyond UofT Index: a course relationship chart by level, per-faculty interpretation coverage, subject pages, and requirement notes kept apart from rules. Not built because the data does not exist anonymously: terms, sections, timetable, instructors, ratings, grade reports, drop rates. Not built yet: program trees, degree planner, assistant. Layout and filter details of UofT Index remain unobserved (see Limits above); our UI was designed from the written spec and not from copying their pages.

## Product summary

Student-built tool covering St. George, UTM and UTSC. Pitch: collect what an upper year would tell you. No accounts needed for core use; the timetable lives in the browser. Open-source claim: scrapers, database and sources "on request".

## Site map

- **Explore:** Courses `/courses`, Instructors `/professors`, Course Tree `/tree/courses`, Program Trees `/tree/programs`, Clubs `/clubs`
- **Plan:** Copilot `/copilot`, Timetable `/timetable`, Compare `/compare`, Degree Planner (coming soon)
- **Insights:** Drop Rates `/analytics/drop-rates` (placeholder: "not available yet")
- **About:** About, Methodology, Privacy, Release notes
- **Other:** Blog, Feedback, Terms, department pages *(v0.13.0)*
- **Chrome on every page:** global search (courses and instructors, ⌘F), Report button, dark/light toggle, breadcrumb, footer with disclaimer, cookie settings, version.

## Features, as observed

### Course directory
- Table with columns **Course, Terms, Rating**; a Sort control (options not seen). Release notes: sort by popularity (v0.17.0), term icons (v0.20.2).

### Course page (observed on CSC108H1)
- Header: code, title, campus, credit weight, term offered, breadth category.
- Actions: Add to timetable, official calendar link, Compare, Ask Copilot, Share.
- Full description; one-line summary; topic tags (e.g. "Coding").
- Requirements (rendered as readable prerequisite rules) and an Exclusions list.
- Reported grade averages: range summary ("C+ to B-", "9 unofficial student reports") plus per-term breakdown with expandable history.
- Student reviews with empty state and "Write the first review"; optional private grade field on the review (v0.21.0).
- Prerequisite Tree preview ("leads to" courses) linking to the full tree.
- "More in {subject}" suggestions with ratings out of 5.
- Report an issue link.
- No sections table, no charts beyond the grade list at capture time.

### Instructors
- Table: Instructor, Rating. "Instructors may appear once per campus" (later unified across campuses in v0.16.0).
- Profile leads with an instructor-specific question score; evaluation-confidence badge.

### Trees
- **Course Tree:** prerequisites and unlocks (postrequisites) for one course.
- **Program Trees:** pick a program for your campus; shows core courses including either/or choices; hover/tab highlighting of prerequisites and unlocks; shareable links; mobile controls.

### Planning
- **Timetable:** weekly grid Mon–Fri, 8 AM–8 PM; choose lecture and tutorial; clash detection; stored in browser; share link, multi-term plan links, calendar export, suggested sections, undo on removal, day-by-day phone view.
- **Compare:** 2–4 courses side by side, best value per row highlighted; empty rows hidden.
- **Copilot:** plain-English Q&A over site data with links to courses and instructors; "Ask Copilot" on course pages.
- **Degree planner:** not shipped. v0.23.0 added ACORN transcript import, program requirement comparison with gap-filling suggestions and finishing-term estimates.

### Insights
- Per-course drop rate: enrolment at last day to add vs. last day to drop without penalty; lower-bound display ("≥12%") when snapshots are partial. Campus-wide page not published until enough snapshots exist.

## Data and methodology (from `/methodology`, `/about`)

| Data | Source | Refresh |
| --- | --- | --- |
| Sections, enrolment, times, rooms | UofT timetable | Daily |
| Courses, descriptions, prerequisites | Academic calendar | Each term |
| Evaluations (ratings, responses, instructors) | Official course evaluation results | Quarterly |
| Grade averages | Community reports | Continuous |

- Course rating: respondent-weighted learning-experience question; also weighted mean of Q1–5; only sections reporting all five questions count.
- Instructor score: respondent-weighted instructor question; directory sort shrinks low-response instructors toward the mean.
- Evaluation confidence badge: share of responses from sections meeting the minimum-response guidance. High ≥90%, Moderate ≥50%, Low below.
- Prerequisites: regex parsers first, LLM for the rest. Program trees: calendar pages cleaned then LLM-parsed. Disclosed as partly LLM-interpreted.
- Pages cached up to a week. Planned move to self-hosted SQLite.
- Takedown: instructors may request correction or removal by email. Sponsorship covers LLM costs.

## Release history signal

36 releases in 3.5 months (Aug 1 → Nov 16 2026). Order of build: directory, course pages, trees → drop rates and instructor ratings → compare, sharing → requirements engine with grade minimums → program trees → department pages → Copilot → transcript import and program gap analysis. This is a sensible order to copy.

## What to copy, adapt, skip

| Item | Decision |
| --- | --- |
| Course directory, course page, instructor pages | Copy shape |
| Course and program prerequisite trees | Copy; invest early, it is the core differentiator |
| Timetable builder with clash detection | Copy |
| Compare (2–4 courses) | Copy |
| Drop rates | Adapt: depends on York enrolment snapshots we may not be able to get; see open questions |
| Official course evaluation ratings | **Blocked unknown:** York may not publish evaluations. Plan for community reviews instead |
| Grade averages (community-reported) | Copy, labelled unofficial |
| Copilot (LLM Q&A) | Later phase; cost and accuracy risk |
| Clubs | Skip for v1 |
| Blog | Skip for v1 |
