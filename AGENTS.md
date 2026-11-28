# Agent instructions

**Read [`state.md`](state.md) first, before any other file and before any implementation.** It is the shared tracker for all agent sessions: current status, claimed tasks, decisions, blockers and handoff notes. Then read [`implementation.md`](implementation.md). Requirements are in [`specs/`](specs/00-overview.md); source inventory is in [`SOURCES.md`](SOURCES.md).

Before you stop, update `state.md` (task status, files touched, real validation output or "not run", handoff note).

## Rules

- Claim a task in `state.md` before starting it. Do not take a task that is `in-progress` and under 24 hours old.
- Stay inside the claimed task. Run at most two implementation sessions at once, only on independent tasks.
- Use anonymous public York sources only. Never automate a Passport York login. Never disguise the client or evade a 403; stop and mark the source unavailable.
- Respect fetcher limits in `implementation.md` (host allow-list, low concurrency, request budget, no retry loops, generic user agent with no personal details).
- Unknown is not zero: show unparsed rules, missing sections and missing grades as unknown.
- Do not invent or report test results you did not see.
- Never commit secrets, personal data, raw York source dumps or generated data.
- Ask the user before: resolving any decision in `state.md`, merging, pushing, deploying, publishing York data, contacting York, or contradicting a spec.
