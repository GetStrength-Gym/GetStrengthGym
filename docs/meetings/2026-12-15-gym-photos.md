---
date: 2026-12-15
type: design-review
attendees: [Kevin]
---

# Gym photos — 2026-12-15

A review of the photos on the site, asked for by Kevin. Not a client meeting; nothing here changes
scope, price or gym facts.

## Purpose
Replace photos that repeat across the site with others from the client's album, and make sure each
one is framed properly.

## Discussion

### How photos are framed
- The "Why GS Gym?" (Home) and "What we offer" (About) cards use portrait photos. From 600px they
  were shown in a 220px-tall strip taken from the middle, which cut off the lifter's head on
  "Experienced coaching".

## Decisions
- **D1** — From 600px these cards show their photo at 4:3, framed above centre, so faces stay in
  view. Phones keep the small photo beside the text. (decided by: Kevin)

## Actions
- None.

## Open questions
- None.

## Client-supplied facts
- None.

## Promoted to
- D1 → `frontend/app/globals.css` (`.benefit-photo`)
