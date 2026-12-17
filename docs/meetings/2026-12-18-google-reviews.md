---
date: 2026-12-18
type: design-review
attendees: [Kevin]
---

# Google reviews as testimonials — 2026-12-18

Asked for by Kevin. Not a client meeting; nothing here changes scope, price or gym facts.

## Purpose
Fill the "What our lifters say" slides on Home with real reviews instead of placeholders.

## Discussion
- The gym's Google Maps listing shows 4.9 stars from 42 reviews, read on 2026-12-18.
- The client said on 2026-11-16 that they would send member quotes
  (`2026-11-16-client-meeting.md` D3). None have arrived.
- Four of the five reviews below were written before the gym moved in May 2026.
- The slides' photos show members who did not write these reviews.

## Decisions
- **D1** — The five slides show Google reviews by Sungkyun Lee, Becca Strachan, Jose Hernandez,
  Anouk Wandeler and Tim Monigatti, each labelled "Google review". (decided by: Kevin; reviews
  chosen by Claude)
- **D2** — The slides stay preview-only, as before, until each reviewer agrees
  (`2026-11-11-gs23-content-decisions.md` D8 still stands; not a new decision).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Paste the quotes into `frontend/content/site.json` | Kevin | done 2026-12-18 |
| A2 | Ask the gym Q1 and Q2 | Kevin | before launch |

## Open questions
- **Q1** — Is the gym happy to use Google reviews instead of sending quotes, and will each reviewer
  agree to their name and words being shown? (needs: the gym)
- **Q2** — Has any of the five worked at the gym, or is any of them related to someone who has? (needs: the gym)
- **Q3** — Should the slides use photos without faces, so nobody takes the person pictured for the
  reviewer? (needs: Kevin)

## Client-supplied facts
- None.

## Promoted to
- D1, D2 → `frontend/content/site.json` (`home.testimonials`), `frontend/app/page.tsx`,
  `docs/maintenance/content-changes.md`, `docs/design/five-page-journey.md`
- Q1, Q2 → project brief, Q23
