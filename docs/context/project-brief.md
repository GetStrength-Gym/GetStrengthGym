# Project brief — GetStrength Gym website

**Status (December 2026): live** at <https://getstrengthgym.co.nz>. DNS was switched on 2026-12-15 and
the first production deploy ran on 2026-12-16. The design scope was updated on 2026-10-28
and follows the GetStrength MVP Figma file: see `../meetings/2026-10-28-design-reconciliation.md`.
Historical infrastructure/audit notes below are not a fresh live check.

## One-liner
Replace the lost GetStrength website with a small, fast, maintainable site that puts the
Penrose gym first and sends members to the current gym's external membership signup.

## Why now
The old site (WordPress, ~2,725 URLs) can no longer be edited — nobody holds wp-admin or
hosting credentials. It also presents GetStrength as a blog and merch store, with the gym
fourth in the navigation, and its homepage has no title tag and no H1.

## Success looks like
- A visitor looking for a gym in Penrose can compare memberships on Home and reach signup.
- Gym staff get a wording, photo or price change live by sending us one email (ADR-003).
- Nobody can lose this site again: every account in GetStrength's name, documented.
- TODO(confirm) — a number the client cares about (enquiries? trial sign-ups?). Never established.

## Scope (in)
The menu has four pages, in this order: Home, About Us, Events, Contact. The footer links to
`/privacy/` and `/terms/`. Home serves as The Gym and contains location and four membership
cards plus the day-pass block; cards have no per-plan buttons, and every Join button goes to
Debit Success. Testimonials are quotes from the gym's Google reviews, on the preview only until
the reviewers agree (Q23). There is
no blog (removed per the 2026-10-18 meeting); its replacement is the events calendar page at
`/events/` (Q14), filled by hand from the APA calendar (Q17).

The current address is **20/10 Olive Road, Penrose, Auckland 1061**, confirmed in Figma's
2026-10-12 notes. Instagram is `https://www.instagram.com/getstrengthgym/`. Remove Facebook;
YouTube needs a confirmed current-gym destination. The site is gym-only, without merch,
harness, Record Board or Amazon links. Domain set-up on getstrengthgym.co.nz (ADR-009) is
done; the change-request guide and developer handover remain in scope.

## Scope (out)
Shop, cart, checkout, member login, payments, class booking, timetable, phone app,
replacing the merch store, migrating the old blog articles or forum.

## Audiences
1. Prospective members comparing the Penrose gym
2. Existing members looking up practical details (location, hours, contact)

## Legacy site — historical audit

The old-owner site is not current-gym evidence. Do not reuse its address, history, coach,
contacts or account ownership without current-owner confirmation.
- URL: https://getstrength.com/ — still publicly live and readable, but **not editable**
- Platform: WordPress 7.0.1 + Elementor 4.0.9 + WooCommerce + bbPress, theme `blogus`
- Host: WPX Cloud (Sydney). Nameservers `ns38/ns39.wpxhosting.com`
- Scale: ~2,725 indexed URLs (66 pages, 323 posts, 1,758 forum replies)
- Access: **registrar/domain login only.** Treated as unrecoverable — we are not attempting recovery.
- Full detail: `current-site-audit.md`

## Constraints
- **Budget: $1,500 fixed, no GST**, one payment on completion. Nothing up front.
- **Timeline: ~5 weeks.** Team capacity 21.5 h/week (~107 h total).
- **Maintained afterwards by our team, on request** (ADR-003). Gym staff do not edit the
  site. Any web developer must still be able to pick it up later — Next.js (ADR-005) and a
  written handover are how that promise is kept.
- **Hosting is AWS (S3 + CloudFront) in the client's own account, with their billing**
  (ADR-004, 2026-10-05). The original "hosting must be free" constraint is superseded;
  the client-facing running-cost wording was corrected to match. Keep the bill small and
  visible — low running cost is still part of the pitch, zero is no longer promised.
- **The site must store no member, customer or payment data.**

## Third-party systems
| System | Used for | Owner | Keep? |
|---|---|---|---|
| [Membership sign-up](https://oc.debitsuccess.com/DirectEntry/DirectDebitRequest/Form?brandtemplateid=9adb8b79-828d-4c8b-af23-7b7d6b5cabde) — Debitsuccess direct-debit form, recorded 2026-10-05 | Joining the gym | GetStrength | Link out |
| Teespring / Amazon | Old-owner product sales | Old business | Excluded from gym-only site |
| YouTube | Videos/testimonials | Current-gym ownership unconfirmed | Use only a confirmed destination; embed, do not self-host |
| Instagram — `https://www.instagram.com/getstrengthgym/` | Current gym profile, recorded in Figma | Current gym | Link out; no Facebook |
| WPX hosting | Old site + **the DNS zone for getstrengthgym.com, holding the email records** (~$40/month) | GetStrength | **Kept by the client** (ADR-009); login holder TODO(confirm) |
| Google Workspace | Gym email: **`info@getstrengthgym.co.nz`**, the official address (confirmed 2026-12-17), mail records in the Cloudflare zone. Older mail on **getstrengthgym.com**, MX records in WPX DNS (corrected 2026-12-15: not getstrength.com, which the gym has no access to) | GetStrength | **Must not break**; old mail's future is Q26 |
| WooCommerce store on old site | Unknown if still taking orders | — | Unresolved (D1) |

## Open questions
- **Q1** Joe is the new owner (Johnson's 2026-10-26 PR #7 approval). Confirm his full name,
  exact sign-off authority and contact channel; do not use the old-owner contact by default.
- **Q2** Is the old WooCommerce store still taking real orders?
- **Q3 — resolved 2026-10-18:** no blog on the new site, so no old articles are migrated.
- **Q4** Old forum (1,758 replies) — keep, archive, or retire?
- **Q5** Does the client agree to the $110 line becoming a change-request guide plus developer
  handover? Not recorded. The other half, a small AWS bill on their own account, was reported agreed
  2026-12-14; whether a monthly figure was agreed is TODO(confirm)
  (`docs/meetings/2026-12-15-production-deploy-decisions.md` Q1).
- **Q6** "Just ask" content updates — what is an included change, how fast, and what gets quoted?
- **Q7** Contact-form mechanism. **Decided by Johnson (GS-26, GS-39):** no form; enquiries go through
  Instagram. Built 2026-12-18 (`docs/meetings/2026-12-18-instagram-contact.md`). The client doc still
  promises a free form, so it needs updating and the client's agreement (same minutes, A1, Q1).
- **Q8** Week-1 preview on AWS — mechanism, and is 2026-10-11 still realistic?
- **Q9** Members' login URL — GS-9 is marked Done but nothing was recorded.
- **Q10** Domain: keep getstrength.com (recommended; it's in the signed document, it carries the gym's
  email, and it costs ~US$0.50/month in Route 53) or move to a new domain such as getstrengthstream.com
  (a scope change)? Raised 2026-10-11. **Decided by Johnson, GS-27, 2026-11-19; client sign-off
  minutes TODO(confirm):** launch on getstrengthgym.co.nz, DNS at Cloudflare (ADR-009);
  getstrength.com is not moved.
- **Q11** Privacy policy — the client was asked to supply one. Writing it is outside scope.
  It must mention the Google Maps embed on Home and Contact (third-party; may set cookies).
  The client said on 2026-11-16 they will send it (`docs/meetings/2026-11-16-client-meeting.md` D1).
  **Resolved 2026-12-18:** the gym's policy and terms are at `/privacy/` and `/terms/` (GS-44).
- **Q12 — resolved 2026-11-23:** owner identity is settled as Joe. The head coach is Raynan
  Mishra; his portrait (from the client's album) and biography (from his Instagram, confirmed by
  Kevin) are on Home and About (`docs/meetings/2026-11-23-head-coach-profile.md`).
  Coach Joe Mundey (portrait from the album, biography from his Instagram) sits under him
  (`docs/meetings/2026-11-23-coach-joe-profile.md`).
- **Q13 — resolved 2026-10-28:** Home serves as The Gym. Follow Figma's four-page nav;
  memberships live on Home, with no per-plan buttons or separate Gym page.
- **Q14** What replaces the blog section: an on-site photo album page, or a link to a shared
  photo drive? Raised 2026-10-18 (A2). It replaces the blog at the same price (client's
  decision, confirmed by Johnson 2026-11-08), so keep it to the blog's size. **Decided
  2026-11-11 (per Kevin):** neither — the replacement is an events calendar page working like
  the Auckland Powerlifting Association's <https://www.sporty.co.nz/aucklandpowerlifting/events-calendar>: competitions with their status and entry
  dates, and upcoming events with dates and location. Built 2026-11-14 at `/events/`; see Q17
  for its content. Separately, photos and
  the drone video from the client's 2026-11-09 album now run through Home and About (GS-23).
- **Q15 — resolved 2026-12-14:** the 2026-10-18 meeting summary's price line was garbled. The gym
  has since confirmed its prices (`docs/meetings/2026-12-14-price-and-running-cost-confirmation.md` D1).
- **Q16 (resolved 2026-12-26):** the gym has confirmed "#1 ranked powerlifting team in Auckland" and
  "since 2001", both on About (reported by Johnson,
  `docs/meetings/2026-12-26-gym-confirmations-and-cancellation-notice.md` D1).
- **Q17 — resolved 2026-11-15:** where the events calendar's events come from
  (`docs/meetings/2026-11-11-gs23-content-decisions.md` Q6). The maintenance team fills
  `frontend/content/events.json` by hand from the APA calendar until an automatic feed exists
  (`docs/meetings/2026-11-15-events-review-follow-up.md` D2). Feeding it from APA automatically
  is a follow-up, waiting on whether APA's calendar has a public iCal link (same minutes, D3, Q1).
- **Q18 (resolved 2026-12-26):** the gym has confirmed the partners in Home's partners band, with
  their names and logos: Auckland Powerlifting Association, SBD New Zealand and New Zealand
  Powerlifting Federation (reported by Johnson, Q16's minutes, D1).
- **Q19 — resolved 2026-11-30:** the preview's sample prices are labelled "Unconfirmed … preview
  only" again, per ADR-006 (`docs/meetings/2026-11-25-join-under-pricing.md` D4). The label was
  removed on 2026-11-25 (same minutes, D3) and restored in Johnson's review.
- **Q20 (resolved 2026-12-26):** the gym has confirmed About's three "What we offer" services: gym
  membership, personal training and coaching, and competition prep (reported by Johnson, Q16's
  minutes, D1).
- **Q21 (resolved 2026-12-26):** the biographies of Raynan Mishra and Joe Mundey are confirmed as
  shown on the site (reported by Johnson, Q16's minutes, D1).
- **Q22** Cancellation notice. **Settled 2026-12-26:** 14 days on every plan, as in the gym's
  terms, plus an early cancellation fee in the first 12 months on the three 12-month plans (Johnson,
  Q16's minutes, D2, D3). Home had said 30 days. **Before the next production deploy**, the gym
  confirms this in writing, because its approval of 2026-12-14 says 30 days, and changes Flexible's
  notice on its sign-up form, which also said 30 when last read on 2026-12-15 (same minutes, A1, A2).
  One point is open: the terms let a member inside the 12 months leave with immediate effect once
  the fee is paid, without the 14 days (needs: client).
- **Q23** Google reviews as testimonials (GS-47) — does each reviewer agree to their name and words
  being shown, and has any of them worked at the gym? The slides stay preview-only until then
  (`docs/meetings/2026-12-18-google-reviews.md` Q1, Q2). Needs: client.
- **Q24** When did the gym's mail move to getstrengthgym.co.nz, and who set it up?
  (`docs/meetings/2026-12-17-email-address-confirmed.md` Q1)
- **Q25** Is getstrengthgym.co.nz the gym's main Google Workspace domain, or an alias of
  getstrengthgym.com? (same minutes, Q2)
- **Q26** Is getstrengthgym.com's mail being retired, and from when can WPX go? Until answered,
  WPX and that domain's DNS stay (same minutes, Q3).

## Changelog
- 2026-12-26: Added the date of the DNS switch, 2026-12-15 (GS-33).
- 2026-12-26: Q16, Q18, Q20 and Q21 resolved: Johnson reported that the gym has confirmed them. Q22
  settled: 14 days' notice on every plan. The gym's written confirmation is still to come.
- 2026-12-26: The brief now says the site is live (first production deploy 2026-12-16) and has four
  menu pages. Q16, Q18, Q20, Q21 and Q22 stay open; what they ask about is on the live site.
- 2026-12-18 — Q23 added: Google reviews fill the preview's testimonial slides until the reviewers agree.
- 2026-12-17 — The official address is `info@getstrengthgym.co.nz`, on Google Workspace, and the site shows it; ADR-012's Email Routing plan is not adopted. Q24 to Q26 added (`docs/meetings/2026-12-17-email-address-confirmed.md`).
- 2026-12-16 — Q19 follow-up: with the prices confirmed (2026-12-14), the preview shows them instead of the labelled sample prices (ADR-013).
- 2026-12-15 — Q5 narrowed (AWS bill reported agreed) and Q15 resolved (prices confirmed); production deploys through its own workflow (ADR-010, `docs/meetings/2026-12-15-production-deploy-decisions.md`).
- 2026-11-30 — Q10 decided: launch on getstrengthgym.co.nz with DNS at Cloudflare (ADR-009);
  getstrength.com and WPX stay as they are. Preview live at preview.getstrengthgym.co.nz.
- 2026-11-30 — Q19 resolved: the sample-price label is back on the preview (ADR-006 stands).
- 2026-11-25 — Q20, Q21 added from the 2026-11-23 minutes: unconfirmed services on About, and the coaches' biographies.
- 2026-11-25 — Q19 added: the preview's sample prices are no longer labelled.
- 2026-11-23 — Q18 reopened: the partners band is back and shows on the live site; confirm names and logo permission before launch.
- 2026-11-23 — Q18 withdrawn: the preview-only partners band was removed.
- 2026-11-23 — Coach Joe Mundey added under the head coach on Home and About.
- 2026-11-23 — Q12 resolved: head coach Raynan Mishra, with portrait and biography, now on Home
  and About in production as well as preview.
- 2026-11-16 — Client meeting: testimonials become written quotes; viewing by appointment; casual
  passes bought by walking in or contacting online; weekly pass $45; privacy policy, coach
  portrait and biography to come from the client. Enquiry email info@getstrengthgym.com.
- 2026-11-16 — Q18 added: the gym to confirm the partners shown in Home's preview-only band.
- 2026-11-15 — PR #32 review: the client asked for the events page in place of the blog, so
  `requirements.md` no longer says "to be agreed"; Q17 resolved (events filled by hand from APA).
- 2026-11-14 — Events calendar page built at `/events/` (Q14) and added to the nav. Status is
  worked out from the dates. Q17 added for where its events come from.
- 2026-11-12 — PR #15 review: testimonials preview is a CSS scroll-snap photo row (video
  testimonials still the deliverable); Q11 extended for the Maps embed; Q16 added.
- 2026-11-11 — Phone set to 09 622 2885 (per Kevin, from the gym's Google Maps listing at
  20/10 Olive Road). It matches the old Facebook page's number; the old owner's email is still not used.
- 2026-11-11 — Member access hours set to 24/7 (per Kevin; Google Maps also lists the gym as
  open 24 hours). Staffed/viewing hours still unknown.
- 2026-11-11 — About's story written (`site.json` `about.story`): "since 2001" per Kevin;
  "#1 ranked powerlifting team in Auckland" and the May 2026 move to Olive Road per the gym's
  own Instagram. The old-owner Facebook page's phone, email and history are not used.
- 2026-11-11 — Q14 decided: the blog's replacement is an events calendar page (not yet
  built). GS-23: interim photos and drone video from the client's 2026-11-09 album are on
  Home and About.
- 2026-11-08 — Q14: the blog's replacement keeps the blog's price (client's decision,
  confirmed by Johnson).
- 2026-11-01 — Blog removed per the 2026-10-18 meeting (D1); three pages. Q3 resolved;
  Q14 (blog replacement) and Q15 (garbled prices) added.
- 2026-10-28 — Figma migration reconciled: Penrose, four-page structure, memberships on
  Home, video placeholders, minimal Blog, no Facebook; Joe/gym-only confirmed by PR #7.
- 2026-08-30 — created; site audited, "static site" assumption disproved
- 2026-09-22 — price agreed at $1,500; scope reduced to five pages plus outbound links
- 2026-09-23 — client accepted; agile cycles, 1-year monitoring, payment on completion
- 2026-09-25 — client supplied membership sign-up URL; brief finalised for handover
- 2026-10-05 — sign-up URL recorded and verified live
- 2026-10-05 — no CMS (ADR-003), AWS S3 + CloudFront (ADR-004), Next.js static export (ADR-005);
  AWS account in GetStrength's name on their billing; $1,500 unchanged
- 2026-10-09 — logo suite received; open questions Q5–Q9 added
- 2026-10-11 — client sprint review: designs approved; video testimonials, Instagram, prices on the
  site; domain strategy and privacy policy open; WPX cancellation risk flagged
- 2026-10-10 — scaffold merged (PR #1); AWS delivery recorded (ADR-007: Route 53, OAC, CloudFront
  Function, ~US$1/month); architecture agreed by the whole team on 2026-10-08 (minutes);
  Dependabot security updates on
