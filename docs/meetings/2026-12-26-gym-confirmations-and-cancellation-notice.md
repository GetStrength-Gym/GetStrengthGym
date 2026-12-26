---
date: 2026-12-26
type: internal
attendees: [Johnson Zhang]
duration:
---

# What the gym has confirmed, and the cancellation notice (2026-12-26)

Not a meeting: a record of what Johnson reported in a Claude Code session, after asking about the
claims on the live site that had no recorded confirmation.

## Attendees
- Johnson Zhang (lead)

## Purpose
Close the brief's questions about claims on the live site (Q16, Q18, Q20, Q21), and settle why Home
and the terms give different cancellation notice (Q22).

## Discussion

### Claims on the live site
- The list put to Johnson: "#1 ranked" and "since 2001", the partner names and logos, the three
  services on About, and both coaches' biographies.
- Johnson's answer: the gym has already confirmed them. Who confirmed them, when, and whether it was
  in writing was not said.

### Cancellation notice
- Johnson's rule: a membership runs for at least 12 months. To cancel, give 2 weeks' notice. Inside
  the 12 months, penalties apply as well.
- The gym's terms agree on the early cancellation fee inside the minimum term, and on 14 days'
  written notice after it. They differ on notice inside it: a member who pays the fee can leave
  with immediate effect, giving a few days' notice before the next debit (Q2).
- The Debit Success sign-up form agrees on the fee for Standard and for Sub-juniors and
  undergraduate students: "Early cancellation fees within the contract period will apply". It gives
  those two plans no 30-day period (read on 2026-12-15, recorded in the closed PR #50).
- The gym's price approval of 2026-12-14 disagrees: "30-day cancellation period on all
  cancellations". Home has shown that on all four plans.
- Flexible has no minimum term, so Johnson was asked about it separately. On 2026-12-15 its sign-up
  form said "A 30-day cancellation period applies to any cancellations", and Kevin settled on 30 days
  (GS-46). The gym's terms say 14 days for a member outside a minimum term. The suggestion put to
  Johnson was 30, to match the form. Johnson chose 14.
- Kevin's question on GS-46, whether the site should mention the early cancellation fee, is answered
  by D2: the 12-month plans now do.

## Decisions
- **D1**: The gym has confirmed the claims listed above, as they appear on the site (reported by:
  Johnson).
- **D2**: The three 12-month plans change from "30-day cancellation period." to "14 days' notice to
  cancel. An early cancellation fee applies in the first 12 months." This replaces that part of the
  2026-12-14 approval (rule from: Johnson, who saw this wording before asking for the pull request).
- **D3**: Flexible changes from "30-day cancellation period." to "14 days' notice to cancel.", with
  no fee because it has no minimum term. This replaces the 30 days Kevin settled on in GS-46
  (decided by: Johnson).
- **D4**: No price changes, so `confirmedWithClient` stays 2026-12-14.

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Get the 14 days on every plan, and the early cancellation fee on the 12-month plans, from the gym in writing, because its approval of 2026-12-14 says 30 days (`docs/maintenance/content-changes.md`, "Confirm prices with the gym") | Johnson | Before the next production deploy |
| A2 | Have the gym change Flexible's notice on its Debit Success sign-up form from 30 days (last read 2026-12-15) to 14, so nobody reads one notice on the site and agrees to another on the form | Johnson, via the gym | Before the next production deploy |

## Open questions
- **Q1**: Who at the gym confirmed D1, when, and is it in writing? (needs: Johnson)
- **Q2**: Inside the 12 months, does a member give 14 days' notice as well as paying the fee
  (Johnson's rule and the price cards), or leave with immediate effect once it is paid (the terms)?
  (needs: the gym)

## Client-supplied facts
- 12-month memberships: 2 weeks' notice to cancel, with penalties inside the 12 months (per
  Johnson).
- Flexible membership: 14 days' notice to cancel (per Johnson).

## Promoted to
- D1 → project brief Q16, Q18, Q20 and Q21; `HANDOVER.md`; `docs/design/five-page-journey.md`
- D2, D3 → `frontend/content/prices.json`; project brief Q22; `docs/design/five-page-journey.md`
- A1, A2, Q2 → project brief Q22; `HANDOVER.md`

## Raw source
Not in the repo: the messages are in the Claude Code session.
