---
date: 2026-12-18
type: internal
attendees: [Kevin Wang]
duration:
---

# Contact through Instagram, without the form — 2026-12-18

Not a meeting: a record of the Contact layout Kevin agreed for GS-39, written with the change.

## Attendees
- Kevin Wang (developer)

## Purpose
Remove the contact form and make Instagram the way to send the gym an enquiry (GS-39).

## Discussion
- GS-39 says the form was dropped (Johnson, 2026-11-19 on GS-26) and that the layout without it is
  agreed with Kevin before it is built.
- Johnson's comment on GS-39 (2026-12-14) drops the merch, Amazon harness and YouTube links:
  Instagram is the only outbound link.
- GS-39 says "no mailto". GS-54 asks for the gym's email as a working mailto link on Contact and in
  the footer, so the existing email links stay.

## Decisions
- **D1** — The form, its preview-only wording and its styles are removed (decided by: Johnson, GS-39).
- **D2** — Contact keeps its design. "Message us on Instagram" (red) and "Call the gym" sit at the top
  of the details card, so both are on a phone's first screen; "Get directions" moves under the map
  (decided by: Kevin).
- **D3** — Every page's footer has a "Message us on Instagram" button in place of the Instagram icon
  (decided by: Kevin).
- **D4** — The unused YouTube entry is removed from `site.json` (decided by: Johnson, GS-39).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Take the contact form out of `docs/requirements.md` and the client's Google Doc (the Contact row, the $70 line, the "Contact form: Free" line and the privacy policy note), and tell the client | Johnson | before the next production deploy |

## Open questions
- **Q1** — Does the client agree to Instagram in place of the form their document promises? (needs: Johnson, client)

## Client-supplied facts
- None new.

## Promoted to
- D1–D3 → `frontend/app/contact/page.tsx`, `frontend/components/InstagramButton.tsx`,
  `frontend/components/SiteFooter.tsx`, `docs/design/five-page-journey.md` §8
- D4 → `frontend/content/site.json`, `docs/maintenance/content-changes.md`
- D1, Q1 → project brief Q7

## Raw source
None in the repo. The request and Johnson's decisions are on GS-39 in Jira.
