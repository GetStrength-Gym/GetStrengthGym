<div align="center">

<img src="frontend/app/icon.png" width="96" alt="GetStrength Gym shield logo">

# GetStrength Gym website

*The static website for GetStrength Gym in Penrose, Auckland*

[![Deploy preview](https://github.com/GetStrength-Gym/GetStrengthGym/actions/workflows/deploy-preview.yml/badge.svg)](https://github.com/GetStrength-Gym/GetStrengthGym/actions/workflows/deploy-preview.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs)](https://nextjs.org)
[![Node.js 22](https://img.shields.io/badge/Node.js-22-3c873a?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

[Overview](#overview) • [Getting started](#getting-started) • [Commands](#commands) • [How it works](#how-it-works) • [Deploying](#deploying) • [Documentation](#documentation)

</div>

## Overview

The site has three pages: **Home**, **About Us** and **Contact**. Home also serves as The
Gym page. Membership signup stays on Debit Success.

There is no server, database or CMS. Gym staff never edit the site: they email the
maintenance team, who change a file here and redeploy
([ADR-003](docs/context/decisions/ADR-003-maintenance-team-editing.md)).

- **Static export.** Next.js builds plain HTML, CSS and JS. Nothing runs in production
  except a CDN in front of a private bucket.
- **Content as files.** Site details, prices and photos are JSON files, validated on every
  build.
- **Two build modes.** A preview build shows the confirmed prices and labelled placeholders. A
  production build shows only what the gym has confirmed.
- **Automatic preview.** Every merge to `main` that changes the site redeploys the preview.

> [!NOTE]
> **Status (December 2026): pre-launch.** The preview site is live and redeploys on merge.
> The first production deploy ran on 2026-12-16 (ADR-010). The site launches on
> getstrengthgym.co.nz with no DNS move (ADR-009), and enquiries go
> through Instagram instead of a contact form (GS-39). What's left is on the
> [roadmap](https://github.com/GetStrength-Gym/GetStrengthGym/wiki/Roadmap).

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

Run the `npm` commands below directly in `frontend/`. For a production build, use
`SITE_ENV=production SITE_URL=https://getstrengthgym.co.nz npm run build`.
</details>

## Commands

Run these from the repo root.

```sh
docker compose up                      # dev server on http://localhost:3000
docker compose down                    # stop it

docker compose run --rm frontend npm run lint
docker compose run --rm frontend npm test       # unit tests, once (Vitest)
docker compose run --rm frontend npx vitest     # the same, re-run on every save

docker compose run --rm frontend npm run build   # preview build → frontend/out/
# production build → frontend/out/
docker compose run --rm -e SITE_ENV=production -e SITE_URL=https://getstrengthgym.co.nz frontend npm run build

docker compose exec frontend npm install <name>   # add a package (while running)
docker compose up --build -V                      # after pulling changes that add packages
```

The [Checks](.github/workflows/checks.yml) workflow runs lint (no warnings allowed), the tests,
a preview build and a production-mode build on a placeholder origin (`https://example.test`) on
every pull request. `frontend/scripts/select-tests.mjs` first chooses what the change needs:

- a pull request that changes only documentation or tooling runs nothing and passes in seconds;
- a site change runs lint, all unit and component tests, both builds and their checks, and the
  end-to-end specs its files map to;
- a shared file (packages, configs, workflows, test set-up) or any file the map doesn't know runs
  everything.

Its decision, and the rule each file matched, are in the job's summary.

After each build, Checks runs `npm run check:seo` (robots.txt, sitemap, canonicals, link
previews, one H1, a unique title, a description, `lang`, alt text and iframe titles on every page,
and no preview-only text in a production build) and `npm run check:links` (every internal link and file
resolves, and every event has its `.ics` file). Run both after a build with the same `SITE_ENV`
and `SITE_URL` as the build.

Checks doesn't run on `main`. Each merge that changes the site is tested by the `test` job in
Deploy preview instead, so the **Deploy preview** badge above shows whether `main` passes.

Tests live next to the code they test and run with [Vitest](https://vitest.dev): unit tests as
`*.test.mjs` files in Node, and component tests as `*.test.jsx` files in jsdom with
[Testing Library](https://testing-library.com/docs/react-testing-library/intro/).
`npx vitest run --project components` runs only the component tests, `npx vitest run lib/` runs
one folder, and `npx vitest run -t "getSiteUrl"` runs the tests whose names match.
`npm run test:coverage` runs them all with coverage, as every CI run does, and fails if lines or
branches drop below 90% in `lib/` or 80% in `components/` (thresholds in `vitest.config.mjs`).

End-to-end tests (`frontend/e2e/*.spec.mjs`) drive Chromium with
[Playwright](https://playwright.dev), at phone (375 px) and desktop (1280 px) sizes. They run
against a production-mode build. `e2e/server.mjs` serves it through the real CloudFront function,
third-party requests are blocked and the clock is pinned. The Alpine dev container cannot run
Playwright's browsers, so run them on your own machine, from `frontend/`:

```sh
npx playwright install chromium                                  # once
SITE_ENV=production SITE_URL=https://example.test npm run build
npm run test:e2e                                                 # or: npx playwright test --ui
```

To use a Chromium you already have, set `CHROMIUM_PATH` to its executable. How the tests are layered is in
[ADR-014](docs/context/decisions/ADR-014-test-pyramid-and-test-gates.md).

## How it works

![How a visit is served. Visitors reach CloudFront over HTTPS, and CloudFront reads the private S3 bucket through Origin Access Control. At launch, Route 53 answers DNS for the gym's domain and holds the gym's email records, and ACM provides the certificate. (The diagram predates ADR-009: DNS is at Cloudflare, DNS only, and the new domain carries no email.) Joining happens on Debit Success, and the map on Home and Contact is a Google Maps embed.](docs/diagrams/request-path.png)

- **Static export** ([ADR-005](docs/context/decisions/ADR-005-nextjs-static-export.md)).
  Next.js 16, React 19, TypeScript and Tailwind CSS 4 build plain HTML, CSS and JS. No
  application server runs in production.
- **Content as files** ([ADR-006](docs/context/decisions/ADR-006-content-as-files.md)).
  Site details live in `frontend/content/site.json` and photo choices in `photos.json`.
  Prices live in `prices.json`; preview builds show `prices.sample.json` only while they are unconfirmed.
  The build validates the content and fails with the file and field at fault.
- **Delivery** ([ADR-007](docs/context/decisions/ADR-007-aws-delivery-route53-oac.md)). A
  private S3 bucket sits behind CloudFront. A CloudFront Function serves `/about/` from
  `about/index.html` and redirects `/about` to `/about/`. Missing pages get the site's 404.
  DNS is at Cloudflare, DNS only ([ADR-009](docs/context/decisions/ADR-009-cloudflare-dns-getstrengthgym-co-nz.md)).
  The preview runs at `preview.getstrengthgym.co.nz`; the live site launches on
  `getstrengthgym.co.nz`. See the [domain and DNS runbook](docs/maintenance/domain-and-dns.md).
- **Third parties.** Joining links out to Debit Success, and the map on Home and Contact is
  a Google Maps embed. Nothing else loads from outside the site.

### Preview and production builds

`SITE_ENV` decides what a build shows. Anything other than `SITE_ENV=production`, including
a plain `npm run build`, is a preview build.

| | Preview (default) | Production (`SITE_ENV=production`) |
|---|---|---|
| Prices shown | `prices.json` once confirmed; until then `prices.sample.json`, labelled "preview only" | `prices.json` |
| Unconfirmed content (coach, services, email…) | labelled placeholders | left out |
| Price checks | both price files validated; client confirmation not needed | `prices.json` validated; the build **fails** until the client has confirmed the prices |

`SITE_URL` is the site's origin, such as `https://getstrengthgym.co.nz`. `robots.txt`, the sitemap
and canonical URLs are built from it. It is required in CI and in production builds. The workflows
read it from a GitHub variable, then check the result with `npm run check:seo`.

> [!CAUTION]
> Never upload a preview build to the live site. The sample events and placeholders would go
> live with it.

## Deploying

![How a change reaches the site. A developer opens a pull request, and the Checks workflow runs lint, tests and a build on it. Once it has one approval and is merged to main with changes to frontend/ or the deploy workflow, the Deploy preview workflow builds the site, assumes the deploy role through OIDC, syncs the files to the preview bucket and invalidates the preview distribution. The live bucket and distribution are updated by hand from a production build. (The diagram predates the production workflow and the test jobs: Deploy preview now tests the merge before it uploads, production deploys through Deploy production, and the manual path is the fallback.)](docs/diagrams/deploy-pipeline.png)

- **Preview: automatic** ([ADR-008](docs/context/decisions/ADR-008-auto-deploy-preview.md)).
  When a merge to `main` changes `frontend/`, the workflow or the test suite, the
  [Deploy preview](.github/workflows/deploy-preview.yml) workflow first runs the tests the
  merge needs (its `test` job, compared with the last commit it deployed). Only if they pass
  does its `deploy` job build the site, sync `frontend/out/` to the preview bucket with
  `--delete` and clear the CloudFront cache. Only `deploy` gets short-lived credentials, through
  OIDC from a role that trusts only `main`, so there are no long-lived AWS keys. Re-runs and
  rollbacks are in the [runbook](docs/maintenance/content-changes.md#preview-automatic-on-merge).
- **Live: a manual, approved workflow**
  ([ADR-010](docs/context/decisions/ADR-010-production-deploys.md)). Someone runs
  [Deploy production](.github/workflows/deploy-production.yml) from `main` with the full SHA of a
  commit that has already deployed to preview, and a different reviewer approves it. The
  [runbook](docs/maintenance/content-changes.md#live-site-the-production-workflow) has the steps
  and the rollback limit. The
  [manual commands](docs/maintenance/content-changes.md#live-site-manual-fallback) are only a
  fallback for when the workflow is unavailable; the diagram above still shows that older path.
- AWS identifiers live in the repository's secrets and variables, never in files here.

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
│   ├── app/                  pages: Home, about/, contact/, events/, 404
│   ├── components/           header, footer, join button, prices, hero video, map, events calendar
│   ├── content/              site.json, photos.json, prices.json, events.json and their samples
│   ├── lib/                  content loader and validation, with its test
│   ├── cloudfront/           CloudFront viewer-request function, with its test
│   └── public/               images and the hero video, served as-is
├── docs/                     requirements, decisions, runbooks, design, meetings, diagrams
├── scripts/                  maintainer tools (publishing the docs)
├── .github/                  workflows (checks, deploys) and Dependabot config
├── docker-compose.yml        local development only
├── CONTRIBUTING.md           branches, pull requests and the ground rules
├── HANDOVER.md               where things stand, for whoever picks this up
└── CLAUDE.md                 rules for AI-assisted work on this repo
```

## Documentation

The full map is in [docs/README.md](docs/README.md). The ones you'll need most:

| Document | What it covers |
|---|---|
| [Requirements](docs/requirements.md) | What we're building, and the quote |
| [HANDOVER.md](HANDOVER.md) | Where the project stands, and what to watch out for |
| [Developer runbook](docs/maintenance/content-changes.md) | Making content changes, checking them and deploying |
| [Decisions (ADRs)](docs/context/decisions/README.md) | Why the site is built this way |
| [Roadmap](https://github.com/GetStrength-Gym/GetStrengthGym/wiki/Roadmap) | What's done, what's next |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to make a change, and the rules that keep the site safe |

## Troubleshooting

- **`next: not found` or missing packages:** run `docker compose up --build -V`.
- **The production build fails on `confirmedWithClient`:** the date in `prices.json` is `null`.
  The gym confirmed its prices on 2026-12-14, so check why it was cleared. Set it only to a date
  the gym confirmed.
- **The build fails while downloading fonts:** the build fetches Inter from Google Fonts.
  Check your connection and run it again.
- **Port 3000 is busy:** stop the other server, or change the port mapping in
  `docker-compose.yml`.
- **Clean up build output:** `docker compose run --rm frontend rm -rf out`.

## Team

Built and maintained by Johnson Zhang (lead), Desmond Li, Jayden Pham and Kevin Wang.
