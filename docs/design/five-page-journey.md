# Page journey — four-page design

- **Ticket:** GS-14; implementation continues in GS-15 and GS-19.
- **Updated:** 2026-10-28 (Pacific/Auckland).
- **Design source:** the user's **GetStrength MVP** Figma file, current desktop (1440px)
  and mobile (390px) screens, reusable components and GS/Review notes. The earlier Low-Fi
  Wireframes file is superseded.
- **Scope:** `../requirements.md`; build decisions: ADR-003/004/005/006/007.
- **Decision record:** `../meetings/2026-10-28-design-reconciliation.md`.
- **Blog removed 2026-11-01:** per `../meetings/2026-10-18-website-launch-feature-review.md`
  (D1), which supersedes the 2026-10-28 D5. The Events page replaces it (§5).

The existing filename is retained for implementation references. This is a four-page
journey: Home serves as The Gym. Unconfirmed current-gym facts stay `TODO(confirm)`;
legacy getstrength.com content is historical evidence only.

## 1. Purpose and scope

Help prospective members understand the Penrose gym, compare memberships and join through
Debit Success. There is no blog.

Joe is the new owner, confirmed by Johnson's 2026-10-26 approval on PR #7. The site is
gym-only: no merch store, Front Squat Harness, Record Board or Amazon links. Exact sign-off
authority and account access still need recording; ownership alone does not establish them.

## 2. Pages, order and URLs

| Order | Page | URL | Proposed title | H1 |
|---|---|---|---|---|
| 1 | Home / The Gym | `/` | GetStrength Gym — Strength Gym in Penrose, Auckland | Build strength. Find your community. |
| 2 | About Us | `/about/` | About GetStrength Gym — Our Story and Coaching | About Us |
| 3 | Events | `/events/` | Events & Competitions — GetStrength Gym, Penrose | Events & competitions |
| 4 | Contact | `/contact/` | Contact GetStrength Gym — Penrose, Auckland | Contact |
| — | Privacy | `/privacy/` | Privacy Policy — GetStrength Gym | Privacy policy |
| — | Terms | `/terms/` | Terms and Conditions — GetStrength Gym | Terms and conditions |

No separate `/gym/` page or additional Gym frame is required. Location and membership
options live on Home; link to `/#memberships` for the comparison. Explore the gym stays on
Home and moves to its gym-information section. Do not leave links to the unbuilt Gym route.
The privacy and terms routes are outside primary navigation, linked from every footer (GS-44). Use one H1 and a unique title per
page, and retain trailing slashes (ADR-005/007).

## 3. Global shell, layout and accessibility

- Header: supplied logo, Home · About Us · Events · Contact, Join GS Gym (see §13 for the
  2026-11-16 header and layout refinements). Charcoal ground
  and red rule. Footer repeats that nav, the SEE YOU AT THE GYM statement, practical visit
  information and privacy link.
- Join GS Gym keeps its label and opens the recorded Debit Success form in the same tab.
  Header and section CTAs use that destination. Since 2026-11-23 the footer has no Join button: the
  Join band directly above it and the pinned header already carry one
  (`docs/meetings/2026-11-23-visual-polish.md` D7). There are no per-plan buttons.
- Instagram: `https://www.instagram.com/getstrengthgym/`, recorded in Figma's current-gym
  source update. It is the only outbound social link (GS-39), and every footer has a "Message us on
  Instagram" button. Remove Facebook. Publish YouTube embeds only after the exact
  current-gym destination and ownership are confirmed; an old-owner channel is not proof.
- Address: **20/10 Olive Road, Penrose, Auckland 1061**. Figma's 2026-10-12 notes record
  confirmation by Kevin and the current gym's Instagram. Use it in site data, directions,
  Contact, footer and metadata; do not reuse the Onehunga or factory address.
- Member access and staffed/viewing hours remain separate fields. Member access is 24/7
  (confirmed 2026-11-11) and the phone is 09 622 2885; viewing is by appointment (2026-11-16). The
  enquiry email is info@getstrengthgym.co.nz (2026-12-17; it was info@getstrengthgym.com on
  2026-11-16); the gym supplied the privacy wording on 2026-12-13 (GS-44).
- Match the 1280px desktop content width and 24px mobile gutters. Check 320, 375, 390 and
  430px plus desktop. Three mobile nav links sit below logo/Join and wrap if needed; no
  menu system is required by this design. Keep H1 and hero Join visible at the target
  phone viewport, preserving the photo focal point and readable overlay.
- Required: ordered headings, visible field labels, meaningful alt text, keyboard access,
  visible focus, skip-to-content, reduced-motion support and no horizontal overflow.
  Aim for 44px nav/button targets. Check contrast; warm grey on charcoal fails.

## 4. Home — `/`

Use Home (`1:29`) and Home — Mobile (`45:307`) as visual targets, in this order:

1. Full-width photography hero, H1, supporting copy, Join GS Gym and Explore the gym.
2. Why GS Gym? — three benefit cards and Explore About Us.
3. Coach slot with approved portrait, name, biography and credentials.
4. Gym imagery and Train together. Grow stronger., linking to the gym's story.
5. Member testimonials as written quotes (2026-11-16), with labelled preview placeholders until the client sends them.
6. Find GS Gym — address, separate access/viewing-hours lines, directions, enquiry action
   and static map placeholder.
7. Membership options and casual day pass (§6).
8. Existing bottom membership CTA immediately below the options, then the shared footer.

Reuse Figma layout and supplied logo. Keep marked preview placeholders until approved
photography arrives; do not use stock gym photos or old-owner portraits. Current coach,
story, services and credentials require approval. Hide unavailable coach/testimonial
content in production; never invent content for layout completeness.

**Confirmed difference from Figma:** video replaces text testimonial cards, per the
2026-10-11 client decision and the user's 2026-10-28 answer. Keep the section's rhythm.
Use approved YouTube footage with a click-to-load preview, rather than self-hosting video
on S3. Do not invent quotes or assume footage is cleared for publication.

## 5. Blog — removed

Removed 2026-11-01 per the 2026-10-18 meeting (D1): no `/blog/` or article routes, no nav
link and no latest-articles section on Home. Figma's Blog and article frames are not built.
Decided 2026-11-11 (Q14): the replacement is an events calendar page working like
<https://www.sporty.co.nz/aucklandpowerlifting/events-calendar> — competitions with status and entry dates, upcoming events with dates
and location. Gym photos run through Home and About separately (GS-23).

### Events — `/events/` (built 2026-11-14)

- Hero: photo with charcoal scrim, H1 "Events & competitions", and a Next competition card
  with a countdown. Red eyebrow text is not used on charcoal (2.58:1); a red bar marks it instead.
- Desktop: event list (filter All / Competitions / At the gym, grouped by month, past events
  collapsed) beside a Monday-first month calendar. Picking an event in either highlights it
  in both and shows its details under the calendar.
- Phone: filter, then a compact month with a marker per event, then the list; the chosen
  event's details open under its list item.
- Status is worked out from the dates: Entries open, Entries open <date>, Entries closed,
  On now, Completed; gym events count down. Every status is written as text.
- Competitions are solid red, gym events outlined charcoal (different fill, shape and
  lightness, not hue alone). Red buttons stay for actions: Enter appears only while entries are open.
- Each event has Add to calendar (a link to `/events/<id>.ics`, written at build time) and, when it has an
  address, Get directions.

## 6. Memberships on Home — `/#memberships`

Four display-only cards follow Figma order: Standard (12 month minimum term), Standard (flexible
term), Coaching, Sub-juniors and undergraduate students (12 month minimum term). The names match the
sign-up form (`docs/meetings/2026-12-16-plan-names-match-form.md`).
Stack on phones; use four columns at the reference desktop width.
Place the separate casual-day-pass block below. Do not add per-plan buttons, a How joining
works guide or a separate Gym page. Since 2026-11-25 (`docs/meetings/2026-11-25-join-under-pricing.md`
D1) the section ends with one "Ready to join?" panel: a line on signing up online through Debit
Success, Join GS Gym, and "Questions first? Contact us". The existing bottom CTA
says Join GS Gym and goes to Debit Success; the header Join action remains (the footer's was
removed 2026-11-23, D7).

The gym confirmed the prices, joining fee, minimum terms and cancellation period on 2026-12-14
(`docs/meetings/2026-12-14-price-and-running-cost-confirmation.md`). On 2026-12-26 the notice was
corrected from 30 to 14 days on every plan, with an early cancellation fee in the first 12 months on
the 12-month plans (`docs/meetings/2026-12-26-gym-confirmations-and-cancellation-notice.md` D2, D3).
They live only in
`frontend/content/prices.json`, and preview and production both show them (ADR-013). A price change
still needs the gym's confirmation; do not set `confirmedWithClient` from a Figma observation.

The day pass is absent from the observed form. Its price is $30 a visit (agreed with the
client, reported 2026-11-10), and a weekly pass is $45. Both are bought by walking in, or contacting the gym online first (2026-11-16 client meeting, D6, D7), so a one-off visitor is never sent to the direct-debit form.

Extend **`frontend/content/prices.json`**, not `data/membership.json`, with confirmed
billing, minimum term, one-off payment, inclusions and day-pass details. Reuse existing
plan identifiers/content reader and ADR-006 preview-data rules. Prices remain accessible
text, not an image. Current-gym ownership of the join form still needs confirmation.

## 7. About Us — `/about/`

Follow About Us (`1:58`) and mobile (`45:508`): hero, current gym story, coach profile,
confirmed services, Inside the gym gallery and Join CTA. The gallery remains here, as
Figma shows, rather than moving to another Gym page.

Since 2026-11-23 the Contact hero is a dark photo header like Events: kicker "Penrose, Auckland",
the H1 and one line of copy. About's H1 and kicker "Since 2001 · Penrose" sit at the top of the
story photo band instead, above "Our story", so the page opens with one dark band
(`docs/meetings/2026-11-23-visual-polish.md` D5, D8).

The coach section shows head coach Raynan Mishra and coach Joe Mundey, each with portrait, name
and biography (no separate role line, 2026-11-23) from `site.json` `coaches` (2026-11-23). Joe's row sits under Raynan's with the photo
on the right and the biography on the left. Optional team content stays hidden until supplied. Do not reuse John
Strachan's portrait/credentials or manufacturing history as current-gym facts. The three "What
we offer" cards (gym membership, personal training and coaching, competition prep) show on the
live site since 2026-11-23 without the preview-only label (`docs/meetings/2026-11-23-visual-polish.md`
D13); the gym has confirmed them (brief Q20).

## 8. Contact — `/contact/`

No form: enquiries go through Instagram (GS-39, `docs/meetings/2026-12-18-instagram-contact.md`).
Figma's form (`1:145`, mobile `45:786`) is not built.

The details card opens with "Message us on Instagram" (red) and "Call the gym", then phone, email,
address and hours. The map sits beside it, with "Get directions" underneath. On phones the card
comes first, so both contact buttons are on the first screen. Join CTA below.

## 9. Assets and implementation conventions

- Reuse components, tokens and the build-time loader. Colour tokens already belong in
  `frontend/app/globals.css`; do not create a parallel token file.
- Adapt Figma into responsive project-native code, preserving supplied asset proportions.
  Store required design assets locally; do not ship temporary Figma URLs.
- Use approved, compressed photographs with alt text and explicit geometry; lazy-load
  below-the-fold images. Keep marked preview placeholders until assets arrive.
- Use a static map image linking to directions; no interactive map dependency.
- Preserve static export, trailing slashes, image validation, CloudFront routing and the
  `SITE_ENV=production` launch guard.

## 10. Remaining confirmations

Coach/story/services; photography and permission; logo rights/original asset; membership
inclusions; join-form ownership; access/viewing hours; inbox/phone; privacy and form delivery; testimonial
footage/permission; approved YouTube destination; client sign-off authority. These do not
reopen resolved page or button decisions.

## 11. Intentional differences from the visual reference

| Area | Migration decision |
|---|---|
| Testimonials | Video; preview placeholders until approved footage arrives |
| Social links | Remove Facebook; Instagram only (GS-39, 2026-12-18) |
| Contact form | Removed; enquiries go through Instagram (GS-39, 2026-12-18) |
| Blog | Removed (2026-10-18 meeting); Figma's Blog and article frames are not built |

Penrose location, the Home, About Us and Contact pages and the Home membership cards follow Figma.
Events isn't in Figma; it takes the place of the Blog page there.

## 12. Promotion and acceptance

The 2026-10-28 decisions are promoted into requirements and its matching Google Docs
scope section, project brief, stakeholder record, inventory and handover. Older minutes,
old-site audit, ADR history and the original dated quote remain historical. No new ADR
is required; the stack has not changed.

Implementation acceptance: check the shell and priority pages at phone/desktop widths;
remove dead Gym links; verify Penrose directions and all Join destinations; exercise
membership display/build-mode behavior; test contact delivery when chosen; run lint,
TypeScript, static build and CloudFront tests. Check no link points at `/blog/`.

## 13. MLP refinements — 2026-11-16

Decided in `docs/meetings/2026-11-16-mlp-ux-review.md`. Where this section differs from §3–§8,
this section is current. Brand colours, Inter and the page list are unchanged.

- **Header:** sticky on every page. Phones get one 64px bar (logo, Join GS Gym, a Menu button
  that drops the links below it; Escape closes it). Desktop keeps the links in the bar. The nav
  items are unchanged; the hero's "See memberships" button is the route to the prices.
- **Section headings:** the large red eyebrow becomes a 13px uppercase kicker with a short red
  bar, the pattern the Events hero already uses. Headings are 32px on phones and 40px on desktop.
- **Home order:** hero → Why GS Gym → **Memberships** → coach → Train together →
  testimonials (preview) → Find GS Gym → Join band. The hero's second button is "See
  memberships" and is an outline on the dark hero at every width. The desktop hero is between
  600 and 800px tall.
- **Hero video:** phones, reduced motion and data saver show the poster and download nothing
  until the visitor presses "Play gym video". Desktop plays it as before. Since 2026-11-25
  (`docs/meetings/2026-11-25-hero-and-testimonials.md` D1) the dark overlay covers only the text
  side (the lower part on phones, the left on wide screens), so the gym shows through.
- **Benefit and offer cards (Home, About):** a small photo beside the title and description on
  phones; photo on top from 600px. The description is always visible; nothing waits for hover.
- **Memberships:** tighter cards on a white ground. Still no per-plan Join buttons; one "Ready to
  join?" panel closes the section (§6). On phones each plan's name sits above its
  price (`2026-12-16-plan-names-match-form.md` D3) and the passes sit side by side; whole-dollar
  prices drop the cents (`2026-11-25-site-review.md` D1).
- **Testimonials (preview):** since 2026-11-25 (`docs/meetings/2026-11-25-hero-and-testimonials.md`
  D5, D7–D9) a cycle: the current card sits in the middle with its neighbours smaller and darkened on
  either side, showing only their photo. Each card leads with the quote under a red quote mark, the
  member's name a small label below. A row of dots under the cycle shows where it is; the current
  dot's red bar fills over 6 seconds and then the cycle moves on and loops. Clicking a side card, a
  dot, the always-visible previous/next arrows, the arrow keys or a swipe move it too. It waits while
  the mouse or focus is on it, a swipe stops it for good, a pause button sits in the section's
  top-right corner, and nothing fills or moves by itself under reduced motion. Since 2026-12-18 the
  cards carry Google reviews (`docs/meetings/2026-12-18-google-reviews.md`), still preview-only.
- **Map:** the Google embed loads by itself when scrolled near, as before. Until it paints, the
  slot shows the address instead of an empty box.
- **Contact:** phone, address, hours, Call the gym and Get directions come before the form on
  phones. Desktop keeps the form on the left.
- **Events:** phones list events first; the month sits behind "Show month calendar". Picking a
  day lists that day's events with full titles under the grid. Each event has its own address
  (`/events/#<id>`) and a "Copy event link" button, so a shared link opens straight to it.
- **Motion:** four additions, all switched off under reduced motion. (1) Each section's content
  rises in as it scrolls into view (browsers without scroll-driven animations just show it).
  (2) A looping "Partners" band under Home's hero (Auckland Powerlifting Association, SBD New Zealand,
  New Zealand Powerlifting Federation, from `partners` in `site.json`), each a logo and a name on a
  white ground; it pauses under the pointer and has a pause button. Preview-only at first; since
  2026-11-23 it also shows on the live site (`docs/meetings/2026-11-23-visual-polish.md` D12). (3) Card and gallery photos zoom slightly on hover.
  (4) The hero heading, text and buttons rise in once on load, on Home and Events.
- **Images:** the logo file is 480px wide. The full-width band photos stay at their original
  size and quality.
