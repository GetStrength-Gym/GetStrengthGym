# Handover — GetStrength Gym website

**Status (December 2026): live** at <https://getstrengthgym.co.nz>. The first production deploy ran
on 2026-12-16 (commit `2a08c83`) and the second on 2026-12-25 (commit `0d5b938`). Desmond's checks
of 2026-12-16 record the bare domain and `www` serving the production site (GS-36, GS-43). DNS was
switched on 2026-12-15, Auckland time (GS-33). Open work is tracked in Jira, project `GS`; the
[roadmap](https://github.com/GetStrength-Gym/GetStrengthGym/wiki/Roadmap) is the plan up to the date
at its top.

**Before the next production deploy**, the gym has to confirm in writing that every plan needs 14
days' notice to cancel, and change the 30 days on its sign-up form for Flexible (GS-60, brief Q22).
Its approval of 2026-12-14 says 30 days, and so does the live site. The gym has confirmed the claims in
brief Q16, Q18, Q20 and Q21 (reported by Johnson on 2026-12-26). Both are recorded in
`docs/meetings/2026-12-26-gym-confirmations-and-cancellation-notice.md`.

The design follows the GetStrength MVP Figma file and `docs/design/five-page-journey.md`. Decisions
and evidence are in `docs/meetings/2026-10-28-design-reconciliation.md`. **The blog was
removed on 2026-11-01** per `docs/meetings/2026-10-18-website-launch-feature-review.md`;
its replacement is the events calendar page at `/events/` (brief Q14, built 2026-11-14), which
the client asked for. The maintenance team fills `frontend/content/events.json` by hand from
the APA calendar (brief Q17); preview builds show sample events. **The client's Google Doc copy
of `docs/requirements.md` needs re-uploading** with the 2026-11-15 events wording and the 2026-11-16 client-meeting changes. Joe/gym-only is confirmed by Johnson's 2026-10-26 approval on PR #7.

Remaining infrastructure and commercial notes below are historical planning, not a fresh
operational-status check.

## Where the project stands

| | |
|---|---|
| Client | GetStrength Gym, 20/10 Olive Road, Penrose, Auckland 1061 |
| Contact | Joe, current owner; full name, contact and sign-off authority TODO(confirm) — see stakeholders record |
| Team | Johnson Zhang (lead, 3.5 h/wk), Desmond Li, Jayden Pham, Kevin Wang (6 h/wk each) |
| Price | **$1,500 fixed, no GST**, one payment on completion. No deposit. |
| Timeline | ~5 weeks, ~107 team hours |
| Working style | Agile, two-week cycles. Private preview link from week 1. Progress meetings ~week 2, ~week 4, final review before launch. |
| In-scope feedback | Unlimited and free |
| New features | Fresh quote, agreed before any work starts |
| After launch | We monitor for **1 year** and fix anything we broke, free |
| Status | Quote accepted verbally; signature not yet obtained |

## What we're building
The menu has four pages: Home (also The Gym page), About Us, Events and Contact. The footer links to
`/privacy/` and `/terms/` (GS-44). Home includes gym/location information, four membership cards and
a day-pass block; there is no separate Gym page and no per-plan button, and every Join button goes
to Debit Success. Prices and terms were confirmed on 2026-12-14 (GS-46). Testimonials are quotes from
the gym's Google reviews, on the preview only until the reviewers agree (GS-47, brief Q23).
There is no blog; the events calendar page at `/events/` replaces it (brief Q14). Interim photos
and a drone video from the client's 2026-11-09 album run through Home and About (GS-23).

The site is gym-only: no merch, harness, Record Board or Amazon links. Instagram is
`https://www.instagram.com/getstrengthgym/` and takes enquiries in place of a contact form (GS-39); Facebook is removed and YouTube requires a
confirmed current-gym destination. Domain set-up on getstrengthgym.co.nz (ADR-009) is done.
Maintenance-team content changes, the client change-request guide and the developer handover remain.
No store, checkout, member login, payments, booking or timetable is built here.

## Remaining content/access confirmations
1. ~~**The membership sign-up URL.**~~ **Done 2026-10-05.** Recorded in
   `docs/requirements.md` and `docs/context/project-brief.md`:
   <https://oc.debitsuccess.com/DirectEntry/DirectDebitRequest/Form?brandtemplateid=9adb8b79-828d-4c8b-af23-7b7d6b5cabde>
   Verified live the same day — GetStrength's own Debitsuccess form. **Its banner image is
   broken ("Banner Image Missing") — tell the client**, this is the page every join button
   points at. Google Doc still needs the re-upload.
2. **Members' login URL** — still unknown, or confirm there isn't one.
3. ~~**Logo**~~ **received 2026-10-09** — a full logo suite (primary, secondary, icon, word
   mark) plus a brand PDF, in a Drive folder shared by the client: (link held by Johnson — not in the public repo)
   (owned by a third party, "anyone with the link" — keep the link out of the public repo).
   **Recent photos received 2026-11-09** — a shared Google Photos album (37 photos, one drone
   video, link held by Kevin, not in the public repo), approved for use per the latest client
   meeting. Head coach portraits were added to the album on 2026-11-16; one (seated, in a
   GetStrength shirt) is now the coach photo on Home and About. Professional photos may follow (D4).
4. **Confirm who signs** on the client side, and get the sign-off page signed.

## The stack — decided
- **ADR-002:** superseded in every part by 003–005. Kept for its reasoning only.
- **ADR-003 (accepted):** no CMS — content changes go through **our maintenance team**,
  because gym staff do not code. Resolves decision 3 in `docs/requirements.md`.
- **ADR-004 (accepted):** **hosting on AWS — S3 + CloudFront.** Docker is local dev/test
  only. Replaces ADR-002's Netlify hosting and Netlify Forms.
- **ADR-007 (accepted 2026-10-10):** ACM cert, private S3 + OAC + a CloudFront
  Function for `/x/` → `/x/index.html`. Its Route 53 DNS part is superseded by ADR-009.
- **ADR-009 (accepted 2026-11-30):** the live site is `getstrengthgym.co.nz` and the preview is
  `preview.getstrengthgym.co.nz`. DNS is at Cloudflare, every record DNS only;
  steps in `docs/maintenance/domain-and-dns.md`.
- **ADR-005 (accepted):** **Next.js with static export.** Lead's decision, taken against an
  Eleventy recommendation — the dissent is recorded in the ADR, not hidden.
- **ADR-008 and ADR-010 (accepted):** the preview deploys itself on merge to `main`; the live site
  deploys from a workflow that someone starts and a different reviewer approves. Steps in
  `docs/maintenance/content-changes.md`.
- **ADR-014 (accepted 2026-12-26):** pull requests and merges run the tests the change can affect,
  and every production deploy runs the full suite before anyone is asked to approve. Production
  cannot roll back past `50d781b`.

**Still open, don't guess:** the ongoing content-update terms (GS-22, brief Q6). The other two GS-13
questions are settled: there is no backend (GS-26), and the preview deploys itself on merge (ADR-008).

✅ **Both wrong promises are now fixed in `docs/requirements.md` (2026-10-05):**
- Running costs now say a **small monthly AWS bill on GetStrength's own account**, and say
  plainly that this changed from the earlier "free hosting" draft. Account is in the client's
  name, their billing — decided, not optional (ADR-004).
- The **$110 staff how-to guide** became a **change-request guide plus a written handover for
  future developers**. **Total stays $1,500.** Decision 3 is marked resolved: we handle updates.

✅ **Running costs agreed** by Joe over messages (reported 2026-12-14,
`docs/meetings/2026-12-14-price-and-running-cost-confirmation.md`; Johnson keeps the screenshots
privately, `docs/meetings/2026-12-15-production-deploy-decisions.md`). Whether a monthly
figure was agreed is TODO(confirm). **Prices confirmed 2026-12-14** (GS-46), now in
`frontend/content/prices.json`.

⚠️ **Open:** Johnson will update `docs/requirements.md` and the client's Google Doc (GS-30;
Johnson said so on GS-50, 2026-12-16).

⚠️ **Still owed:** the client's agreement to the **$110 guide change** is not recorded.
Re-upload the Google Doc and get a yes on it. **Silence is not agreement.** Also still
undefined: what counts as an included "just ask" change versus a quoted job — the one
commercial hole left.

Constraints the build still has to satisfy:
- Content changes are made by **our maintenance team** — prices in a data file, not in templates
- Hosting on **AWS in GetStrength's own account**, cost kept small and visible (ADR-004)
- **Standard, common tools** — any web developer must be able to pick it up
- **No member, customer or payment data** stored by the site
- Mobile-first, accessible, unique page titles and one H1 per page

## Watch-outs
- 🔴 **Do not cancel WPX, remove getstrengthgym.com's DNS there, or let getstrengthgym.com
  lapse** until the gym confirms its old mail is retired (brief Q26). The gym's older Google
  Workspace mail is on getstrengthgym.com, and its MX records are in WPX's DNS. Raised
  2026-10-11: the client wants rid of the ~$40/month WPX bill. Corrected 2026-12-15: this used to
  name getstrength.com, which the gym has no access to
  (`docs/meetings/2026-12-15-email-domain-correction.md`).
  TODO(confirm): who at the gym has the WPX login.
- **The official address is `info@getstrengthgym.co.nz`**, on Google Workspace, with its mail
  records in the Cloudflare zone; the site shows it (confirmed 2026-12-17,
  `docs/meetings/2026-12-17-email-address-confirmed.md`). Never change those records.
- **The site is on getstrengthgym.co.nz**, not getstrength.com (decided by Johnson, GS-27,
  2026-11-19; ADR-009). Q10 in the brief. Client sign-off minutes TODO(confirm).
- **The quote's email line.** For the address and its mail records, see the official-address
  bullet above. The quote line "Moving getstrength.com across, keeping your email working" in
  `docs/requirements.md` may no longer apply: TODO(confirm) with Johnson before changing it,
  because the client's Google Doc must change with it.
- **"Unlimited feedback" pulls against "5 weeks".** The two-week checkpoints are the
  protection — if direction is still changing at week 4, move the date, not the price.
- **No deposit** means the team carries the full risk. Hold the "Not included" line.
- **1-year monitoring vs. graduation.** Decide who holds the uptime-alert email in 12 months.
- **Don't invent gym facts.** Prices, hours, coach names, class names — if it isn't in
  `docs/`, ask. Scraped facts in the audit are marked as scraped, not confirmed.

## Where everything lives

**Repo**
| File | What it is |
|---|---|
| `docs/requirements.md` | **Client-facing requirements + quote.** Single source of truth. |
| `docs/context/project-brief.md` | Scope, constraints, third-party systems, open questions |
| `docs/context/current-site-audit.md` | Technical audit of the old site — evidence behind the decisions |
| `docs/context/decisions/` | ADR-001 to ADR-014 — read the index `README.md` there |
| `docs/maintenance/` | Change-request guide (client) and content-changes runbook (developers) — ADR-006 |
| `docs/context/stakeholders.md` | Team and client roles |
| `docs/pricing.md` | **Internal.** Market research, per-person split, effective rate. Do not share. |
| `docs/quote-GS-001.md` | Quote for the client's records — still needs address/contact details |
| `docs/content/site-inventory.md` | Old-site page inventory and asset checklist |
| `docs/meetings/` | Minutes, template, and the discovery-meeting script |

**Google Drive** — folder GetStrength Gym — Website Project (link held by Johnson — not in the public repo)
holds the client-facing doc: What We're Building, and the Quote (link held by Johnson — not in the public repo).
The repo copy and the Drive copy are edited separately — **update both**, or the client
reads a stale version. Drive updates are done by re-uploading the full markdown.
**Both Drive links stay out of the public GitHub repo** — the client doc was found shared as
"anyone with the link can edit" on 2026-10-09.

**GitHub** — `GetStrength-Gym/GetStrengthGym` (**public**). `main` is protected (PR + 1 approval).
Dependabot alerts and **security-update PRs are on**. Publish docs with
`./scripts/publish-docs.sh "message"` — never by hand; it strips `docs/pricing.md`, personal
emails and every Drive link, and refuses to push if any leak through.

**Jira** — project `GS` on axioms.atlassian.net. Reconciliation is tracked in GS-13.

## Unresolved client decisions
- **D1** Is the old WooCommerce store still taking orders? (retires ~10 pages if dead)
- **D2** Old forum, 1,758 replies — keep, archive read-only, or retire?
- **D3 — resolved 2026-10-18:** no blog on the new site, so no old articles are migrated.
- **D4 — resolved:** no product/affiliate links in the gym-only site (PR #7 approval,
  2026-10-26).
