# Pages and features

Route list with behaviour. Phase tags refer to [09-roadmap.md](09-roadmap.md). Placeholders in `{}`.

## Build status (2026-11-28)

| Route | State | Notes |
| --- | --- | --- |
| `/` | built | Hero search, catalogue stats, faculty cards, explore links |
| `/courses` | built | Search (text and code prefix), faculty, subject, level, credits, sort, URL state, pagination. No term/campus/delivery filters (no data). No "has structured prerequisites" filter yet |
| `/courses/{slug}` | built | Sections 1 to 6, 10, 11 below. Add to compare, tree link. Sections table, instructors, reviews not built (no data) |
| `/subjects`, `/subjects/{code}` | built | Grouped by faculty; subject page lists courses and links to the chart. Program links wait for M4 |
| `/tree/courses/{slug}` | built | Prerequisites left, courses that list it right, depth 1 to 3 (the graph does not group OR alternatives yet; the course page does, as "One of" blocks), dashed edges and boxes for loosely-mentioned or not-fully-interpreted rules, text version below the graph, forward column capped at 12 with a note |
| `/chart` | built | Layered by level, dot colour by subject, outlined dot for not-fully-interpreted rules, capped at 300 courses per draw, table version below. Needs a faculty, subject or level filter |
| `/compare` | built | 2 to 4 courses from the tray or `?ids=`; rows empty for all courses hidden; **no cell is highlighted as best** because no catalogue field has one better value |
| `/methodology` | built | Includes per-faculty interpretation coverage |
| `/about`, `/privacy`, `/terms`, `/disclaimer`, `/report` | built | Report channel not configured (`NEXT_PUBLIC_REPORT_URL`); the page says so |
| `/tree/programs`, `/timetable`, `/planner`, `/instructors`, `/assistant` | not built | Need M3 data (DEC-3), M4 or later |

Visual design: **YorkU Navigator**, wayfinding identity (courses are stops, prerequisites are routes). Full design system, tokens, component and page specs, copy and accessibility checklist are in [`docs/design/ui-design-brief.md`](../docs/design/ui-design-brief.md), written by a design-lead pass on 2026-11-28 and implemented the same day. Implemented from it: tokens (light and dark, ink blue and vermilion on warm paper), logo mark and wordmark, header with mobile menu, search palette, home route-map hero (labels are a real five-course chain from the catalogue), stats strip, directory with filter sidebar and mobile filter sheet, row component, pagination, course page with route strip, requirement tree as a rail with OR forks, status badges with shape plus text plus border style, at-a-glance rail and dashed unknown blocks, route map with level lanes and a focal "You are here" node, chart with outlined dots for uncertain rules, compare table, 404 and error pages, loading skeleton for the directory. Not implemented from the brief: OR junction diamonds in the graph, hover highlight of neighbours, roving-tabindex keyboard map for the chart, list-first phone mode for the map, recent searches in the palette, the "has structured prerequisites" filter, subject jump bar, methodology table of contents.

Chrome as built: sticky header, global search palette (Ctrl or Cmd+K, combobox with arrow keys and Enter, falls back to the directory), theme toggle (system by default, remembered choice, no flash), compare tray (browser-local), skip link, footer with freshness and disclaimer. Not built: breadcrumb on every page (course, tree and subject pages have one), version in footer.

Verified: pages and API return 200 with real data; screenshots checked for home, course, tree and chart at desktop width in light theme. Not verified: dark theme visually, real phone width, screen reader and full keyboard walk.

## Global chrome (all pages)

- Header: logo, nav (Explore, Plan, About), global search, Report button, theme toggle.
- Global search: courses (code, title), later instructors; keyboard shortcut (⌘/Ctrl+K); results link directly.
- Breadcrumb.
- Footer: not-affiliated disclaimer, links (Methodology, Privacy, Terms), data freshness line, version.
- Skip-to-content link. Both themes meet contrast requirements.

## `/` Home (M1)
Search box focused. Quick links: browse courses, course tree, timetable. Short statement of what data is covered and for which calendar year.

## `/courses` Directory (M1)
- Table/list: **Course** (code, title), **Credits**, **Terms** (icons or F/W/SU, only when verified), **Rating** (when it exists).
- Filters: faculty, subject, level, credits, term, campus, delivery mode, "has structured prerequisites".
- Sort: relevance, code, popularity (once tracked), rating.
- URL holds all filter state. Empty and loading states. Paginate or virtualize; server-render first page.
- Phone: single-column cards, filters in a sheet.

## `/courses/{faculty}-{subject}-{number}` Course page (M1)
Sections in order:
1. Header: code, title, credits, faculty, terms offered, campus. Actions: Add to timetable (M3), Compare (M3), Share, official calendar link.
2. Description (verbatim) and optional one-line summary + tags (marked generated).
3. **Requirements**: structured view (see engine spec), original text collapsed beneath. Unparsed rules show "Not interpreted" with original text.
4. **Exclusions** and **Cross-listed** as separate lists with explanatory labels.
5. **Leads to** (courses whose requirements reference this one).
6. Prerequisite tree preview → full tree.
7. Sections table for current/next term (M3): section code, type, day/time, room, instructor, delivery. No data → "Section data unavailable", never an empty table implying none.
8. Instructors who have taught it (M4).
9. Reviews and grade reports (M5).
10. "More in {subject}".
11. Report an issue, source and last-updated line.

## `/subjects/{code}` Subject page (M2)
Course list for the subject, short description, link to program pages that use it.

## `/instructors` and `/instructors/{id}` (M4)
- Directory: name, campus/faculty, rating, search. Sort with shrinkage toward the mean for low-response instructors (see metrics spec).
- Profile: courses taught by term, rating, confidence label, reviews. Removal/correction link. Hidden instructors return 404.

## `/tree/courses/{id}` Course tree (M2)
- Prerequisites to the left, unlocks to the right of the focal course.
- Distinguish: required, alternative (OR groups drawn as grouped nodes), corequisite, recommended, permission.
- Hover/focus highlights a node's upstream/downstream. Depth control; collapse OR groups.
- **Text parity:** an equivalent nested list below the graph, fully keyboard accessible. The graph is never the only representation.
- Unparsed requirements appear as a distinct "unknown" node.

## `/tree/programs` and `/tree/programs/{id}` (M4)
- Program picker grouped by faculty/degree; deep-linkable.
- Core courses, either/or groups, pools shown as pools with an inspectable list, optional items distinguished, year sequencing labelled "suggested".
- Click a course to highlight prerequisites and unlocks within the program.
- Covers every York faculty. Program variants whose requirement text is not (fully) parsed are listed with a "partly interpreted" or "not interpreted" label and the original text. Never substitute another program or infer from titles or filenames.
- Share link.

## `/timetable` (M3)
- Weekly grid Mon–Fri, 8:00–20:00 (extend if York sections fall outside).
- Add a course → choose sections respecting York's linked-meeting groups (do not build a Cartesian product of components).
- Clash detection between meetings, with the conflicting items named.
- Term switcher; Fall/Winter and Summer.
- Persist in browser storage. Share via link (state encoded in URL or short id). Export `.ics` using verified dates and exceptions only; if dates are unknown, disable export for that section and say why.
- Undo on remove. Phone: day-by-day view.
- Suggested sections (conflict-minimizing) at M5.

## `/compare` (M3)
Two to four courses. Rows: credits, level, terms, prerequisites, exclusions, rating, difficulty/workload (when present), grade reports, instructors. Highlight best value only where "best" is well-defined; hide rows empty for all.

## `/planner` Degree planner (M5)
Select a program checklist; mark completed courses (entered by user, stored locally). Show remaining requirement groups, courses that satisfy them, and eligible-to-take-now. Stored only in browser. Clear "informational, not an audit" label. No York login, no transcript scraping.

## `/assistant` (M6)
Plain-English Q&A grounded in site data, citing linked courses. Must refuse to answer eligibility with certainty when requirements are unparsed. Budget caps and response caching.

## Static pages (M1)
- `/about`: scope, sources, refresh table, disclaimer.
- `/methodology`: see metrics spec, every score defined.
- `/privacy`, `/terms`, `/feedback`.
- `/releases` (M6).

## Cross-cutting behaviours

- Every data block shows `calendar year` and `last updated`.
- Stale data shows a banner naming the stale source.
- Report button prefilled with page URL and entity.
- Analytics: privacy-light, cookie banner only if non-essential cookies are used.
