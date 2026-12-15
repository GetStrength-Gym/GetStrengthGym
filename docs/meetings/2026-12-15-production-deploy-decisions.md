---
date: 2026-12-15
type: internal
attendees: [Johnson Zhang]
duration:
---

# Production deploy decisions — 2026-12-15

Not a meeting: a record of Johnson's answers on GS-43 and GS-50, and of the review of PR #53
(the production workflow), written here before any ADR or doc changed, as CLAUDE.md requires.

## Attendees
- Johnson Zhang (lead)

## Purpose
Answer the open TODO(confirm) items in ADR-010 and ADR-011, and record how production is deployed.

## Discussion

### Production environment (GS-50)
- The GitHub `production` environment has three required reviewers: Desmond, Kevin and Johnson.
  Self-review is blocked, administrator bypass is off, and it deploys from `main` only.
- Environment secrets: `PRODUCTION_AWS_ROLE_ARN`, `PRODUCTION_BUCKET`,
  `PRODUCTION_CLOUDFRONT_DISTRIBUTION_ID`. Environment variable: `SITE_URL`, the real domain.
  Only the names are recorded here.

### Production workflow (PR #53)
- Run it from `main` with the full 40-character SHA of a commit that has a green **Deploy
  preview** run. The first target is `2a08c83`.
- Rollback works only for `b4d3f2a` (the PR #47 merge) or later.
- One deploy runs at a time and GitHub keeps one waiting run, so a third run cancels the second.
- The review asked for the README, the runbook and ADR-010 to be updated before the first real run.

### Flat-rate CloudFront plans
- Two things block them today:
  - a plan can't use a web ACL shared with another distribution, so each distribution would need
    its own, which undoes ADR-011;
  - AWS won't put an account that uses the Free Tier on a plan.

### Running costs (ADR-004)
- The agreement reported on 2026-12-14 came from the gym owner, Joe, over messages. Johnson keeps
  the screenshots privately, outside this repo.

## Decisions
- **D1** — The `production` environment is set up as above; any of the three reviewers can approve
  a run they did not start (decided by: Johnson).
- **D2** — Only Desmond and Johnson may deploy production by hand, and only when the production
  workflow is unavailable. They post on GS-43 before starting, and again once the launch checks
  pass (decided by: Johnson).
- **D3** — Manual access is through IAM Identity Center, with the SSO profile
  `getstrength-production`, set up with `aws configure sso` (decided by: Johnson).
- **D4** — Flat-rate CloudFront plans are compared under GS-40 after launch, using list prices
  only. Nothing changes before launch (decided by: Johnson).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Say whether ADR-010 can be marked accepted | Johnson | TODO(confirm) |
| A2 | Compare the flat-rate plans (GS-40) | TODO(confirm) | After launch |

## Open questions
- **Q1** — Did the client agree to a specific monthly figure for running costs? TODO(confirm)
  (needs: Johnson)
- **Q2** — TODO(confirm): `docs/requirements.md` still says prices need current-gym approval and has
  the price checkbox unticked; update it and the client's Google Doc to match. (needs: Johnson)

## Client-supplied facts
- None new. The running-cost agreement is the one in
  `2026-12-14-price-and-running-cost-confirmation.md` D2.

## Promoted to
- D1, D2, D3 → ADR-010 (still proposed), `docs/maintenance/content-changes.md`, `README.md`
- D4 → ADR-011 (still proposed)
- Running costs, Q1 → ADR-010, ADR-011, `HANDOVER.md`, `CLAUDE.md`, project brief Q5
- Q2 → `HANDOVER.md`

## Raw source
None in the repo. Johnson's answers are on GS-43 and GS-50 in Jira; the review is on PR #53.
