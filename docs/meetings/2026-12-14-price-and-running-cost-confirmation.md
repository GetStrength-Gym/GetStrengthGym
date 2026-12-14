---
date: 2026-12-14
type: client
attendees: []
duration:
---

# Price and running-cost confirmation — 2026-12-14

Not a meeting: a record of two client confirmations passed to the team on 2026-12-14, written
here before any code changed, as CLAUDE.md requires.

## Attendees
- TODO(confirm): who at GetStrength confirmed, and who on the team received it.

## Purpose
Record GetStrength's confirmation of membership prices (GS-46) and of AWS running costs (ADR-004).

## Discussion

### Prices (GS-46)
- GetStrength confirmed the price list below, "approved by the gym, 14 Dec 2026".
- The numbers match the unconfirmed Figma observations in `prices.sample.json`. The sample's
  other detail lines (billing frequency, "Gym access, programming and coaching") were **not**
  part of this confirmation and are not copied into `prices.json`.
- The confirmation calls the student plan "Sub-junior and undergraduate", so the plan is
  renamed from "Student / sub-junior" to match (its `id` is unchanged). Plan names follow the
  client's sign-up form (GS-8, `docs/maintenance/content-changes.md`). TODO(confirm): that the
  sign-up form uses the same name.

### Running costs (ADR-004)
- The team was told GetStrength has agreed to the AWS running costs set out in
  `docs/requirements.md` ("Running costs after launch").
- TODO(confirm): the date and form of that agreement (in writing or verbal), and whether a
  specific monthly figure was agreed. `docs/requirements.md` promises to show the client "the
  actual figure before launch".

## Decisions
- **D1** — The prices below are the production prices; `confirmedWithClient` is 2026-12-14
  (decided by: GetStrength).
- **D2** — GetStrength agrees to the AWS running costs on its own account, as described in
  `docs/requirements.md` (decided by: GetStrength; date and form TODO(confirm)).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Fill in the TODO(confirm) items above | Johnson | Before launch |
| A2 | Re-upload the client Google Doc so it matches `docs/requirements.md` | Johnson | Before launch |

## Open questions
- **Q1** — Did GetStrength also agree to the change-request guide and developer handover
  replacing the $110 staff how-to guide (`HANDOVER.md`)? Not covered by this confirmation.
  (needs: client)

## Client-supplied facts
GetStrength confirmed prices (approved by the gym, 14 Dec 2026):
- Standard: $27.99/week, 12 month minimum
- Flexible: $35.99/week, no minimum term
- Sub-junior and undergraduate: $18.99/week, 12 month minimum, proof of age or study needed
- Coaching: $54.99/week, 12 month minimum (no flexible coaching option)
- $45 joining fee on all memberships
- Day pass $30, weekly pass $45
- 30-day cancellation period on all cancellations

## Promoted to
- D1 → `frontend/content/prices.json` (`confirmedWithClient: "2026-12-14"`)
- D2 → `HANDOVER.md`, `CLAUDE.md` (running-cost status)
- Q1 → `HANDOVER.md`

## Raw source
None in the repo. TODO(confirm): where the written confirmation is kept.
