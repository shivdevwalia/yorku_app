# Open questions and unverified facts

## Decisions for the owner

1. **Scope of faculties for launch.** All undergraduate faculties, or start with Lassonde (where data work already exists) and expand? Recommendation: build the pipeline for all faculties, launch pages for all, but verify parser quality per faculty.
2. **Name and branding.** "YorkU Index" is a placeholder. Avoid York University's marks and anything implying affiliation; the footer disclaimer is required.
3. **Reviews: accounts or anonymous?** Anonymous gives faster cold start but more abuse; optional accounts need auth and privacy handling.
4. **Stack.** Section 08 is a proposal. Confirm or change before M1.
5. **LLM use and budget.** Offline parsing and summaries only, or also a runtime assistant? Who pays?
6. **Open-source posture.** UofT Index offers scrapers and data "on request". Decide what, if anything, to publish.
7. **Monetization / sponsorship.** None planned; note that UofT Index accepts sponsorship to cover LLM costs.

## Rights (authorization to access is not the same as rights to republish)

The owner states they are fully authorized to access York sites. These items remain open and gate public launch:

- Public display of course descriptions, prerequisite text and checklist-derived data.
- Redistribution of the compiled database or an API.
- Retention of raw source copies, snapshots and backups, and deletion policy.
- Use of instructor names and review content alongside them.
- Registrar / data-owner contact: York's copyright office (`copy@yorku.ca`, per the previous research) routes legal and vendor questions. No outreach has been sent.

Until resolved, prefer: link to the official calendar entry on every course page, show verbatim text with attribution, retain only parsed fields and provenance.

## Facts to verify (not established)

| Question | Why it matters |
| --- | --- |
| ~~Is there any anonymous route to York section data (S4)?~~ **Answered 2026-11-28: no.** Class Schedule, exam schedules and Visual Schedule Builder need Passport York login. The historical search works anonymously but has no sections. Owner must choose how to proceed (see [11-m0-source-verification.md](11-m0-source-verification.md)) | Timetable, "terms offered", instructors, drop rates |
| The historical search returned 200 to `curl` and 403 to Python `urllib`. Will it stay reachable, and at what request rate? | Ingestion of course history |
| Does York publish course evaluation results publicly? None found | Whether ratings can be official or must be community-only |
| Current Kuali catalogue ID and API shape for the target year | Previous ID was pinned to 2026–2027 |
| York's rules for how lecture/lab/tutorial sections link (primary/secondary meeting groups) | Valid section bundles for the timetable |
| Term codes and session structure (Fall/Winter, Summer, split terms) | Offering and meeting model |
| Meeting date exceptions: reading week, alternate weeks | Accurate `.ics` export |
| Campuses and delivery modes (Keele, Glendon, online, blended, hybrid) and how they appear in data | Filters and clash/travel handling |
| Accuracy of calendar rules vs. faculty pages when they disagree (e.g. MATH 2015) | Conflict handling |
| Whether Degree Progress Report or Visual Schedule Builder expose anything usable without a student login | Likely no; both are login-oriented, so do not plan around them |
| How UofT Index renders trees, filters, sort options, compare rows | Those pages load client-side and were not captured; observe in a real browser before copying UX details |

## Risks

| Risk | Mitigation |
| --- | --- |
| Section data unavailable | Catalogue-first launch; make M3 optional |
| Prerequisite parser errors mislead students | Three-valued status, "not interpreted" labels, gold set, report button, link to official calendar |
| Review cold start | Seed through student communities; no fabricated content |
| Defamation / instructor complaints | Review moderation, takedown process live from M4 |
| Source site changes break scrapers | Validation gates, quarantine, stale banners, last-valid retention |
| LLM cost and hallucination | Offline use, schema validation, cite-from-source checks |
