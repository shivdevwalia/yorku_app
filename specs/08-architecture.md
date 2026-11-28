# Architecture (proposal)

The owner is restarting the repo, so nothing here is fixed. The recommendation reuses what the previous build learned and keeps ops cheap.

## Recommended stack

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | Next.js (App Router) + TypeScript, server-rendered pages with incremental caching | Fast first load and SEO for course pages; matches previous build |
| Styling | CSS variables for light/dark tokens; a small component set | Both themes from day one |
| Backend / API | Next.js route handlers reading the database, or a small Python API | Keep one deploy at first |
| Scrapers / ETL | Python scripts (standard library plus `openpyxl` or ZIP/XML reader) | Previous build parsed XLSX from ZIP/XML in memory with no dependencies |
| Database | SQLite (single file) to start; Postgres when community writes need concurrency | UofT Index plans SQLite; read-heavy workload suits it |
| Search | SQLite FTS5, upgrade later if needed | No extra service |
| Hosting | One small VM or a managed Node host with a persistent volume | Decide with the owner |
| LLM use | Offline only: requirement parsing fallback, summaries, tags | Keeps runtime cost and latency off the request path |

## Components

```
sources ──► fetchers ──► raw store ──► parsers ──► normalizer ──► validator ──► publish
 (S1–S6)    (budgeted)   (optional)    (rules +     (ids, refs)   (gold set,    (atomic swap
                                        LLM)                       loss checks)   of DB/version)
                                                                                      │
                                                  web app ◄── read-only DB ◄─────────┘
                                                  community writes ──► separate writable store
```

- Read-only **catalogue DB** is rebuilt by the pipeline and swapped atomically.
- **Community DB** (reviews, grade reports, takedowns, reports) is separate so a catalogue rebuild never touches user content.
- Raw source retention is a rights question (see open questions). Default: do not retain raw HTML or downloaded files; keep parsed fields and provenance.

## Pipeline jobs

| Job | Trigger | Output |
| --- | --- | --- |
| `fetch_catalogue` | Yearly, plus weekly diff | Course records, raw requirement text |
| `fetch_checklists` | Yearly | Program groups |
| `fetch_sections` | Daily in term, if S4 reachable | Offerings, sections, meetings, snapshots |
| `parse_requirements` | After catalogue change | Requirement trees, parse status |
| `validate` | Before every publish | Gold-set accuracy, loss and drift checks |
| `publish` | After validation | New versioned DB; previous version kept for rollback if permitted |
| `build_indexes` | After publish | Search, unlocks, stats |

Each job logs request counts, failures and the budget used. No scheduled job runs without an explicit schedule definition.

## API (internal, read-only JSON)

Versioned under `/api/v1`. Contracts live in generated types shared with the frontend.

```
GET /courses?q=&faculty=&subject=&level=&credits=&term=&campus=&sort=&page=
GET /courses/{id}
GET /courses/{id}/requirements
GET /courses/{id}/unlocks
GET /courses/{id}/sections?term=
GET /tree/courses/{id}?depth=
GET /subjects  GET /subjects/{code}
GET /instructors  GET /instructors/{id}
GET /programs  GET /programs/{id}
GET /terms
POST /reviews    POST /grade-reports    POST /reports      (community write, rate-limited)
```

Responses include `provenance` and `lastUpdated` on each data block. The frontend does not compute eligibility; the server owns identity, parsing and graph logic.

## Caching

- Course, subject and tree pages cached, revalidated on publish. UofT Index caches most pages up to a week; section data needs a much shorter TTL.
- Section and enrolment blocks fetched separately (client or short-TTL) so a stale catalogue page can still show fresh sections.

## Security and privacy

- No student credentials or private records are collected, ever.
- Timetables and plans stay in browser storage or in the share-link payload.
- Reviews: optional account or low-friction anonymous with rate limits and abuse reporting; store minimum personal data; document in the privacy page.
- Secrets only in environment variables; none committed or logged.
- Fetchers: hostname allow-list including post-redirect hosts, response size caps, timeouts.
- Takedown requests must be able to purge derived data and caches.

## Testing

- Parser gold-set tests run on every change to parser code.
- Fixture-based ingestion regression using small, permitted samples.
- Contract tests between API and frontend types.
- Accessibility checks (keyboard path for tree and timetable, contrast in both themes).
- Do not report test results that were not run.

## Observability

Pipeline run log, publish history, parse-quality dashboard, and error reporting from the web app. Page showing data freshness per source.
