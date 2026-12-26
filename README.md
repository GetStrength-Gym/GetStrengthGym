<div align="center">

<img src="frontend/app/icon.png" width="96" alt="GetStrength Gym shield logo">

# GetStrength Gym website

*The website for GetStrength Gym in Penrose, Auckland*

**[getstrengthgym.co.nz](https://getstrengthgym.co.nz)**

[![Deploy preview](https://github.com/GetStrength-Gym/GetStrengthGym/actions/workflows/deploy-preview.yml/badge.svg)](https://github.com/GetStrength-Gym/GetStrengthGym/actions/workflows/deploy-preview.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org)
[![Node.js 22](https://img.shields.io/badge/Node.js-22-3c873a?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Overview](#overview) • [Getting started](#getting-started) • [Commands](#commands) • [Testing](#testing) • [How it works](#how-it-works) • [Deploying](#deploying) • [Documentation](#documentation)

</div>

## Overview

The menu has four pages: **Home**, **About Us**, **Events** and **Contact**. Home is also The Gym
page and holds the membership prices. The footer links to the privacy policy and the terms.
People join on Debit Success and contact the gym by Instagram, phone or email, so the site has no
forms.

There is no server, database or CMS, and the site stores no member, customer or payment data.
Gym staff never edit it: they email the maintenance team, who change a file here and redeploy
([ADR-003](docs/context/decisions/ADR-003-maintenance-team-editing.md)).

- **Static export.** Next.js builds plain HTML, CSS and JS. Nothing runs in production except a
  CDN in front of a private bucket.
- **Content as files.** Site details, prices, events and photo choices are JSON files, validated
  on every build.
- **Two build modes.** A preview build shows sample events, member reviews and labelled
  placeholders. A production build leaves them out.
- **Automatic preview.** Every merge to `main` that changes the site is tested, then deployed to
  the preview.
- **Deliberate live deploys.** Someone starts one by hand, every test runs, and a different
  person approves it.

> [!NOTE]
> **Status (December 2026): live** at [getstrengthgym.co.nz](https://getstrengthgym.co.nz). The
> first production deploy ran on 2026-12-16. Open work is tracked in Jira, project `GS`.

## Getting started

You need [Docker Desktop](https://www.docker.com/products/docker-desktop/).

```sh
git clone https://github.com/GetStrength-Gym/GetStrengthGym.git
cd GetStrengthGym
docker compose up --build
```

Open <http://localhost:3000>. The first run takes a few minutes.

> [!TIP]
> On Windows, enable WSL 2, keep the repo inside your Ubuntu home (not on `C:`), and turn on
> Docker Desktop → Settings → Resources → WSL Integration → Ubuntu.

<details>
<summary>Without Docker</summary>

Use Node.js 22, the version in the Dockerfile and the workflows:

```sh
cd frontend
npm ci
npm run dev
```

Run the `npm` and `npx` commands below directly in `frontend/`. For a production build, use
`SITE_ENV=production SITE_URL=https://getstrengthgym.co.nz npm run build`.
</details>

## Commands

Run these from the repo root.

```sh
docker compose up                                # dev server on http://localhost:3000
docker compose down                              # stop it

docker compose run --rm frontend npm run lint
docker compose run --rm frontend npm test        # unit and component tests, once
docker compose run --rm frontend npx vitest      # the same, re-running affected tests on save

docker compose run --rm frontend npm run build   # preview build → frontend/out/
docker compose run --rm frontend npm run check:seo     # then check the build's pages
docker compose run --rm frontend npm run check:links   # and its internal links

# production build → frontend/out/
docker compose run --rm -e SITE_ENV=production -e SITE_URL=https://getstrengthgym.co.nz frontend npm run build

docker compose exec frontend npm install <name>  # add a package (while running)
docker compose up --build -V                     # after pulling changes to packages or the Dockerfile
```

Run both checks with the same `SITE_ENV` and `SITE_URL` as the build.

## Testing

| Layer | What it checks | Run it, in `frontend/` |
|---|---|---|
| Lint | Common mistakes. No warnings allowed. | `npm run lint` |
| Unit tests | Content rules, event dates, the CloudFront function and the scripts | `npx vitest run --project unit` |
| Component tests | Interactive parts such as the menu and the events calendar, in jsdom | `npx vitest run --project components` |
| Build checks | `robots.txt`, the sitemap, link previews, the site icon, page titles, headings, alt text and every internal link | `npm run check:seo` and `npm run check:links`, after a build |
| End-to-end tests | The built site in Chromium, at phone (375 px) and desktop (1280 px) sizes, with accessibility checks | `npm run test:e2e`, after a production-mode build |

Unit tests (`*.test.mjs`) and component tests (`*.test.jsx`) sit next to the code they test and
run with [Vitest](https://vitest.dev). `npx vitest run lib/` runs one folder, and
`npx vitest run -t "getSiteUrl"` runs the tests whose names match. `npm run test:coverage` runs
them all and fails if lines or branches drop below 90% in `lib/` or 80% in `components/`.

End-to-end tests (`frontend/e2e/*.spec.mjs`) run with [Playwright](https://playwright.dev). They
go through the real CloudFront function, with other sites blocked and the clock fixed. The Docker
container can't run Playwright's browsers, so run them on your own machine, from `frontend/`:

```sh
npm ci
npx playwright install chromium        # once, and again after a Playwright update
SITE_ENV=production SITE_URL=https://example.test npm run build
npm run test:e2e                       # or: npx playwright test --ui
```

To use a Chromium you already have, set `CHROMIUM_PATH` to its executable.

### When tests run

| When | What runs | What a failure stops |
|---|---|---|
| A pull request ([Checks](.github/workflows/checks.yml)) | The tests the change needs | The merge |
| A merge that changes the site ([Deploy preview](.github/workflows/deploy-preview.yml)) | The tests needed since the last preview deploy | The preview deploy |
| A live deploy ([Deploy production](.github/workflows/deploy-production.yml)) | Every test | The deploy, before anyone is asked to approve it |

`frontend/scripts/select-tests.mjs` decides which tests a change needs, and the job's summary shows
why:

- **Only documentation or tooling:** nothing runs, and Checks passes in seconds.
- **The site:** lint, all unit and component tests, a preview build and a production-mode build
  with their checks, and the end-to-end specs that its files map to.
- **A shared file** (packages, configs, workflows, test set-up), or one the map doesn't know:
  everything.

Checks doesn't run on `main`, so the **Deploy preview** badge above shows whether `main` passes.
The reasoning is in [ADR-014](docs/context/decisions/ADR-014-test-pyramid-and-test-gates.md).

## How it works

![How a visit is served. The visitor's browser first looks up getstrengthgym.co.nz in Cloudflare DNS, in GetStrength's Cloudflare account. That zone also holds the mail records for the gym's Google Workspace address. The browser then connects over HTTPS to CloudFront, in GetStrength's AWS account. CloudFront has an ACM certificate, AWS WAF and a viewer-request function, and reads the built site from a private S3 bucket through Origin Access Control. The pages link to Debit Success, Instagram and Google Maps, and embed a Google map.](docs/diagrams/request-path.png)

- **Static export** ([ADR-005](docs/context/decisions/ADR-005-nextjs-static-export.md)).
  Next.js 16, React 19, TypeScript and Tailwind CSS 4 build plain HTML, CSS and JS. No
  application server runs in production.
- **Content as files** ([ADR-006](docs/context/decisions/ADR-006-content-as-files.md)).
  `frontend/content/` holds the site details and copy (`site.json`), prices (`prices.json`),
  events (`events.json`), photo choices (`photos.json`) and the gym's legal pages
  (`privacy.html`, `terms.html`). A mistake in a JSON file fails the build, which names the file
  and field at fault.
- **Delivery** ([ADR-007](docs/context/decisions/ADR-007-aws-delivery-route53-oac.md)). A private
  S3 bucket sits behind CloudFront. A CloudFront Function serves `/about/` from
  `about/index.html`, redirects `/about` to `/about/`, and redirects `www` to the bare domain.
  Missing pages get the site's 404. AWS WAF checks every request
  ([ADR-011](docs/context/decisions/ADR-011-shared-waf-web-acl.md)).
- **Domain** ([ADR-009](docs/context/decisions/ADR-009-cloudflare-dns-getstrengthgym-co-nz.md)).
  The live site is `getstrengthgym.co.nz` and the preview is `preview.getstrengthgym.co.nz`. DNS
  is at Cloudflare, DNS only, never proxied. See the
  [domain and DNS runbook](docs/maintenance/domain-and-dns.md).
- **Third parties.** The site links out to Debit Success to join, Instagram for enquiries and
  Google Maps for directions. The map on Home and Contact is a Google Maps embed, and nothing
  else loads from another site. The Inter font is downloaded at build time and served with the
  site.

### Preview and production builds

`SITE_ENV` decides what a build shows. Anything other than `SITE_ENV=production`, including
a plain `npm run build`, is a preview build.

| | Preview (default) | Production (`SITE_ENV=production`) |
|---|---|---|
| Prices | `prices.json` once the gym has confirmed them, as it did on 2026-12-14. Until then, `prices.sample.json`, labelled "preview only". | `prices.json`. The build **fails** if they aren't confirmed. |
| Events | `events.sample.json`, labelled "preview only" | `events.json` |
| Member reviews on Home | shown | left out until the reviewers agree |
| Details the gym hasn't confirmed | labelled placeholders | left out |

`SITE_URL` is the site's origin, such as `https://getstrengthgym.co.nz`. `robots.txt`, the
sitemap, canonical URLs and link previews are built from it. CI and production builds need it,
and a production build refuses a `preview.` or `www.` address. The workflows read it from GitHub
variables.

> [!CAUTION]
> Never upload a preview build to the live site. Its sample events, member reviews and any
> placeholders would go live with it.

## Deploying

![How a change reaches the site. A developer pushes a branch and opens a pull request. Checks runs the tests the change needs, and another person approves it. Merging to main starts Deploy preview, which runs the tests the change needs, then builds the preview site, uploads it and clears the cache. When we choose to go live, someone starts Deploy production by hand with one commit from main. It verifies that the commit's preview deploy passed, runs every test, waits for approval by someone who didn't start it, then builds the live site, uploads it and clears the cache. Each workflow signs in to GetStrength's AWS account with its own OIDC role: the preview role trusts main only, and the live role trusts the production environment only.](docs/diagrams/deploy-pipeline.png)

- **Preview: automatic** ([ADR-008](docs/context/decisions/ADR-008-auto-deploy-preview.md)). A
  merge to `main` that changes `frontend/`, the workflow or the test suite starts
  [Deploy preview](.github/workflows/deploy-preview.yml). Its `test` job runs first. Only if that
  passes does its `deploy` job build the site, upload it and clear the CloudFront cache.
- **Live: started by hand, then approved**
  ([ADR-010](docs/context/decisions/ADR-010-production-deploys.md)). Someone runs
  [Deploy production](.github/workflows/deploy-production.yml) from `main` with the full SHA of a
  commit whose preview deploy passed. Every test runs, then a reviewer who didn't start the run
  approves it. The workflow refuses to upload a preview build. Follow the
  [runbook](docs/maintenance/content-changes.md#live-site-the-production-workflow).
- **Rolling back.** For the preview,
  [revert the pull request](docs/maintenance/content-changes.md#preview-automatic-on-merge). For
  the live site, run Deploy production again with the last good commit, no older than `50d781b`.
- **If GitHub Actions is down,** use the
  [manual commands](docs/maintenance/content-changes.md#live-site-manual-fallback), and only then.
- **The CloudFront Function is separate.** Deploys only upload files. After changing
  `frontend/cloudfront/viewer-request.js`, publish it by hand, to the preview first. See the
  [domain and DNS runbook](docs/maintenance/domain-and-dns.md).
- **No stored AWS keys.** Only the two `deploy` jobs can sign in to AWS, with short-lived
  credentials. AWS names and IDs live in GitHub secrets and variables, never in files here.

> [!WARNING]
> The gym's email is `info@getstrengthgym.co.nz`, and its mail records are in the Cloudflare
> zone: never change them. The older mail on getstrengthgym.com depends on its DNS at WPX;
> never let that domain lapse or its DNS be removed until the gym confirms that mail is
> retired. See [HANDOVER.md](HANDOVER.md#watch-outs).

Both diagrams are generated from [`docs/diagrams/architecture.py`](docs/diagrams/architecture.py)
with the official AWS icons. The command to regenerate them is at the top of that file.

## Project layout

```text
.
├── frontend/                 the website (Next.js)
│   ├── app/                  pages: Home, about/, events/, contact/, privacy/, terms/, 404
│   ├── components/           header, footer, prices, map, events calendar and more
│   ├── content/              site details, prices, events, photo choices and legal pages
│   ├── lib/                  content loader and validation, event dates, formatting
│   ├── cloudfront/           CloudFront viewer-request function
│   ├── e2e/                  end-to-end tests, and the local server they use
│   ├── scripts/              build checks, test selection, calendar files
│   ├── test/                 shared set-up for the component tests
│   └── public/               images and the hero video, served as-is
├── docs/                     requirements, decisions, runbooks, design, meetings, diagrams
├── scripts/                  maintainer tools for publishing and bundling the docs
├── .github/                  workflows (checks, deploys), the shared test suite, Dependabot config
├── docker-compose.yml        local development only
├── CONTRIBUTING.md           branches, pull requests and the ground rules
├── HANDOVER.md               where things stand, for whoever picks this up
└── CLAUDE.md                 rules for AI-assisted work on this repo
```

## Documentation

The full map is in [docs/README.md](docs/README.md). The ones you'll need most:

| Document | What it covers |
|---|---|
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to make a change, and the rules that keep the site safe |
| [Developer runbook](docs/maintenance/content-changes.md) | Making content changes, checking them, deploying and rolling back |
| [Domain and DNS runbook](docs/maintenance/domain-and-dns.md) | The domain, DNS records, certificate and the checks for them |
| [Decisions (ADRs)](docs/context/decisions/README.md) | Why the site is built this way |
| [Requirements](docs/requirements.md) | What we're building, and the quote |
| [HANDOVER.md](HANDOVER.md) | Where the project stands, and what to watch out for |
| [Roadmap](https://github.com/GetStrength-Gym/GetStrengthGym/wiki/Roadmap) | The plan up to the date at its top. Jira has the current work. |

## Troubleshooting

- **`next: not found`, missing packages, or `spawnSync git ENOENT` from the tests:** your image is
  out of date. Run `docker compose up --build -V`.
- **The production build fails on `confirmedWithClient`:** the date in `prices.json` is `null`.
  The gym confirmed its prices on 2026-12-14, so check why it was cleared. Set it only to a date
  the gym confirmed.
- **The build fails while downloading fonts:** the build fetches Inter from Google Fonts.
  Check your connection and run it again.
- **The end-to-end tests can't find Chromium:** run `npx playwright install chromium` again. Each
  Playwright version needs its own.
- **Port 3000 is busy:** stop the other server, or change the port mapping in
  `docker-compose.yml`.
- **Clean up build output:** `docker compose run --rm frontend rm -rf out`.

## Team

Built and maintained by Johnson Zhang (lead), Desmond Li, Jayden Pham and Kevin Wang.
