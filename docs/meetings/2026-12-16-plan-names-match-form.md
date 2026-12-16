---
date: 2026-12-16
type: internal
attendees: [Johnson Zhang, Desmond]
duration:
---

# Plan names match the sign-up form — 2026-12-16

Not a meeting: a record of Johnson's request on GS-50 and the new names, written here before
`prices.json` changed, as CLAUDE.md requires. Carries out D5 and A2 of
`2026-12-16-production-deploy-followups.md`.

## Attendees
- Johnson Zhang (lead)
- Desmond (developer)

## Purpose
Line the site's plan names up with the live Debitsuccess sign-up form.

## Discussion
- Johnson checked the live form on 2026-12-15: the prices match the site, the plan names differ. The form's own
  names are in the table in `2026-12-16-production-deploy-followups.md`.
- Johnson asked for the site's names to be lined up with the form.

| Plan `id` | Old name | New name |
|---|---|---|
| `standard-12-month` | Standard | Standard (12 month minimum term) |
| `standard-flexible` | Flexible | Standard (flexible term) |
| `coaching` | Coaching | Coaching (unchanged) |
| `sub-juniors-students-12-month` | Sub-junior and undergraduate | Sub-juniors and undergraduate students (12 month minimum term) |

- The form says "Coaching membership" and "Standard membership (…)". The site's names leave out the
  word "membership"; the rest of the wording is the same.

## Decisions
- **D1** — The site's plan names are lined up with the sign-up form (decided by: Johnson), using
  the new names in the table above (wording from: Desmond).
- **D2** — Only names change. Plan ids, prices, periods and `confirmedWithClient` (2026-12-14) stay
  as they are. Detail lines that repeat the name are dropped; the flexible plan keeps "No minimum
  term."

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Review and merge the plan-name PR, then deploy it | Desmond | TODO(confirm) |

## Open questions
- None new.

## Client-supplied facts
- None new. Prices and terms are those confirmed in
  `2026-12-14-price-and-running-cost-confirmation.md`.

## Promoted to
- D1, D2 → `frontend/content/prices.json`, `frontend/content/prices.sample.json` (names only),
  `docs/maintenance/content-changes.md`, `docs/design/five-page-journey.md`

## Raw source
None in the repo. Johnson's request is on GS-50 in Jira.
