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
  term." `prices.sample.json` keeps its detail lines, because it isn't shown once prices are confirmed.
- **D3** — On phones (under 600px) the plan name now sits above the price in the price cards, because
  the longer names wrapped to 7 lines at 375px beside the price. This reverses D1 of
  `2026-11-25-site-review.md` for the plan cards' phone layout only; its side-by-side passes and
  whole-dollar prices stay. Height of the whole memberships section:

  | Width | `main` (old names, old layout) | New names in the old layout | This change | Compared with `main` | Compared with new names in the old layout |
  |---|---|---|---|---|---|
  | 320px | 1754px | 1906px | 1808px | 54px taller | 98px shorter |
  | 375px | 1634px | 1734px | 1714px | 80px taller | 20px shorter |
  | 390px | 1614px | 1656px | 1714px | 100px taller | 58px taller |
  | 414px | 1576px | 1618px | 1676px | 100px taller | 58px taller |

  This decision covers phones only; D4 covers 600px and up. (decided by: Desmond,
  under Johnson's request on GS-50 to make any needed changes)
- **D4** — From 600px up the plan cards use a CSS subgrid, so plan prices align across the cards in a
  row however many lines each name takes (before, they were up to 78px apart at 1280px). This assumes
  at most five rows per card: the name, the price and up to three detail lines, the current maximum.
  A fourth detail line would print over the third until the row count in `globals.css` is raised, so
  a check in `frontend/lib/content.test.mjs` fails if any plan has more than three.
  (suggested by: Kevin, in review on PR #57; decided by: Desmond)
  Rows are shared by position, not by meaning. Standard (12 month minimum term) has two detail lines
  and the other plans have three, so its "30-day cancellation period." sits level with
  "$45 joining fee." on the other cards in its row, and its last row is empty. This is accepted
  (decided by: Desmond).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Review and merge the plan-name PR, then deploy it | Desmond | TODO(confirm) |
| A2 | Check the preview on real phones (Safari and Chrome) | Desmond | after merge |

## Open questions
- None new.

## Client-supplied facts
- None new. Prices and terms are those confirmed in
  `2026-12-14-price-and-running-cost-confirmation.md`.

## Promoted to
- D1, D2 → `frontend/content/prices.json`, `frontend/content/prices.sample.json` (names only),
  `docs/maintenance/content-changes.md`, `docs/design/five-page-journey.md`
- D3 → `frontend/app/globals.css`, `docs/design/five-page-journey.md`
- D4 → `frontend/app/globals.css`, `frontend/lib/content.test.mjs`,
  `docs/maintenance/content-changes.md`

## Raw source
None in the repo. Johnson's request is on GS-50 in Jira.
