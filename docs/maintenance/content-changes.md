# Content changes — developer runbook

How the maintenance team makes a content change. Written for a developer who has never seen
this codebase. Why it works this way: ADR-003 (no CMS) and ADR-006 (content as files).

**Nothing edits the live site directly.** There is no admin page, no database and no server.
Every change, even a typo, is a file edit in this repo, followed by a rebuild and a fresh
upload of the whole site.

All commands run from the repo root, through Docker.

## Where content lives

| What | File |
|---|---|
| Address, hours, contact details, nav, social links, Home copy | `frontend/content/site.json` |
| Privacy policy; terms and conditions | `frontend/content/privacy.html`; `frontend/content/terms.html` |
| Membership prices (the only place prices live) | `frontend/content/prices.json` |
| Sample prices for the preview site only | `frontend/content/prices.sample.json` |
| Which photo or video fills each slot | `frontend/content/photos.json` |
| Photo shown when a link is shared, and its alt text | `frontend/app/opengraph-image.jpg`; `frontend/app/opengraph-image.alt.txt` |
| Site icon, on browser tabs and in Google results | `frontend/app/favicon.ico`; `frontend/app/icon.png` |
| Events and competitions on `/events/` | `frontend/content/events.json` |
| Sample events for the preview site only | `frontend/content/events.sample.json` |
| Loader and validation | `frontend/lib/content.ts` |

## Preview builds and production builds

The build mode comes from the `SITE_ENV` environment variable.

| | Preview (default) | Production (`SITE_ENV=production`) |
|---|---|---|
| Prices | `prices.json` once `confirmedWithClient` has a date; until then `prices.sample.json`, labelled "Unconfirmed prices and terms — preview only" | `prices.json` |
| Events | `events.sample.json`, labelled "Sample events — preview only" | `events.json` |
| Unconfirmed content (email, staffed hours) | labelled placeholders | left out |
| Price check | none | build **fails** if `confirmedWithClient` is `null` |

**Anything other than `SITE_ENV=production` counts as preview**, including a plain
`npm run build`. Never upload a build made without `SITE_ENV=production` to the live site,
or the sample events and placeholders go live with it.

`SITE_URL` is the site's origin: `https://`, no path and no trailing slash. `robots.txt`, the
sitemap and canonical URLs are built from it. It is **required in CI and in production builds**,
and a production build refuses a `preview.` or `www.` address. The workflows read it from GitHub
variables: the repository's is the preview address, the `production` environment's is the real
domain. `npm run check:seo` checks a finished build against it.

There is no blog: it was removed per the 2026-10-18 meeting. Use only the words and facts
the client sent. Don't fill gaps; ask them.

## Change a price

1. Edit `frontend/content/prices.json` **only**. Never put a price in a page or component.
2. Each plan has `price` (a positive number, or `null`) and `period` (e.g. `"week"`, or
   `null`). A `null` price shows "Contact us for pricing".
3. Don't rename a plan's `id`. Plan names come from the client's sign-up form (GS-8), so
   change a `name` only if the client has changed it there too. They were last lined up with the
   form on 2026-12-16 (`docs/meetings/2026-12-16-plan-names-match-form.md`).
4. Update `confirmedWithClient` to the date the client confirmed the new price
   ([Confirm prices with the gym](#confirm-prices-with-the-gym)).
5. Each plan's `details` is a list of display lines for billing, minimum term, fees and
   inclusions. Keep facts in this file rather than in the card component. `dayPass` and
   `weeklyPass` each hold a positive `price` (or `null`) and `howToBuy` text (or `null`).
   A plan card supports at most 3 detail lines, checked by `frontend/lib/content.test.mjs`; to allow
   more, raise `span 5` on `.membership-card` in `frontend/app/globals.css`, then the test's limit.
6. Keep `prices.sample.json` in the same shape. Its current numbers are the unconfirmed
   observations recorded in Figma on 2026-10-12, displayed only in labelled previews.
   They are not client approval and must not be copied into production without confirmation.
   They show only if `confirmedWithClient` is set back to `null` (ADR-013).

## Update Home and shared details

Edit `frontend/content/site.json` for the address, separate access/viewing hours, the
Contact page's phone and enquiry email (null until confirmed; hidden in production), shared
Join destination, navigation, approved social links, Home's introductory/benefit copy,
About's `about.story`, and the `coaches` list shown on Home and About: each coach's `name`,
`bio` and `photo` (`src` and `alt`, sized like the other 1600×1067 photos). Coaches appear in list
order, and on wide screens every second photo sits on the right.
Each Home benefit has a `photo` path under `public/images/`; the build fails if the photo file is missing.
Use only the current gym's confirmed external destinations. The Instagram link in `outboundLinks`
drives the "Message us on Instagram" buttons on Contact and in every footer
(`frontend/components/InstagramButton.tsx`). It is the only outbound link the site shows (GS-39): an
entry for another service appears nowhere until a component uses it.
The "What our lifters say" slides come from `home.testimonials`: each has a reviewer's `name` and a
`quote` copied word for word from their Google review, without quote marks. Use one or two sentences,
up to about 140 characters. While `quote` is null the slide shows a labelled gap. Keep one entry for
each `homeMembers` photo, in the same order, and pick photos where nobody can be recognised, so no
one takes the person pictured for the reviewer. The slides show in preview only, until the reviewers
agree (`docs/meetings/2026-12-18-google-reviews.md`); `frontend/app/page.tsx` holds that check.
`home.reviewsUrl` is the "Read all our Google reviews" link under them. Copy it whole from the
Reviews tab on Google Maps and open it to check: a shortened one opens a blank place.
The map on Home and Contact is a Google Maps embed built from `name` and `address`. The supplied Figma logo is stored locally in
`frontend/public/images/brand/` and is on the live site; the current owner's right to use it is still
TODO(confirm).

## Update the privacy policy or the terms

Edit `frontend/content/privacy.html` (shown at `/privacy/`) or `frontend/content/terms.html` (`/terms/`).
Both are plain HTML. **The wording is the gym's:** change it only when the gym sends new wording, and
record that in `docs/meetings/`. Write `{email}` for the gym's address; the build fills it in from
`site.json`. Clause numbers are typed into the headings, so renumber by hand if a clause is added.
If the site starts using a new outside service (an embed, analytics, a form), ask the gym to add it to
the policy's table first.

## Swap a photo or the hero video

`frontend/content/photos.json` says which file each slot uses: the Home hero video and its
poster, Home's Train together photo, Home's five member-testimonial photos (`homeMembers`), About's
story photo, About's What we offer cards (`aboutOffers`), the About gallery, the Events hero
(`eventsHero`), and the Contact header (`contactHero`, 1600×800, shown under a dark overlay). Coach portraits live with each coach in `site.json` `coaches`. Every photo
needs `alt` text describing what is visible; the hero video is decorative, so it has none.
The build fails if a file is missing, its path's case differs from the file, or alt text is empty.

1. Use only photos the client has approved, with permission for anyone in them. Leave out
   anything showing a number plate. Give each slot its own shot: a different crop of a photo
   already on the site still reads as a repeat. `npm test` fails if one file fills two slots.
2. Resize before adding, as JPEG:
   - 1920×1280 for the full-width Train together and About story photos, under 250 KB each;
   - 1600×800 for the member photos (`homeMembers`) and the Events and Contact headers; pick a sharp
     header photo with little detail on the left, where the text sits;
   - 1200×800 for the About gallery;
   - 800×1200 for the Why GS Gym cards and 800×1000 for What we offer (portrait).
     For a whole lift, use a 1200×900 landscape with the lifter near the middle: these cards are
     wide from 600px, and phones show only the middle of the photo.
3. Remove location data. Keep the photographer's copyright (`qbkl.media` for the
   2026-11-09 album).
4. Put the file in `frontend/public/images/gym/` and point the slot at it.

The link preview photo, shown when someone shares a page, is a 1200×630 crop of About's story photo,
`gym-floor-banners.jpg`, framed to leave out the large getstrength.com sign. The gym's logo,
`frontend/public/images/brand/getstrength-primary.png`, sits top left on a dark fade, over a banner logo
that a rack half hides. It isn't a slot on the site, so it may repeat a photo.
To change it, replace both files named in the table above and keep it under 300 KB.
Every page shares it; the title and description are the page's own.

The site icon is the shield from the gym's logo, on the header's charcoal. To change it, replace both
files named in the table above and keep their names. `favicon.ico` holds 16, 32, 48 and 96 px versions
with a narrow margin, so the shield is clear on a browser tab; `icon.png` is 512×512. Save the `.ico`
sizes as PNGs with an alpha channel (RGBA), or the build fails. Browsers keep an old icon for a while,
and Google shows a new one only after it visits the site again, which can take days or weeks.

The hero video lives in `frontend/public/videos/`; keep it short, muted-friendly and about
5 MB or less, with a matching still frame as its `poster`.

## Add or change an event

Edit `frontend/content/events.json`. Copy competitions from the Auckland Powerlifting
Association calendar (<https://www.sporty.co.nz/aucklandpowerlifting/events-calendar>, brief Q17),
and add gym events only when the gym gives them to us. An empty list is fine and shows
"Nothing on the calendar yet". The order in the file doesn't
matter: the page sorts by date. Past events stay listed under "Past events", so delete old
ones whenever the list gets long.

```json
{
  "id": "auckland-cup-2027",
  "title": "Auckland Cup 2027",
  "type": "competition",
  "start": "2027-11-27",
  "end": "2027-11-28",
  "venue": "Venue name",
  "address": "Street, suburb, Auckland",
  "organiser": "Auckland Powerlifting Association",
  "entriesOpen": "2027-10-16",
  "entriesClose": "2027-11-06",
  "entryUrl": "https://organiser.example/enter",
  "note": "One or two sentences for visitors."
}
```

- **Required:** `id` (lower-case words joined by hyphens, unique), `title`, `type`
  (`"competition"` or `"gym"`), `start`, `venue`, `organiser`.
- **Optional** (leave out or `null`): `end` (defaults to `start`), `time`
  (e.g. `"9:00am – 1:00pm"`), `address` (needed for Get directions), `note`.
- **Competitions only:** `entriesOpen` and `entriesClose`, both or neither, in the order
  open ≤ close ≤ start. `entryUrl` (https) needs them; the Enter button shows only while
  entries are open.
- Dates are `YYYY-MM-DD` in Auckland time. **Never add a status:** the page works out
  "Entries open", "Entries closed", "Completed" and the rest from the dates every time it loads,
  so nothing goes stale between deploys.
- Each event's "Add to calendar" file (`public/events/<id>.ics`) is written automatically before
  `npm run dev` and `npm run build` by `frontend/scripts/write-ics.mjs`. Don't edit or commit them.

## Confirm prices with the gym

The gym confirmed the current prices on 2026-12-14 (GS-46). Every price change needs its own
confirmation **in writing** before it goes live. Once you have it, enter the new prices and set
`"confirmedWithClient": "YYYY-MM-DD"` to the date they confirmed. Never set the date just to get
a build through. Keep the client's written confirmation with the project records, **not in this
repo**, which is public.

The build's price check (the launch check in ADR-006) stops a production build only while
`confirmedWithClient` in `prices.json` is `null`:

```
content/prices.json: prices not confirmed with the client. "confirmedWithClient" is null ...
```

It has a date now, so the check won't notice a price that changed without a new date. Look for that
in review.

## Check it locally

```sh
docker compose up                                  # http://localhost:3000/
docker compose run --rm frontend npm run lint
docker compose run --rm frontend npm test
docker compose run --rm frontend npm run build     # preview build into frontend/out/
docker compose run --rm frontend npm run check:links   # every link in the build resolves
```

GitHub runs these checks on every pull request (the **Checks** workflow), plus a production-mode
build that fails if any preview-only text ("preview only", "awaiting confirmation", "[confirm]")
would reach the live site.

Invalid content fails the build with the file and field, for example:

```
content/prices.json: "confirmedWithClient" must be null or YYYY-MM-DD
```

Clean up afterwards with `docker compose run --rm frontend rm -rf out`.

## Branch, PR, review, merge

1. Branch from `main`: `content/<short-description>`, e.g. `content/price-change-2026-11`.
2. Commit the content and image files.
3. Open a PR. Summarise what the client asked for and when. **Don't paste their email or
   contact details**: the repo and its PRs are public.
4. One approval is required (`main` is protected). The reviewer checks the preview build and
   that the wording matches what the client sent.
5. Merge.

## Deploy

ADR-007 sets the deploy path: build, upload `frontend/out/` to S3, invalidate CloudFront.
The **preview** site deploys automatically (ADR-008). The **live** site deploys through a workflow
that someone starts and a reviewer approves (ADR-010).

### Preview: automatic on merge

How it works: when a PR that changes anything under `frontend/` merges to `main`, the GitHub
Actions workflow `.github/workflows/deploy-preview.yml` ("Deploy preview") runs. Its **test** job
runs the tests the merge needs first (ADR-014), choosing them by comparing with the last commit
it deployed; its summary shows what it chose and why. If the tests fail, nothing uploads and the
preview keeps the last good build. Then its **deploy** job makes a plain preview build (no
`SITE_ENV`, so sample events and placeholders show), uploads `frontend/out/` to the preview
bucket with `--delete`, and invalidates the preview CloudFront distribution.
The upload tells browsers to keep fingerprinted files under `_next/static/` for a year and to
re-check everything else on each visit.
AWS access is a short-lived OIDC session, for the deploy job only, from a role that trusts `main`
only; there are no AWS keys anywhere. Docs-only merges don't deploy. Deploys never overlap: a
second merge waits for the first to finish.

Check it: GitHub → **Actions** → **Deploy preview** → the latest run should be green, with
**test** then **deploy**. Then open the preview address (TODO(confirm): where the preview address
is kept; not in this repo).

**If the test job fails:** the run's log and summary name the failing test. Fix it in a new PR.
The next merge is compared with the last commit that deployed, so it runs the tests for both
changes. Deploy production refuses the failed commit, because it has no green run.

**Re-run it with the manual button:** Actions → **Deploy preview** → **Run workflow** → branch
`main` → **Run workflow**. This runs every test, then deploys the current `main`. Use it after a
failure such as Google Fonts being unreachable (the build downloads the Inter font). Runs started
from any other branch are skipped. Avoid **Re-run jobs** on an *old* run: it redeploys that old
commit, and the next merge silently replaces it.

**Roll back:** revert the bad PR on GitHub (the PR's **Revert** button), get the revert PR
approved, and merge it. The workflow redeploys the previous state, and `--delete` removes any
files the bad change added. There is no other "previous version" to restore.

**Manual fallback** if Actions is unavailable. Needs the AWS CLI on your machine and AWS
credentials for the preview bucket and distribution; how a person gets those (the deploy role
trusts GitHub only): TODO(confirm). Run from the repo root on an up-to-date `main`:

```sh
docker compose run --rm frontend rm -rf out                 # start from a clean out/
docker compose run --rm frontend npm run build              # preview build into frontend/out/
aws s3 sync frontend/out/ s3://<preview-bucket-name> --delete
aws cloudfront create-invalidation --distribution-id <preview-distribution-id> --paths "/*"
```

Replace the `<...>` placeholders with the values from the GitHub repository settings
(variable `PREVIEW_BUCKET`, secret `CLOUDFRONT_DISTRIBUTION_ID`; TODO(confirm) where the team
keeps a readable copy, since GitHub secrets can't be viewed). **Never commit the real values**:
the repo is public.

### Live site: the production workflow

`.github/workflows/deploy-production.yml` ("Deploy production", ADR-010) deploys one commit to the
live site. It never runs on a merge.

1. Pick a commit on `main` with a green **Deploy preview** run, and get its full 40-character SHA
   (`git rev-parse <short-sha>`). The first deploy was `2a08c83`, on 2026-12-16. A docs-only commit has no preview
   run: use the last commit that has one, or run **Deploy preview** by hand first.
2. GitHub → **Actions** → **Deploy production** → **Run workflow** → branch `main` → paste the full
   SHA → **Run workflow**.
3. The **test** job runs the commit's full test suite first (ADR-014): the static checks, every
   unit and component test with the coverage thresholds, and every end-to-end test. Nobody is asked to approve until it passes.
   If it fails, nothing deploys: fix the problem on `main` and start again.
4. A **different** reviewer opens the run, checks the commit and the test counts in its summary,
   and approves it. The reviewers are Desmond, Kevin and Johnson; nobody can approve a run they
   started.
5. When the run is green, run the launch checks in `docs/maintenance/domain-and-dns.md`, then email
   the client that the change is live.

**One deploy at a time.** A second run waits for the first. GitHub keeps only one waiting run, so a
third run cancels the second: check the **Actions** tab before starting another.

**Roll back:** run the workflow again with the full SHA of the last good commit. It must have the
test suite (`.github/actions/test-suite`, added by GS-58), because the test job runs that commit's
own tests. The oldest commit that has it is `50d781b` (the PR #66 merge); for anything older the
job fails and names that commit (ADR-014; this replaces ADR-010's floor, `b4d3f2a`). Then revert
the bad change on `main`, or the next deploy brings it back.

### Live site: manual fallback

**Use this only when the production workflow is unavailable.** Before you start:

- **Only Desmond and Johnson may run it.** Post on GS-43 before starting, and again once the launch
  checks pass.
- **Only deploy a commit that has already deployed to preview** (a green **Deploy preview** run
  for that commit), and nothing older than the rollback floor, `50d781b` (the first commit on
  `main` with `.github/actions/test-suite`, ADR-014).
- **A production build fails while `confirmedWithClient` is `null`.** Prices were confirmed
  2026-12-14 (GS-46).
- Sign in with IAM Identity Center (SSO), never access keys. The profile is
  `getstrength-production`; set it up once with `aws configure sso`.
- `$PROD_BUCKET` and `$PROD_DISTRIBUTION_ID` are placeholders: export them in your shell only.
  **Never commit the real values**: the repo is public.

1. Run the full test suite on your own machine, the one the workflow's **test** job would have
   run, from `frontend/`, at the commit to deploy. Use your machine, not the dev container: the
   Alpine container cannot run the end-to-end browser. Stop if anything fails.

   ```sh
   npm ci && npm run lint && npm run test:coverage
   SITE_ENV=production SITE_URL=https://example.test npm run build
   SITE_ENV=production SITE_URL=https://example.test npm run check:seo
   SITE_ENV=production SITE_URL=https://example.test npm run check:links
   npx playwright install chromium && npm run test:e2e
   ```

2. From an up-to-date `main`, checked out at the commit to deploy, make a production build and
   check its `robots.txt`, sitemap, canonical URLs, page structure and links:

   ```sh
   docker compose run --rm -e SITE_ENV=production -e SITE_URL=https://getstrengthgym.co.nz frontend npm run build
   docker compose run --rm -e SITE_ENV=production -e SITE_URL=https://getstrengthgym.co.nz frontend npm run check:seo
   docker compose run --rm -e SITE_ENV=production -e SITE_URL=https://getstrengthgym.co.nz frontend npm run check:links
   ```

3. Sign in, refuse a preview build, then upload and **invalidate CloudFront** (without the
   invalidation, visitors keep seeing the old pages). If the build is a preview build, the
   guard prints "refusing" and skips both the uploads and the invalidation; the `if` keeps a
   pasted terminal open, where a bare `exit 1` would close it. The three passes and their
   `Cache-Control` headers mirror `.github/workflows/deploy-preview.yml`, run from
   `frontend/` as it does. First run the three `aws s3 sync` lines on their own with
   `--dryrun` added, and read what they would change; not the whole block, which would also
   invalidate.

   ```sh
   export AWS_PROFILE=getstrength-production
   export AWS_REGION=ap-southeast-2
   aws sso login
   cd frontend
   if grep -rqi "preview only" out; then
     echo "refusing: this looks like a preview build"
   else
     aws s3 sync out/_next/static/ "s3://$PROD_BUCKET/_next/static/" --cache-control "public,max-age=31536000,immutable"
     aws s3 sync out/ "s3://$PROD_BUCKET" --delete --exclude "_next/static/*" --cache-control "public,max-age=0,s-maxage=86400,must-revalidate"
     aws s3 sync out/_next/static/ "s3://$PROD_BUCKET/_next/static/" --delete --cache-control "public,max-age=31536000,immutable"
     aws cloudfront create-invalidation --distribution-id "$PROD_DISTRIBUTION_ID" --paths "/*"
   fi
   ```

4. Run the launch checks in `docs/maintenance/domain-and-dns.md`, post the result on GS-43, then
   email the client that the change is live.

## How page URLs work on AWS

- Pages export as `<page>/index.html` (`trailingSlash: true`), e.g. `about/index.html`. The
  S3 bucket is private behind OAC and doesn't resolve directory indexes, so `/about/` works
  only because of the **GS-16 CloudFront Function**, which maps `/x/` to `/x/index.html` (ADR-007).
- The function's code is `frontend/cloudfront/viewer-request.js`. Test it with
  `docker compose run --rm frontend npx vitest run cloudfront/`.
- A page that doesn't exist has no object in S3, S3 returns 403, and CloudFront's
  **403 → `/404.html`** mapping shows the 404 page (ADR-007). Since the blog was removed,
  `/blog/` is one of these.
