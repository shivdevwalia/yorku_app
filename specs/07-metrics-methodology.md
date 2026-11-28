# Metrics and methodology

Every number on the site must be defined here and on the public `/methodology` page.

## Principle

A number without its evidence is misleading. Show the sample size, source, and a confidence label next to each metric.

## Course rating (community reviews)

York evaluation results are not known to be public (see open questions), so the headline rating comes from site reviews.

- Scale 1–5. Show mean **and** count.
- Below a minimum review count (suggest n < 5), show "Not enough reviews" instead of a number in lists; allow showing the number on the course page with a low-evidence label.
- Sort by a shrunk mean: `(n·mean + k·global_mean) / (n + k)`, with k tuned (start at 5), so a single 5-star review cannot top the list.
- If York evaluation data is later found, show it separately from community reviews; never blend them.

## Instructor score

Same approach, from reviews tied to an instructor. Directory default sort uses the shrunk mean. Profile leads with instructor-specific score. Instructor pages are subject to the takedown policy.

## Evidence confidence label

| Label | Rule (suggested) |
| --- | --- |
| High | n ≥ 30 reviews or ≥ 90% of responses from sections meeting a size-appropriate minimum, if evaluation data exists |
| Moderate | n ≥ 10 |
| Low | below that |
| Unavailable | no reviews |

UofT Index used 90% / 50% cut-offs against U of T's minimum-response bands. Our cut-offs are our own; state so.

## Reported grade averages

- Users select a letter-grade bucket for a course and term. Aggregate to range and per-term mode/median.
- Labelled **unofficial student reports** with n.
- Individual submissions never shown. Minimum n (suggest 3) before showing a per-term value.
- Optional grade on a review is private.
- Abuse control: one report per user per course-term; rate limits.

## Drop rate (P2, conditional)

Definition: enrolment at the last day to add vs. last day to drop without academic penalty, from daily snapshots, for terms where both exist.
- Not the late-withdrawal deadline.
- If snapshots cover only part of the window, show a lower bound ("≥12%").
- States only how often students left, not why.
- Not shipped until daily section feed access exists and at least one full term of snapshots has been collected. The campus-wide page waits for sufficient coverage.

## Difficulty and workload

Optional 1–5 fields on reviews. Same display rules as rating. UofT Index does not document these, so this is our design choice and can be cut.

## Parse quality metrics (internal, shown in admin)

- % of courses with structured / partial / unparsed requirements.
- Gold-set accuracy per release.
- Unresolved course references count.

## Freshness

| Data | Target |
| --- | --- |
| Catalogue (courses, descriptions, rules) | Each academic year; weekly diff check |
| Sections and enrolment | Daily during registration and term, only if source is reachable |
| Program checklists | Each academic year |
| Reviews / grades | Live |

Show per-field "last successfully checked" date, not just access time. On failure, keep last valid data, mark stale, disable features that depend on it (e.g. timetable export). Missing means unknown.

## Moderation

- Reviews: automated filter plus report queue; reports reviewed within a stated time.
- No personal attacks on named individuals; criticize teaching, not people.
- Removal path for instructors: correct, hide profile, or delete course history, by email, acknowledged and logged.

## Disclaimers on methodology page

- Independent student project, not affiliated with York University.
- Reviews are individual opinions; ratings are not a measure of teaching quality.
- Prerequisite parsing may be partly automated; the York academic calendar and Registrar are authoritative.
