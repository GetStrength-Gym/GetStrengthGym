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
  header takes the lifter gripping the bar. The eight crops no longer used are deleted.
  (decided by: Kevin)
- **D3** — What we offer's "Personal training & coaching" card shows coach Raynan Mishra, from a
  different portrait than his profile. (proposed by Claude; Kevin to confirm in review)
- **D4** — What we offer's "Competition prep" photo is cropped lower from the same shot, as the
  card cut the lifter off at the chest. (decided by: Kevin)
- **D5** — Changes D4 the same day: the tall shot still lost part of the lift in a wide card, so
  "Competition prep" now shows the lifter setting up a deadlift, whole, with the bar and plates.
  That shot leaves the Events header, which takes the motion-blurred lift from the testimonials;
  the lifter looking down goes to that testimonial card. (decided by: Kevin)

## Actions
- None.

## Open questions
- None.

## Client-supplied facts
- None.

## Promoted to
- D1 → `frontend/app/globals.css` (`.benefit-photo`)
- D4 → replaced by D5
- D5 → `frontend/content/photos.json`, `frontend/public/images/gym/`
- D2, D3 → `frontend/content/photos.json`, `frontend/public/images/gym/`, a check in
  `frontend/lib/content.test.mjs`, and `docs/maintenance/content-changes.md`
