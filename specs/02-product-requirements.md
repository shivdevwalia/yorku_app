# Product requirements

## Goal

Help York undergraduates choose courses and plan terms with accurate, fast, honest information: what a course is, what it requires, who teaches it, when it runs, and what other students say.

## Users

| User | Need |
| --- | --- |
| Current undergrad choosing next term's courses | Find courses, check prerequisites, build a clash-free timetable |
| Prospective / first-year student | Understand what a program requires and what each course leads to |
| Student comparing two courses or instructors | Side-by-side facts and reviews |
| Instructor / York staff | Correct or remove their data |

Scope: **all of York's undergraduate faculties** (AP, AS, ED, ES/EU, FA, GL, HH, LE, LW, SB, SC and others present in the catalogue), 10,612 courses and 155 programs in the 2026-2027 catalogue. Nothing is Lassonde-only. The previous build covered Lassonde only; do not reuse its Lassonde-specific assumptions. Graduate programs stay out of scope.

## Feature list

Priority: **P0** launch, **P1** soon after, **P2** later.

### Discover
| ID | Feature | Pri |
| --- | --- | --- |
| D1 | Course directory: search, filter (faculty, subject, level, credits, term, campus, delivery mode), sort | P0 |
| D2 | Course page: description, credits, faculty/subject/number, terms offered, prerequisites, exclusions, cross-lists, "leads to" | P0 |
| D3 | Global search across courses (and instructors, once D4 exists), keyboard shortcut | P0 |
| D4 | Instructor directory and profile pages | P1 |
| D5 | Subject / department pages | P1 |
| D6 | One-line course summaries and topic tags | P2 |

### Understand requirements
| ID | Feature | Pri |
| --- | --- | --- |
| R1 | Human-readable prerequisite rules with AND/OR/grade-minimum/permission/co-requisite | P0 |
| R2 | Course tree: prerequisites and unlocks | P0 |
| R3 | Program tree from checklists/calendar | P1 |
| R4 | Unknown/unparsed rules shown as original text with a visible "not interpreted" label | P0 |

### Plan
| ID | Feature | Pri |
| --- | --- | --- |
| P1 | Timetable builder: pick sections, clash detection, weekly grid, browser-local save | P1 |
| P2 | Share link and calendar (.ics) export | P1 |
| P3 | Compare 2–4 courses | P1 |
| P4 | Degree progress / gap analysis from a chosen program checklist | P2 |
| P5 | Q&A assistant over site data | P2 |

### Community and insight
| ID | Feature | Pri |
| --- | --- | --- |
| C1 | Course reviews (optional account or anonymous with abuse controls) | P1 |
| C2 | Community-reported grade averages, labelled unofficial | P2 |
| C3 | Drop rate per course | P2, only if enrolment snapshots are obtainable |
| C4 | Report-an-issue button on every page | P0 |

### Site
| ID | Feature | Pri |
| --- | --- | --- |
| S1 | Methodology, privacy, terms, disclaimer pages | P0 |
| S2 | Dark/light theme, keyboard accessible, phone layout | P0 |
| S3 | Instructor takedown/correction process | P1 (P0 once instructor pages ship) |
| S4 | Release notes page | P2 |

## Non-goals (v1)

- Registration, enrolment or any action inside York systems.
- Anything requiring a student's York login or private records.
- Clubs directory, blog.
- Graduate programs.
- Guarantee of eligibility. The site informs; the York Registrar decides.

## Quality requirements

- Course and directory pages load fast from cache; list pages usable on a phone.
- WCAG 2.1 AA target: keyboard navigation, text equivalent for every tree/graph, sufficient contrast in both themes.
- Every page shows the source term/calendar year and a "last updated" date.
- Parsed prerequisites carry a confidence/parse status; nothing silently guessed.
- No secrets in the repo. Respect request budgets when scraping.

## Success measures

Placeholders until the owner sets targets: share of courses with fully parsed prerequisites; share of sections with fresh data (<24 h in term); p75 page load; weekly active users; review count.
