---
date: 2026-12-15
type: internal
attendees: [Kevin]
---

# Flexible cancellation notice — 2026-12-15

Not a meeting: a correction to the confirmed membership terms that Kevin left on GS-46. It changes
one term shown on the site; no price changes.

## Purpose
Record that the Flexible membership has a different cancellation notice from the other plans.

## Discussion
- The gym's 2026-12-14 approval says "30-day cancellation period on all cancellations"
  (`2026-12-14-price-and-running-cost-confirmation.md`), so every plan shows 30 days.
- Kevin's GS-46 comment of 2026-12-15: "For flexible need to give a week notice for cancellation".
- The two disagree for Flexible. The later one is used here; Q1 asks for its source.
- Kevin, later the same day: "the flexible and coach price came from the admin team". Kevin has
  contacted Johnson about the mismatch with Debit Success on Flexible.

### What the sign-up form says
Read on the live Debit Success form (`site.json` `joinUrl`) on 2026-12-15, without submitting it.
Prices and the $45 one-off payment match `prices.json` on all four plans. The terms do not:
- Flexible: "A 30-day cancellation period applies to any cancellations." This contradicts D1.
- Standard, and Sub-junior and undergraduate: "Early cancellation fees within the contract period
  will apply." The site does not mention these fees, and the form gives no 30-day period for them.
- Coaching: "No minimum contract term applies", but also "for a minimum of 12 months". Johnson
  confirmed 12 months on GS-46 (2026-12-14).

## Decisions
- **D1** — Flexible shows "One week's notice to cancel." Standard, Coaching and Sub-junior and
  undergraduate keep the 30-day cancellation period. Changes the Flexible part of the 2026-12-14
  cancellation term. Not to go live until Q1 is answered and the form agrees.
  (decided by: Kevin)

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Ask the gym to settle Q1 and Q2 in writing | Kevin | Before launch |
| A2 | Have the gym correct the Debit Success form: Flexible's notice if it is one week, and Coaching's minimum term | Kevin, via the gym | Before launch |

## Open questions
- **Q1** — Is Flexible's notice one week or 30 days? The gym's 2026-12-14 approval and its own form
  both say 30 days. If it is 30 days, D1 is dropped. Kevin has asked Johnson to confirm.
  (needs: Johnson, then the gym in writing)
- **Q2** — Should the site mention the early cancellation fees on the 12-month plans? "30-day
  cancellation period" alone could read as a free way out. (needs: the gym)

## Client-supplied facts
- Flexible: one week's notice to cancel (per Kevin; gym source TODO(confirm), Q1).
- The form's wording quoted above.

## Promoted to
- D1 → `frontend/content/prices.json`
- Q1, Q2 → open on GS-46
