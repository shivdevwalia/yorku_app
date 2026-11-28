# M0 source verification

Run 2026-11-28 against the sources in [`/SOURCES.md`](../SOURCES.md). Anonymous requests only, generic user agent naming the project (no personal details), one request per URL, 1 s spacing, about 25 requests total. Nothing was retained in the repo; raw responses stayed in a temp directory.

## Result in one line

**Catalogue, program checklists, term dates and course history are collectable anonymously today. Live section data (meetings, instructors, enrolment) and exam schedules are not: they sit behind Passport York login.**

## Per-source results

| Source | URL (see SOURCES.md) | Result | Usable for |
| --- | --- | --- | --- |
| Kuali catalogue metadata | `york.kuali.co/api/v1/catalog/public/catalogs/691dc968c6306e23358308fc` | 200 JSON. Title "York FW26/27 Undergrad Calendar", valid 2026-05-15 to 2027-05-14, query filters to active undergraduate courses | Calendar-year pinning |
| Kuali course index | `.../catalog/courses/{catalogId}` | 200 JSON, 5.8 MB, **10,612 courses across 240 subject codes, all faculties** (AP, LE, SC, etc.) | Full undergrad catalogue (M1), not Lassonde only |
| Kuali course detail | `.../catalog/course/{catalogId}/{pid}` | 200 JSON, ~2 KB. Fields: title, number, credits (min/max/value), description (contains requirement text), campusLocation, crosslistedQuestion, groupFilter2, languageOfInstruction, dates. **No terms-offered, delivery or section fields** (`customFields` empty for the sampled course) | Descriptions, prerequisites, credits |
| Academic calendar site | `2026-2027.calendars.students.yorku.ca/academic-calendar` | 200 HTML | Program pages, rules |
| Lassonde checklists hub | `lassonde.yorku.ca/student-life/2026-2027-program-checklists` | 200 HTML; **35 XLSX/PDF links**, matching the earlier count | Program requirements (Lassonde) |
| Lassonde first-year timetable page | `lassonde.yorku.ca/discover/cn1` | 200 HTML | Predetermined first-year choices only |
| Sample timetables PDF | `.../Sample-Timetables-4.pdf` | 200, PDF, ~1 MB. **Contents not inspected** | Possibly advisory sample schedules |
| Registrar term dates | `registrar.yorku.ca/enrol/dates/2026-2027/fall-winter` | 200 HTML | Term boundaries, add/drop deadlines, closures |
| Courses site FAQ | `registrar.yorku.ca/courses_site/faq.html` | 200 HTML | Vocabulary, link to other Courses-site routes |
| **Historical Courses Search** | `w2prod.sis.yorku.ca/.../cdm.woa/wa/hiscrs` | **200, anonymous** (was 403/410 in the Nov 13 research). One query (LE / EECS / 2030) worked and returned: title, **effective session** (Fall 2018), **expiry session** ("Present"), link to description. Covers courses offered in the past seven years. **No sections, meetings, instructors or enrolment** | Course validity history, "previously offered as", retired-course detection |
| Class Schedule (`.../DirectAction/cds`) | | 200 but **redirects to Passport York login** | Not collectable anonymously |
| Exam schedule routes (`cde`, `curexam`) | linked from FAQ | **Passport York login** | Not collectable |
| Visual Schedule Builder | `schedulebuilder.yorku.ca` | **Passport York login** | Not collectable |
| Other Courses-site routes | `regobs`, `ExamConflicts`, `BuildingAcron` | 200 anonymous | Building codes list (`BuildingAcron`) is useful for room/campus mapping; the others are notices |

## Client sensitivity (important for the scraper)

- The historical search returned **200 to `curl` but 403 to Python `urllib`** for the same URL and user agent. The server filters by client. This is fragile: a fetcher that works today can start getting 403.
- Do not try to disguise the client or evade the filter. Use a plain, identified client, keep volume low, and treat 403 as "stop and mark source unavailable", not "retry harder".
- The search is a stateful WebObjects form: GET the page to obtain a session id and form action, POST faculty selection (which fills the subject list), then POST faculty + subject index + optional number + year-level index. Session-bound URLs must not be stored.
- Faculty list on that form: AK, AP, AS, ED, ES, EU, FA, GL, GS, HH, LE, LW, SB, SC. Lassonde subject list: CCCC, CIVL, COOP, CSSD, DIGT, EECS, ENG, ESSE, MECH, TECL, TRON.

## Addendum: program data for all faculties (2026-11-28, later in the same session)

Triggered by the owner's decision that the site covers all of York, not only Lassonde. Three more anonymous requests.

| Source | URL | Result |
| --- | --- | --- |
| Kuali program index | `york.kuali.co/api/v1/catalog/programs/691dc968c6306e23358308fc` | 200 JSON, 323 KB. **155 programs across 10 faculties**: AP 69, GL 21, SC 18, LE 17, FA 10, HH 9, EU 6, ED 3, SB 1, LW 1. Nested **967 degree variants** (e.g. "Actuarial Science - Bachelor of Arts - Honours") |
| Kuali program detail | `.../catalog/program/{catalogId}/{pid}` | 200 JSON, 78 KB for one program. Fields per variant include `creditCompletionRequirements` (~13 KB of nested rule text), `degreeRequirements` (often a pointer to the Faculty Rules section), `graduationRequirements` (e.g. honours GPA gate), `admissionsRequirements`, `continuingRequirements`, `credentialEarned`, `campusLocation`, `courseAvailabilityOffreDeCours` |
| Other path shapes | `public/programs/...`, `program/{catalogId}` (no pid), `specialization/...` | 401 or 404: not usable. Variants come nested inside the program detail |

Consequences:
- Program trees (M4) can cover every faculty from one source, not only the Lassonde spreadsheets. The spreadsheets become a supplementary source.
- Fetching all programs is about 155 detail requests, small and well within a budget.
- Requirement text is free text with nested "complete all/any of the following" structure and credit-count rules. It needs the engine in [06-prerequisite-engine.md](06-prerequisite-engine.md), extended with group rules. Faculty-wide rules are referenced, not included.
- Not yet checked: how consistent the text structure is across faculties, how many variants parse cleanly, and whether the program index omits non-calendar programs.

## Conclusions for the spec

1. **M1 is fully unblocked** and larger than assumed: the Kuali index already covers all undergraduate faculties, so the all-faculties launch is realistic.
2. **M3 (timetable) remains blocked** for lack of an anonymous section source. No route found that does not need a student login.
3. **"Terms offered" cannot be shown from Kuali.** The historical search gives effective/expiry sessions (is the course still active?), which is not the same as offered this term.
4. **Course history is newly available** and can feed: retired-course flags, "previously offered as", and warnings when a course's expiry session is before the target year.
5. Ratings still have no official source (not re-tested; nothing in York's public routes suggests one).

## Options for section data (ask owner to choose)

| Option | Effort | Risk |
| --- | --- | --- |
| A. Ask the York Registrar for an official export or feed, citing the project | Low effort, slow | May be declined or take weeks |
| B. Owner runs a manual, logged-in export from their own account of public timetable data | Medium | Terms-of-use and scale unclear; a login is the owner's, not ours; do not automate it without explicit permission |
| C. Ship catalogue-only, defer scheduling | None | No timetable or terms-offered |
| D. Crowdsource "I took/teach this in term X" | Medium | Slow, incomplete, but honest |

Recommendation: do **C now** and send the **A** request in parallel. Do not build anything that automates a Passport York login.

## Follow-ups still open from M0

- Inspect the Sample Timetables PDF contents and the first-year timetable page for usable per-course term information.
- Measure Kuali refresh behavior (compare two fetches a week apart) and course-level change rate.
- Check the Kuali course count against the calendar's own listing to detect filtering gaps (e.g. courses with `includeInCalendar.undergraduate` false).
- Run the historical search across all faculties for a bounded set of subjects to gauge coverage and rate-limit behavior before designing ingestion around it.
- Rights questions in [10-open-questions.md](10-open-questions.md) remain open.
