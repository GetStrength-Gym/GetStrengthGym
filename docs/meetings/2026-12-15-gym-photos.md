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

### Repeated photos
- Seven shots appeared two or three times, as different crops or near-identical frames: the
  deadlift lockout, the lifter gripping the bar, the member deadlifting, the gym floor in use, the
  two members chatting, the group between sets, and the lifter looking down. All five testimonial
  photos repeated a shot used elsewhere, and so did the Contact and Events headers.
- The "Inside the gym" close-up of loaded plates showed the same stand as About's header photo.
- The client's shared album "Get Strength Gym" (47 photos and the drone video; link held by Kevin,
  not in the public repo) has unused shots for these slots.

## Decisions
- **D1** — From 600px these cards show their photo at 4:3, framed above centre, so faces stay in
  view. Phones keep the small photo beside the text. (decided by: Kevin)
- **D2** — Each shot fills one slot. Ten unused album photos replace the repeats: two in the About
  gallery, two on What we offer, all five testimonial cards and the Contact header. The Events
  header takes the lifter gripping the bar. The eight crops no longer used are deleted. (D4–D6
  changed this later the same day; final counts are under Promoted to.)
  (decided by: Kevin)
- **D3** — What we offer's "Personal training & coaching" card shows coach Raynan Mishra, from a
  different portrait than his profile, one of the six in the client's album
  (`2026-11-23-head-coach-profile.md`). Kevin confirmed on 2026-12-16 that the gym is happy to use
  it. (decided by: Kevin)
- **D4** — What we offer's "Competition prep" photo is cropped lower from the same shot, as the
  card cut the lifter off at the chest. (decided by: Kevin)
- **D5** — Changes D4 the same day: the tall shot still lost part of the lift in a wide card, so
  "Competition prep" now shows the lifter setting up a deadlift, whole, with the bar and plates.
  That shot leaves the Events header, which takes the motion-blurred lift from the testimonials;
  the lifter looking down goes to that testimonial card. (decided by: Kevin)
- **D6** — Changes the Events and Contact headers of D2 and D5 the same day: both photos were
  blurred and sat under a layer 55 to 94% dark, so they looked muddy. Events now shows the gym
  floor in use, seen from above (the car in the original is cropped out); Contact shows the
  machine area. The dark layer is lighter: 90% behind the text clearing to 20% on the right from
  960px, 76% below that. The intro text is a lighter grey to keep 4.5:1. The motion-blurred lift
  moves to a testimonial card. (decided by: Kevin; photos chosen by Claude)

## Actions
- None.

## Open questions
- None.

## Client-supplied facts
- None.

## Promoted to
- Final counts after D1–D6: 12 photo files added (ten unused album shots, plus new crops of two
  shots already on the site: the lifter setting up a deadlift and the lifter looking down) and
  10 deleted.
- D1 → `frontend/app/globals.css` (`.benefit-photo`)
- D4 → replaced by D5
- D5, D6 → `frontend/content/photos.json`, `frontend/public/images/gym/`
- D6 → also `frontend/app/globals.css` (`.page-hero`)
- D2, D3 → `frontend/content/photos.json`, `frontend/public/images/gym/`, a check in
  `frontend/lib/content.test.mjs`, and `docs/maintenance/content-changes.md`
