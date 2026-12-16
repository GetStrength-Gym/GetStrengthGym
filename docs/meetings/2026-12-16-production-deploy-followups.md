---
date: 2026-12-16
type: internal
attendees: [Johnson Zhang]
duration:
---

# Production deploy follow-ups — 2026-12-16

Not a meeting: a record of Johnson's answers on GS-50, written here before any ADR or doc changed,
as CLAUDE.md requires. Follows `2026-12-15-production-deploy-decisions.md`.

## Attendees
- Johnson Zhang (lead)

## Purpose
Close the questions left after the production workflow was merged and first run.

## Discussion

### First production run
- Deploy production run #1 deployed commit `2a08c83` on 2026-12-16, approved by Johnson. It
  assumed the production role through OIDC and uploaded.

### Sign-up form plan names
- Johnson checked the live Debitsuccess form on 2026-12-15. It names the plans differently from the
  site; the prices match.

| Site | Sign-up form |
|---|---|
| Coaching | Coaching membership |
| Standard | Standard membership (12 month minimum term) |
| Flexible | Standard membership (flexible term) |
| Sub-junior and undergraduate | Sub-juniors and undergraduate students (12 month minimum term) |

## Decisions
- **D1** — ADR-010 is accepted (decided by: Johnson).
- **D2** — The role's OIDC trust policy allows the `production` environment, as run #1 showed.
  Nothing to change there (confirmed by: Johnson).
- **D3** — The existing wording about the WPX bill stays as it is (decided by: Johnson).
- **D4** — Johnson updates `docs/requirements.md` and the client's Google Doc for the confirmed
  prices (decided by: Johnson).
- **D5** — The site's plan names should be lined up with the sign-up form (decided by: Johnson).
  A separate follow-up PR does this (owner: Desmond).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Update `docs/requirements.md` and the client's Google Doc for the confirmed prices | Johnson | TODO(confirm) |
| A2 | Line the site's plan names up with the sign-up form, in its own PR | Desmond | TODO(confirm) |

## Open questions
- None new.

## Client-supplied facts
- None new. The site's plan names and prices are those confirmed in
  `2026-12-14-price-and-running-cost-confirmation.md`.

## Promoted to
- D1, D2 → ADR-010 (accepted) and the ADR index; the first run is also noted in `README.md`,
  `docs/maintenance/content-changes.md` and `docs/maintenance/domain-and-dns.md`
- D3 → no change needed
- D4 → `HANDOVER.md`
- D5 → not yet; follow-up PR (A2)

## Raw source
None in the repo. Johnson's answers are on GS-50 in Jira; the run is in the repo's Actions tab.
