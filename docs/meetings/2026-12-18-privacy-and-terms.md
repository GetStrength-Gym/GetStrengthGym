---
date: 2026-12-18
type: internal
attendees: [Kevin Wang]
duration:
---

# Privacy policy and terms pages — 2026-12-18

Not a meeting: a record of how the gym's document became two pages (GS-44), written with the change.

## Attendees
- Kevin Wang (developer)

## Purpose
Publish the gym's privacy policy and its terms and conditions, linked from every page.

## Discussion
- The source is one Word file from the gym, last edited 2026-12-13: the terms, then the privacy
  policy. Johnson's comment on GS-44 (2026-12-14) says the gym has finished reviewing it, so
  it is final even though its file name says "v1 DRAFT".
- The same comment allows the small changes in D2 and D3, and no change to any number or obligation.
- The built text was compared with the file word by word. Apart from headings, capitals, clause
  numbers and links, the changes in D2 and D3 are the only differences.

## Decisions
- **D1** — The terms go on `/terms/` and the policy on `/privacy/`, without "v1 DRAFT", both linked
  from every footer (decided by: Johnson, GS-44).
- **D2** — Wording changed to match the site (decided by: Johnson, GS-44): the cookies section says only
  the Google Maps map sets cookies; privacy requests go to the gym's email address; the website
  address has no www.
- **D3** — Typos fixed: "has the right change prices", "will not refunded", "become of a potential"
  ("aware of"), "largely though the use of key tag", "disrection", "ion paper", "the Releases"
  ("Releasees", the term that clause defines) and one reversed quotation mark (decided by: Kevin,
  under Johnson's GS-44 comment).
- **D4** — Both pages take the gym's email from `site.json`, so they change with it (GS-54)
  (decided by: Kevin).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Ask the gym to settle Q1, then Q2 to Q5 | Johnson | before the next production deploy |

## Open questions
The wording below is published as the gym wrote it.
- **Q1** — Cancellation notice: the terms say 14 days. The prices the gym confirmed on 2026-12-14, shown
  on Home, say 30 days on every plan, and Debit Success's form gives Flexible 30 days. Which is right?
  (needs: client)
- **Q2** — The terms give different figures for the same thing: letting in a non-member ($250 in the
  summary, up to $300 in the clauses), the time to object to a price rise (5 days, 5 business days) and
  the time to catch up on payments (7 days, 7 working days). Which are right? (needs: client)
- **Q3** — Ending a membership inside the minimum term needs notice "at least two (4) days" before the
  next debit. Two or four? (needs: client)
- **Q4** — A prepaid membership is refunded for "long-standing injury" in the summary, but the refund
  clause lists only permanent sickness or incapacity, and death. Is injury covered? (needs: client)
- **Q5** — In "Release and indemnity", is "any act of omission" meant to be "any act or omission"? Left
  alone because it could change the meaning. (needs: client)

## Client-supplied facts
- The full text is in `frontend/content/terms.html` and `frontend/content/privacy.html`.

## Promoted to
- D1–D4 → `frontend/content/terms.html`, `frontend/content/privacy.html`,
  `frontend/components/SiteFooter.tsx`, `docs/maintenance/content-changes.md`
- D1 → `docs/design/five-page-journey.md` §2, project brief Q11
- Q1 → project brief Q22

## Raw source
Not in the repo: Johnson and Kevin hold the Word file.
