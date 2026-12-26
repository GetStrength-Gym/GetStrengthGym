# CLAUDE.md — GetStrength Gym website refurbishment

## Project
The static website for GetStrength Gym, Penrose, Auckland. **Status (December 2026): live** at
<https://getstrengthgym.co.nz>. The first production deploy ran on 2026-12-16; the date of the DNS
switch is TODO(confirm). Open work is tracked in Jira, project `GS`. A merge to `main` deploys the
preview only; someone starts a live deploy by hand, and a different person approves it (ADR-010).
The old WordPress site was lost (no admin or hosting access) and abandoned, not migrated.
**Scope, price and stack are agreed** (ADR-003/004/005/007). Dependabot security updates are on.

The menu has four pages: Home (also The Gym page, with the memberships and prices), About Us,
Events and Contact. The footer links to `/privacy/` and `/terms/`. The design follows the
GetStrength MVP Figma file and `docs/design/five-page-journey.md`. **No blog:** removed
2026-11-01 per `docs/meetings/2026-10-18-website-launch-feature-review.md`; the events page
replaces it (brief Q14). Events live in `frontend/content/events.json`, filled by hand from the
APA calendar (brief Q17); preview builds show `events.sample.json`.

## Context sources — read in this order
1. `HANDOVER.md` — current status, what's blocked, next decision.
2. `docs/requirements.md` — client-facing requirements and quote. **Single source of truth for scope.**
3. `docs/context/project-brief.md` — constraints, third-party systems, open questions.
4. `docs/context/decisions/` — ADRs. If a decision is recorded here, do not re-litigate it; propose a superseding ADR instead.
5. `docs/context/current-site-audit.md` — evidence about the old site.
6. `docs/meetings/` — meeting minutes, newest first. Minutes are **evidence**, not spec.
7. `docs/content/` and `docs/design/` — content inventory and visual direction.

## How meeting minutes work here
- Raw notes / transcripts go in `docs/meetings/raw/` untouched.
- Cleaned minutes live in `docs/meetings/YYYY-MM-DD-topic.md` using `_template.md`.
- **Minutes are append-only history.** Never edit an old set of minutes to reflect a
  later change of mind — write new minutes, or a new ADR.
- Anything in minutes that becomes binding must be promoted:
  - a requirement → `docs/requirements.md` (client-facing scope)
  - a technical choice → a new ADR in `docs/context/decisions/`
  - an open question → the "Open questions" section of the project brief
  Minutes carry a **Promoted to** line recording where each decision landed.

## Rules for AI-assisted work on this repo
- **Do not invent facts about the gym** — class names, pricing, trainer names,
  opening hours, branding. If it isn't in `docs/`, ask or mark it `TODO(confirm)`.
- Prefer citing the source: `per docs/meetings/2026-09-01-kickoff.md` or `FR-4`.
- Client asks arriving verbally get written into minutes *before* being coded.
- Contradictions between minutes and requirements: requirements + ADRs win; flag the
  contradiction rather than silently choosing.
- Keep `docs/context/*` short and current. It is the loaded-every-session context;
  everything else is on-demand.

## Conventions
- Dates: ISO `YYYY-MM-DD`. Never relative dates ("last week") in docs.
- Requirement ids: `FR-1`, `NFR-1` — never renumber, only append and mark deprecated.
- ADR ids: `ADR-001-short-slug.md`, sequential, never reused.

## Stack
Read the ADRs; this is a summary, not the decision.
- **ADR-002:** superseded in every part — CMS by ADR-003, hosting and forms by ADR-004,
  generator by ADR-005. Read it for the reasoning, not for the stack.
- **ADR-003 (accepted):** **no CMS, no `/admin`** — content changes go through our
  maintenance team, so prices live in one data file, never inline in templates.
- **ADR-004 (accepted):** **hosting on AWS — S3 origin, CloudFront CDN.** Docker is local
  development and testing only, no production containers. Bucket stays private behind OAC;
  TLS cert in `us-east-1`; invalidate CloudFront on deploy.
- **ADR-007 (accepted):** **ACM** cert in `us-east-1`, private S3 behind
  OAC plus a **CloudFront Function** that maps `/x/` to `/x/index.html` (a default root object
  only covers `/`), and 403 → `/404.html`. Its Route 53 DNS part is superseded by ADR-009.
- **ADR-009 (accepted):** the site is on **`getstrengthgym.co.nz`**, DNS at **Cloudflare**, every
  record DNS only; no Route 53. Runbook: `docs/maintenance/domain-and-dns.md`.
- **ADR-006 (accepted):** content as files — prices in `frontend/content/prices.json`, site
  details in `frontend/content/site.json`, events in `frontend/content/events.json`, validated at build time (its blog-post parts are
  unused since the blog was removed). **`SITE_ENV=production` is required for production
  builds**; anything else is a preview build with labelled placeholders, and sample prices only
  while `confirmedWithClient` in `prices.json` is null.
- **ADR-005 (accepted):** **Next.js with `output: 'export'`.** Static `out/` uploaded to AWS.
  No server runtime. Needs `trailingSlash: true` for clean URLs on S3/CloudFront, and
  `next/image` needs `unoptimized: true` or a custom loader — there is no optimizer at runtime.

**Still open, do not assume either way:** the ongoing content-update terms (GS-22, brief Q6).
The other two GS-13 questions are settled: there is no backend (GS-26), and the preview deploys
itself on merge to `main` (ADR-008).

**The client agreed to AWS running costs** (reported 2026-12-14,
`docs/meetings/2026-12-14-price-and-running-cost-confirmation.md`; whether a monthly figure was
agreed is TODO(confirm)). Make sure the Google Doc the client reads matches `docs/requirements.md`.

Binding constraints the build has to keep satisfying:

- Content changes are made by **our maintenance team**, not gym staff (ADR-003). Keep every
  editable fact in Markdown or a data file so a developer who has never seen this codebase
  can change it.
- Hosting on **AWS in GetStrength's own account, on their billing** (ADR-004). Keep the bill
  small and visible.
- **Standard, common tools** — any web developer must be able to take it over
- The site stores **no member, customer or payment data**
- Mobile-first at 375px, WCAG 2.2 AA basics, unique page title and one H1 per page

## Hard hazard — DNS and email
The gym's official address is **`info@getstrengthgym.co.nz`**, on Google Workspace (confirmed
2026-12-17, `docs/meetings/2026-12-17-email-address-confirmed.md`); the site shows it. Its mail
records are in the Cloudflare zone: never change or remove them. ADR-012's Email Routing plan was
not adopted. The gym's older Google Workspace mail is on **getstrengthgym.com**, with its MX
records in WPX's DNS panel, which we do not control. Whether that mail is being retired is
TODO(confirm) (brief Q26): until it is, do not cancel WPX, remove that DNS or let
getstrengthgym.com lapse.

## Client-facing docs are duplicated
`docs/requirements.md` also lives as a Google Doc (link in `HANDOVER.md`). Change one,
change the other. Prices, terms and scope must never disagree between them.
