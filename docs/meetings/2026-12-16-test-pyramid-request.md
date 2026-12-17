---
date: 2026-12-16
type: internal
attendees: [Johnson Zhang]
duration:
---

# Test pyramid and test gates request — 2026-12-16

Not a meeting: a record of Johnson's Discord request and the plan Duet Bot wrote for it,
written here before any ADR, workflow or test changed, as CLAUDE.md requires. Tracked in GS-58.

## Attendees
- Johnson Zhang (lead)

## Purpose
Record what was asked for, so ADR-014 and the rollout PRs have a source.

## Discussion

### The request
- On 2026-12-16 Johnson asked on Discord for a plan for the site's tests. Duet Bot wrote it
  (`test-pyramid-plan.md`, attached to the request) and raised GS-58 for Johnson. Both state
  the goal as:
  - test each change at the lowest layer that can catch its bugs: many unit tests, fewer
    component tests, a few end-to-end tests;
  - pull requests and merges to main run only the suites a change can affect;
  - every production deploy runs the full suite on the exact commit before anyone approves it.
- Duet Bot surveyed `origin/main` at `a14551a` (the PR #56 merge). The plan is a proposal; the
  binding version is ADR-014.

### What exists today (checked again on `f9b6e72`, the PR #57 merge)
- Three test scripts, chained by `npm test`: `frontend/lib/content.test.mjs`,
  `frontend/cloudfront/viewer-request.test.mjs` and `frontend/scripts/check-seo.test.mjs`, all
  unit level. They held 128 `assert` call sites at `a14551a`. PR #57 added one, so there are 129.
- Each script stops at its first failing assertion.
- No Vitest, Jest, Playwright or Cypress in the lockfile, and no component or end-to-end tests.
- Checks (job `frontend`) runs lint, the tests, a preview build and `check:seo` on every PR and
  on push to main. Branch protection on main requires the `frontend` check and one approval, and
  does not require branches to be up to date (`strict: false`).
- Deploy preview runs no lint or tests. It grants `id-token: write` to the whole workflow.
- Deploy production's `verify` job requires a successful Deploy preview run for the SHA, not a
  successful Checks run. A commit whose Checks run failed on main can still be deployed.

### What the plan proposes
- About 180 unit, 45 component and 16 end-to-end tests, plus static checks that always run.
- Vitest for unit and component tests (jsdom, Testing Library). Playwright for end-to-end tests
  (Chromium; phone 375×812 and desktop 1280×800) with axe-core, on a production-mode build
  served by a small Node server that reuses `frontend/cloudfront/viewer-request.js`.
- Change-based selection (none, affected or full), falling back to the full suite when unsure.
- A `test` job before `deploy` in Deploy preview, and between `verify` and the approval in
  Deploy production.
- Ten small PRs, in order.

### Answers given later the same day
- After PR 1 opened, the rollout changed from one PR at a time to a stack: PRs 2 to 9 are built
  together, each based on the one below, and reviewed bottom up. PR 10 waits for the first
  production run that passes the full suite.
- Q1 to Q4 were answered in the Claude Code session building GS-58 (D5 to D8 below). Q2's
  answer was already part of the PR 9 instructions given with the plan.

## Decisions
- **D1** — The test work goes ahead, tracked in GS-58 (requested by: Johnson).
- **D2** — It is proposed as ADR-014. ADR-014 is accepted only after the first Deploy
  production run that passes the full suite, as ADR-010 was after its first run (GS-58
  acceptance criteria).
- **D3** — It rolls out as the plan's ten PRs, in order. Each has a GS key in its title and
  changes under ~400 lines (lockfile excluded). Each is reviewed before the next opens (requested
  by: Johnson, with the plan).
- **D4** — ADR-008 and ADR-010 are not edited. They get dated notes when ADR-014 is accepted
  (CONTRIBUTING, "History stays history").
- **D5** — Every site change runs all of Vitest; only end-to-end specs are selected (Q1;
  decided by: TODO(confirm) that the build-session answers are Johnson's).
- **D6** — Checks' push-to-main trigger is removed in PR 9 (Q2; decided by: as D5).
- **D7** — The rollback floor rises to the first commit with the full suite, and Deploy
  production's `test` job refuses older SHAs with a message naming the floor (Q3; decided by:
  as D5).
- **D8** — PR 4 takes over GS-57 (production-mode build and link check) from Desmond (Q4;
  decided by: as D5).
- **D9** — PRs 2 to 9 are opened as a stack and merged bottom up with merge commits, not
  squash, so the PRs above need no rebase (decided by: as D5).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | PR 1: these minutes and ADR-014 (proposed) | Johnson (GS-58) | 2026-12-16 |
| A2 | PRs 2 to 9, as listed in ADR-014 "Rollout" | Johnson (GS-58) | TODO(confirm) |
| A3 | Answer Q1 to Q9, each before the PR that depends on it | Johnson | see ADR-014 "Open items" |
| A4 | Tell Desmond that PR 4 takes over GS-57 | Johnson | before PR 4 merges |
| A5 | After PR 7 merges, start Deploy production on the current main SHA and reject it at the approval once `test` passes | a production reviewer | TODO(confirm) |
| A6 | Accept ADR-014; add dated notes to ADR-008 and ADR-010 | Johnson | after the first production run that passes the full suite |

## Open questions
From the plan, section 6. Recommendations and the PR each one blocks are in ADR-014,
"Open items".
- **Q1** — *Answered: D5.* Select unit and component tests too, or always run all of Vitest and select only
  end-to-end? (needs: Johnson)
- **Q2** — *Answered: D6.* Remove Checks' push-to-main trigger once Deploy preview tests every merge?
  (needs: Johnson)
- **Q3** — *Answered: D7.* Rollback floor: raise it to the first commit with the full suite, or let older SHAs
  deploy with today's checks and a warning? (needs: Johnson)
- **Q4** — *Answered: D8.* GS-57: fold it into PR 4, or land it on its own first? (needs: Johnson, Desmond)
- **Q5** — Should Duet Bot accept "end-to-end not selected", plus the production full run, for
  PRs that change no UI (its REVIEW.md stage 1b)? (needs: Johnson)
- **Q6** — Run end-to-end tests locally on the host only, or as a compose service on the
  official Playwright image? The Alpine dev container cannot run Playwright's browsers.
  (needs: Johnson)
- **Q7** — Are 90% (`lib/**`) and 80% (`components/**`) the right coverage thresholds?
  (needs: Johnson)
- **Q8** — Keep the pinned live values (prices, phone, email, names) in the content tests as a
  deliberate two-key check, or keep only the validation tests? (needs: Johnson)
- **Q9** — A weekly scheduled full run? The plan says not yet, because Dependabot's weekly npm
  PRs already trigger full runs. (needs: Johnson)

## Client-supplied facts
- None. This is about tests and the pipeline; no gym facts change.

## Promoted to
- D1 to D8 → `docs/context/decisions/ADR-014-test-pyramid-and-test-gates.md` (proposed) and the
  ADR index
- D9 → the PR descriptions only (it is how the PRs merge, not a lasting decision)
- Q1 to Q9 → ADR-014 "Open items". Not the project brief: they are internal engineering
  questions with no effect on the client, and the brief is read every session.

## Raw source
Not in the repo. The request is on Discord, and Duet Bot's plan (`test-pyramid-plan.md`) is
attached to it. GS-58 summarises the plan.
