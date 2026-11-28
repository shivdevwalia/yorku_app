# Data sources

Authorization: the owner states they are fully authorized to access York sites. This spec treats public-source collection as authorized. Retention, redistribution and public display rights are separate questions and are listed in [10-open-questions.md](10-open-questions.md). Do not bypass authentication, Cloudflare blocks or rate limits. Never collect private student records.

Full URL inventory with per-file links: [`/SOURCES.md`](../SOURCES.md).

## Source matrix

| ID | Source | Gives us | Access (as last observed, Nov 2026) | Refresh target |
| --- | --- | --- | --- | --- |
| S1 | Kuali catalogue API (`york.kuali.co/api/v1/catalog/...`), behind the academic calendar site | Course index, per-course detail: title, credits, description, prerequisite/exclusion/cross-list text | Worked anonymously; used by the previous build | Per academic year, plus a weekly check for edits |
| S2 | Academic calendar site (`{year}.calendars.students.yorku.ca`) | Program requirement pages, faculty rules, regulations | Public HTML | Per academic year |
| S1b | Kuali program API: index `.../catalog/programs/{catalogId}`, detail `.../catalog/program/{catalogId}/{pid}` | **All faculties: 155 programs, 967 degree variants** (AP 69, GL 21, SC 18, LE 17, FA 10, HH 9, EU 6, ED 3, SB 1, LW 1). Each variant carries credit-completion requirements (nested rule text, ~13 KB for one sample), degree and graduation requirements, admissions, credential, campus | Worked anonymously 2026-11-28 (index 323 KB, one detail 78 KB). The variant `pid`s have no separate endpoint (`specialization/...` returned 401); variants come nested in the program detail | Per academic year |
| S3 | Lassonde program checklists hub and linked XLSX/PDF files | Lassonde-only course lists and year sequencing. **Supplementary**: used to cross-check Lassonde programs from S1b and for suggested year sequencing, not the primary program source | Worked; 35 files; 2 PDFs unparsed | Per academic year; re-discover links from the hub each run |
| S4 | Courses site / Class Schedule (`w2prod.sis.yorku.ca/.../cdm.woa`) | Sections, meeting times, instructors, rooms, delivery mode | **Needs Passport York login (`/cds`, `/cde`, `/curexam`, and Visual Schedule Builder); verified 2026-11-28, see [11-m0-source-verification.md](11-m0-source-verification.md)** | Daily in term, if an approved route is found |
| S4b | Historical Courses Search (`.../cdm.woa/wa/hiscrs`) | Course title, effective and expiry session, description link, for courses offered in the past seven years | **Anonymous, works with `curl`; Python `urllib` got 403. No sections or instructors.** | Per academic year |
| S5 | Registrar dates (`registrar.yorku.ca/enrol/dates/...`) | Term start/end, add/drop deadlines, closures | Public HTML | Per academic year |
| S6 | Faculty pages (Math/Stats, EECS, Science, etc.) | Supplementary course info, advisory timetables | Public, unversioned | On demand |
| S7 | Course evaluation results | Ratings | **Unknown whether York publishes any; not found** | n/a |

## Ranked unknowns that shape the build

1. **Section data (S4) is the biggest risk, and M0 found no anonymous route.** Timetable builder, "terms offered", instructor pages and drop rates all need it. Class Schedule, exam schedules and Visual Schedule Builder all require Passport York login; the Kuali detail records carry no offering data; the historical search gives only effective/expiry sessions. Remaining options: ask the Registrar for an export, or a manual export by the owner. Ship a catalogue-only site first and add scheduling later. Details and options in [11-m0-source-verification.md](11-m0-source-verification.md).
2. **No official ratings.** Reviews and grade reports must come from users. This is a cold-start problem; see roadmap.
3. **Enrolment snapshots** for drop rates would need S4 daily over several terms. Defer.

## Ingestion rules

- Pin the academic-year catalogue ID; never silently switch years. Make switching an explicit, reviewed step.
- Discover checklist file links from the hub page, never guess filenames.
- Hostname allow-list in the fetcher, including after redirects.
- Bounded concurrency (previous build: 2 concurrent, serialized start delay), request budget per run, no automatic retry storms.
- Identify the client with a generic user agent that names the project, not a person.
- Store for every record: source URL, retrieval time, effective calendar year/term, parser version.
- On failure: keep last valid data, mark it stale, show a stale banner. A failed parse never means "no prerequisites" or "not offered".
- Quarantine mass loss (e.g. course count drops >10%), id drift, malformed dates, dangling references.

## Observed data quirks from the previous build (carry forward)

- Kuali course identifiers can carry whitespace (e.g. `LE/ENG `) and credit or language suffixes. Normalize explicitly.
- Duplicate PIDs and language/credit variants are **not** equivalent. Prefer English as primary, link alternates, flag for review.
- Prerequisite text uses inconsistent labels ("Prerequisite", "Pre-requisite", typos), "or"/"and" mixing, abbreviated alternatives ("EECS 1021, 1022"), cross-faculty codes (`GL/MATH`, `SC/MATH`), and permission clauses.
- Checklist year headings are suggested sequencing, not enforced.
- Checklist XLSX files contain course pools and elective slots, not only fixed courses. Keep pools as pools.
- Different sources can disagree (e.g. MATH 2015 prerequisites differ between the math department page and the EECS page). Record both and surface the conflict; do not silently merge.

## Course identity

York codes look like `LE/EECS 2030 3.00`: faculty code, subject, four-digit number, credit weight. Canonical id: `{faculty}/{subject} {number}`, with credits as an attribute. Cross-lists are explicit links, not identity. Exclusions are not equivalence.
