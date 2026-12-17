---
date: 2026-12-18
type: design-review
attendees: [Kevin]
---

# Google reviews as testimonials — 2026-12-18 (GS-47)

Asked for by Kevin. Not a client meeting; nothing here changes scope, price or gym facts.

## Purpose
Fill the "What our lifters say" slides on Home with real reviews instead of placeholders.

## Discussion
- The gym's Google Maps listing shows 4.9 stars from 42 reviews, read on 2026-12-18.
- The client said on 2026-11-16 that they would send member quotes
  (`2026-11-16-client-meeting.md` D3). None have arrived. The gym later suggested using its Google
  reviews, and Johnson agreed on 2026-12-13 (GS-47).
- GS-47 also asks for a link to all the gym's Google reviews, and for Johnson to agree how reviews
  get onto the site: copied into the content files, or pulled in by a Google service.
- Four of the five reviews below were written before the gym moved in May 2026.
- Two of the slides' photos showed members who could be recognised and did not write these reviews.

## Decisions
- **D1** — The five slides show Google reviews by Sungkyun Lee, Becca Strachan, Jose Hernandez,
  Anouk Wandeler and Tim Monigatti, each labelled "Google review". (decided by: Kevin; reviews
  chosen by Claude)
- **D2** — The slides stay preview-only, as before, until each reviewer agrees
  (`2026-11-11-gs23-content-decisions.md` D8 still stands; not a new decision).
- **D3** — A "Read all our Google reviews" link sits under the slides, as GS-47 asks. (decided by: Kevin)
- **D4** — No slide shows a member who can be recognised. The bench racks replace the member leaning on
  a rack, and the racks by the roller door swap places with the lifter looking down, who moves to
  About's gallery. (decided by: Kevin; photos chosen by Claude)
- **D5** — Sungkyun Lee's quote is one sentence of the review, so the slides stay short on a phone.
  (decided by: Kevin)

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Paste the quotes into `frontend/content/site.json` | Kevin | done 2026-12-18 |
| A2 | Ask the gym Q1 and Q2 | Kevin | before the slides go live |
| A3 | Ask Johnson Q3 | Kevin | before PR #75 merges |

## Open questions
- **Q1** — Will each reviewer agree to their name and words being shown? (needs: the gym)
- **Q2** — Has any of the five worked at the gym, or is any of them related to someone who has? (needs: the gym)
- **Q3** — Are chosen reviews copied into `site.json` by hand, and may the reviewers' names be in this
  public repository before they agree? (needs: Johnson)

## Client-supplied facts
- None.

## Promoted to
- D1–D3 → `frontend/content/site.json` (`home.testimonials`, `home.reviewsUrl`), `frontend/app/page.tsx`,
  `docs/maintenance/content-changes.md`, `docs/design/five-page-journey.md`
- D4 → `frontend/content/photos.json`, `frontend/public/images/gym/`, `docs/maintenance/content-changes.md`
- Q1, Q2 → project brief, Q23
