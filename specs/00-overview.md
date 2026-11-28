# YorkU Index — Overview (working title)

A student-built course-discovery site for York University, modelled on [UofT Index](https://uoftindex.com). It collects what an upper-year student would tell you (course info, prerequisites, who teaches it, how hard it is, how to plan) into one fast, simple site.

Independent student project. Not affiliated with, endorsed by, or sponsored by York University. Say this in the footer, as UofT Index does.

## Spec index

| File | Contents |
| --- | --- |
| [01-uoftindex-analysis.md](01-uoftindex-analysis.md) | What UofT Index does, page by page, and what we could not observe |
| [02-product-requirements.md](02-product-requirements.md) | Goals, users, scope, feature list with priorities |
| [03-data-sources.md](03-data-sources.md) | York sources, what each yields, access status, refresh cadence |
| [04-data-model.md](04-data-model.md) | Entities and fields |
| [05-pages-and-features.md](05-pages-and-features.md) | Route-by-route behaviour |
| [06-prerequisite-engine.md](06-prerequisite-engine.md) | Parsing free-text rules into a structured requirement tree |
| [07-metrics-methodology.md](07-metrics-methodology.md) | How ratings, drop rates and other numbers are computed and labelled |
| [08-architecture.md](08-architecture.md) | Proposed stack, pipeline, API, caching |
| [09-roadmap.md](09-roadmap.md) | Phased delivery |
| [10-open-questions.md](10-open-questions.md) | Decisions the owner must make and facts still to verify |
| [11-m0-source-verification.md](11-m0-source-verification.md) | Results of probing the York sources on 2026-11-28 |

## Principles

1. **Fast and simple.** Server-rendered, cached pages. No account needed for core use.
2. **Show provenance.** Every number says where it came from and how much evidence is behind it.
3. **Unknown is not zero.** A missing prerequisite parse, grade or section means "unknown", never "none" or "not offered".
4. **Use official sources first.** Community data (reviews, grade reports) is labelled as unofficial.
5. **Original design.** Take the product shape from UofT Index, not its name, branding, copy or visuals.

## Status of this spec

Written 2026-11-28 from public pages of uoftindex.com plus the York source inventory in `/SOURCES.md`. Nothing here has been implemented. York-specific facts that were not verified are collected in [10-open-questions.md](10-open-questions.md).
