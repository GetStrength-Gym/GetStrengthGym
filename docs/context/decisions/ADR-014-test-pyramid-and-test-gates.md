# ADR-014: Test pyramid, change-based test selection and test gates on both deploys

- **Status:** accepted, 2026-12-26, decided by Johnson
  (`docs/meetings/2026-12-26-adr-014-accepted.md` D1), after Deploy production run #3 passed the
  full suite on `4e21ccf`. Proposed 2026-12-16.
- **Date:** 2026-12-16
- **Deciders:** Johnson Zhang (lead), with the development team
- **Source:** GS-58; `docs/meetings/2026-12-16-test-pyramid-request.md`; Duet Bot's plan
  (`test-pyramid-plan.md`, attached to Johnson's Discord request of 2026-12-16, surveyed at
  `a14551a`). Related: GS-57 (Desmond), ADR-007, ADR-008, ADR-010.
- **Answers 2026-12-16:** Q1 to Q4 were answered in the GS-58 build session
  (`docs/meetings/2026-12-16-test-pyramid-request.md`, D5 to D8). The text below follows them.
  Johnson confirmed on 2026-12-26 that they are Johnson's
  (`docs/meetings/2026-12-26-test-pyramid-first-answers.md`).
- **Answers 2026-12-17:** Q5, Q6, Q8 and Q10, in the same session
  (`docs/meetings/2026-12-17-test-pyramid-answers.md`, D1 to D4). Johnson confirmed on
  2026-12-26 that they are Johnson's.
- **Supersedes one sentence of ADR-010:** the rollback floor ("It must be `b4d3f2a` … or later"),
  because Q3 was answered "raise it". ADR-008 and ADR-010 have dated notes. Their decisions are
  not edited.

## Context

**Tests today** (checked on `f9b6e72`, the PR #57 merge):
- Three scripts, chained by `npm test` and run with plain `node`:
  `frontend/lib/content.test.mjs`, `frontend/cloudfront/viewer-request.test.mjs` and
  `frontend/scripts/check-seo.test.mjs`. They hold 129 `assert` call sites (128 when the plan
  was written; PR #57 added one), all at unit level.
- Each script stops at its first failing assertion, so one failure hides the rest, and the log
  shows no result per case.
- No component or end-to-end tests. No Vitest, Jest, Playwright or Cypress in the lockfile.
- Lint, the type-check inside `next build`, content validation at build time and
  `npm run check:seo` all run. A lint warning does not fail the run.

**Where they run:**

| Workflow | Runs | Gates |
|---|---|---|
| Checks, job `frontend` (every PR, push to main) | lint, `npm test`, preview build, `check:seo` | merging. Branch protection requires `frontend` by name and one approval, with `strict: false`, so a branch need not be up to date |
| Deploy preview (push to main touching `frontend/**` or the workflow; manual) | preview build, `check:seo`, upload | nothing. It runs beside Checks and never waits for it. The whole workflow has `id-token: write` |
| Deploy production (manual, full SHA) | `verify` (on main, has a successful Deploy preview run) → approval → production build, `check:seo`, ADR-007 guard, upload | the live site |

Production never sees a test result. `verify` asks for a successful Deploy preview run, which
runs no tests. Because of `strict: false`, the merge result on main is tested only by Checks on
push, and nothing reads that result. **A commit that is red on main can reach production today.**

**Constraints:**
- Any web developer must be able to take the project over, so the tools must be standard and
  common (CLAUDE.md).
- The repo is public, so standard runner minutes are free and the budget is wall-clock time.
  No test may contain a real domain, account ID or bucket name.
- Third-party actions are pinned to commit SHAs (ADR-008). Each new action is one more to pin
  and trust.
- `next build` type-checks the TypeScript project, whose `tsconfig.json` includes every `.ts`,
  `.tsx` and `.mts` file. `.mjs` and `.jsx` files are outside it.
- The dev container is `node:22-alpine`. Playwright's browsers do not run on Alpine.
- The preview `deploy` job must not use a GitHub environment (ADR-008). The production
  `deploy` job keeps its build, `check:seo` and the "preview only" guard (ADR-007, ADR-010).
- Duet Bot measured these on `a14551a`: `npm ci` 8 s, `npm test` 1.1 s, lint 3.4 s, preview
  build 7 s, production build 4 s. In Actions, Checks takes 25 to 40 s and Deploy preview about
  35 s.

## Options considered

### 1. How much runs on each change

**A. Always the full suite.** Nothing to maintain and no dependency to miss, and coverage
thresholds apply to every PR. But every PR pays for the browser install and the end-to-end
run, docs-only PRs included.

**B. Change-based selection for every layer, falling back to the full suite**, as the plan
proposed. Docs-only PRs pass in seconds. Content PRs run Vitest, the static checks and only the
end-to-end specs their files map to. The cost is a map to keep current. A dependency the map
misses reaches the preview, and only the full production run catches it. Any path the map does
not know runs the full suite, so a new file is safe by default; a known file mapped to too few
specs is the remaining risk.

**C. Selection, but always run all of Vitest and select only end-to-end (chosen**, Q1
answered 2026-12-16). Docs-only PRs still pass in seconds and end-to-end is still selected,
which is where the time goes. Vitest takes seconds, so selecting it would save little, and
running all of it keeps the coverage thresholds meaningful on every PR. The selector also gets
simpler: it never has to guess which tests import a changed file.

At today's size, selection saves about a minute per PR (the plan's estimate), mostly the
browser install. The saving grows with the end-to-end suite.

### 2. Runner for unit and component tests

**A. `node:test`.** Built into Node, so no new dependency, and it has suites, mocks and fake
timers. But Node does not transform JSX, so component tests would need a loader and a
hand-built jsdom set-up. It has no changed-file mode that follows imports, and its coverage is
behind an experimental flag in Node 22.

**B. Vitest (chosen).** One runner for unit and component tests: JSX, jsdom, fake timers,
module mocks (`next/navigation`), `--changed <ref>` following the import graph, and V8 coverage
with thresholds. The Next.js testing guide documents it. Costs: a devDependency tree to keep
updated (a Dependabot group), and it must use the process-based pool (`forks`), because the
content tests call `process.chdir`, which worker threads cannot.

**C. Jest.** Needs a transform (Babel or SWC) set up for TSX, and its ES module support is
still behind a Node flag. No advantage over Vitest here. Not added.

### 3. Browser tests

**A. Playwright (chosen).** Viewports as projects, request blocking, a controllable clock,
and a Chromium-only install through `npx`. Parallel runs are free and need no account. Costs:
about a minute of browser download per CI run, and it cannot run in the Alpine container.

**B. Cypress.** A good interactive runner, but parallel runs across machines are a feature of
its paid cloud service, and it downloads its own Electron-based app. Nothing here needs what
it adds.

### 4. Production: build once, or test one build and deploy another

**A. Build once.** The test job builds with the real `SITE_URL`, tests it, and hands the same
`out/` to `deploy`, so the tested files are the uploaded files. But the real `SITE_URL` is a
`production` environment variable, so the test job would need `environment: production`. The
approval would then come before the tests, and test code would see the environment's secrets.
Passing `out/` between jobs also needs the artifact actions, which this ADR does not add, and
`deploy` would upload files made by a job that ran every test dependency.

**B. Test a production-mode build with a placeholder origin, and let `deploy` rebuild
(chosen).** The test job builds with `SITE_ENV=production` and `https://example.test`, with no
environment and no secrets. `deploy` keeps its own build with the real `SITE_URL`, its
`check:seo` and the guard, unchanged. Both builds come from the same SHA and lockfile and differ
only in URLs derived from `SITE_URL`, which `deploy`'s `check:seo` checks. Costs: two builds per
deploy (seconds each), and two Google Fonts fetches, so an outage can fail either (ADR-008).

## Decision

**D1. Layers and tools.** Each behaviour is tested once, at the lowest layer that can see it.

| Layer | Tools | Target | Runs on a PR or merge |
|---|---|---|---|
| Static checks (not counted) | ESLint with zero warnings; `next build` in preview and in production mode with `https://example.test`; content validation; `check:seo`, extended with page structure (one H1, a unique non-empty title, a meta description, `lang="en-NZ"`, `alt` on every image, `title` on every iframe) and with no preview markers in a production-mode build; internal links (GS-57) | ~15 rules | always, for any site change |
| Unit | Vitest (node environment) | ~180 | always, for any site change |
| Component | Vitest, jsdom, Testing Library, `@vitejs/plugin-react` | ~45 | always, for any site change |
| End-to-end | Playwright (Chromium; phone 375×812, desktop 1280×800), axe-core | ~16 | mapped specs |

Every full run, and every production deploy, runs all of it. All are devDependencies.
`axe-core` is already installed through `eslint-plugin-jsx-a11y` and is declared directly. No
static-server package, Jest, browser grid or visual snapshot service. No new GitHub Actions:
steps use `npm`, `npx` and `gh`. A Dependabot group keeps `vitest` and `@vitest/*` together.

**D2. Tests and test configs are `.mjs` or `.jsx`**, outside the TypeScript project, so a test
cannot fail a deploy build's type-check.

**D3. Selection.** A small selector in `frontend/scripts/`, one table with its own unit tests,
picks one of:
- **none:** every changed file is documentation or tooling outside the site: `docs/**`, root
  `*.md`, `LICENSE`, root `scripts/**`, `.github/dependabot.yml`, `docker-compose.yml`,
  `frontend/Dockerfile`, `frontend/.dockerignore` or `.env.example`. The job passes and says why.
- **full:** there is no usable base, or the selector fails; a shared file changed
  (`frontend/package.json`, the lockfile, `next.config.ts`, `tsconfig.json`, the ESLint and
  PostCSS configs, the Vitest or Playwright config and set-up, the end-to-end helpers and server,
  the selector, `.github/workflows/**`, `.github/actions/**`, `.gitattributes`); or a changed path
  matches no rule.
- **affected:** the static checks, all of Vitest, and the end-to-end specs mapped to the
  changed files.

On a PR the base is the first parent of the merge commit GitHub tests. The selector writes its
decision, the rules that matched and the suites it skipped to the job summary.

**D4. One required job, named `frontend`,** in Checks, and no workflow `paths` filter. A
workflow skipped by a path filter leaves a required check pending; a skipped step does not.

**D5. Preview gate.** Deploy preview gets a `test` job, and `deploy` needs it. Its base is the
head SHA of the last successful Deploy preview run on main, not the push's `before` SHA: GitHub
keeps one waiting run, so a run that a newer one replaces would never test its commits.
Permissions move to job level. `test` gets `contents: read` and `actions: read`; only `deploy`
keeps `id-token: write`. `deploy` is otherwise unchanged and still has no `environment:`
(ADR-008). A failed `test` leaves its SHA without a successful Deploy preview run, so ADR-010's
`verify` keeps it out of production. A manual Deploy preview run tests the full suite.

**D6. Production gate.** Deploy production gets a `test` job after `verify` and before
`deploy`. It checks out the exact SHA and runs the full suite, with `contents: read` only, no
OIDC and no `environment:`. `deploy` needs `verify` and `test`, so the reviewers are asked only
once the suite is green, and the run summary shows the count per layer first. `deploy` stays as
ADR-010 describes it. A runbook step covers running the full suite on the host before the manual
fallback.

**D7. End-to-end tests run offline on a production-mode build** (`SITE_ENV=production`,
`https://example.test`). A small Node `http` server serves it, reusing
`frontend/cloudfront/viewer-request.js` for routing and serving `404.html` with status 404, as
CloudFront does (ADR-007). Third-party requests are blocked and the browser clock is pinned. In
CI each test gets one retry, flaky tests are reported, and a stray `test.only` fails the run.

**D8. Coverage thresholds** (V8) on `lib/**` and `components/**`, enforced whenever all of
Vitest runs, which is every site change (D3). Proposed start: 90% of lines and branches for `lib/**`, 80% for `components/**` (open: Q7).
Enforced at these numbers from PR 7, at Duet Bot's review on 2026-12-16; Q7 can still change them.

**D9. Rollback floor.** Deploy production runs the tests of the SHA it deploys, and a SHA from
before the full suite has none to run. The floor moves from `b4d3f2a` to the first commit on
`main` with the full suite, **`50d781b`** (the PR #66 merge), and `test` fails with a message
naming it (Q3, answered 2026-12-16).

**D10. Checks' push-to-main trigger is removed** once D5 is in place, because Deploy preview's
`test` job then tests every site merge. The README's Checks badge changes with it (Q2,
answered 2026-12-16).

**D11. One local composite action** in `.github/actions/` holds the shared steps, and all
three workflows use it, so they cannot drift apart. Job names stay as they are.

### Rollout
Ten PRs, in this order. Each has a GS key in its title, changes under ~400 lines (lockfile
excluded), and is reviewed before the next opens.

1. The minutes and this ADR (proposed).
2. Vitest. The three scripts become named tests with every assertion kept; README, CONTRIBUTING
   and the Dependabot group.
3. Unit tests for the gaps the plan lists (~70).
4. The static checks in D1, taking over GS-57 (Q4, answered 2026-12-16).
5. Component tests (split into 5a and 5b if over 400 lines).
6. Playwright, the local server and axe (D7).
7. The production gate (D6, D9, D11).
8. The selector (D3), used by Checks.
9. The preview gate (D5) and D10.
10. Accept this ADR, add dated notes to ADR-008 and ADR-010, and a last pass over the docs.

## Consequences

**Makes easy**
- Production deploys only a SHA whose full suite passed on that SHA, and the approvers see the
  counts before they approve.
- The preview uploads only after the affected suites pass.
- Test results show per test, instead of stopping at the first failure.
- Phone layout, the Join links, keyboard use and axe's WCAG rules are checked on every full run.
- Docs-only PRs get faster.

**Makes hard / accepted costs**
- **The selection map must be kept current.** A miss reaches the preview and is caught only at
  the production run. Falling back to the full suite limits this, and Dependabot's weekly npm PRs
  and manual Deploy preview runs are full runs.
- **Slower deploys.** The preview updates about 2 to 3 min after a merge instead of about 35 s.
  Production asks for approval after up to 6 min instead of about 10 s. The first run took
  6 min 29 s, 4 min 13 s of it one slow download of Ubuntu packages for Chromium.
- **More outside services at deploy time.** Playwright's browser download joins npm and Google
  Fonts. An outage blocks a deploy until it is re-run, or until the manual fallback runs the
  suite on the host.
- **The rollback floor rises** (D9), so an emergency rollback to an older SHA is refused.
- **The tested build and the uploaded build differ in `SITE_URL`** (option 4B).
- **Branch protection requires `frontend` by name.** Renaming or splitting the job blocks every
  PR until an admin changes it.
- **Supply chain.** The new devDependencies are installed, though not run, in the two jobs that
  can sign in to AWS. From PR 7 both jobs install with npm install scripts turned off
  (`npm ci --ignore-scripts`); both builds pass that way.
- **No pinned live values** (Q8). A content PR edits only the data file. The tests check that
  the live phone and email are well formed, not what they are, so a wrong but well-formed value
  is caught only in review.
- **Time-dependent content.** Every sample event is in the past after 2027-02-20, so tests pin
  their clocks.
- **End-to-end tests cannot run in the Alpine dev container.** Developers run them on the host,
  with Chromium installed once (Q6).
- **Duet Bot's review stage 1b** accepts "end-to-end not selected" for a PR whose changed files
  select no spec, because the production run tests it in full (Q5). Its REVIEW.md is outside this
  repository and changes there.

## Open items

| # | Question | Answer, or the plan's recommendation | Blocks |
|---|---|---|---|
| Q1 | Select unit and component tests too, or always run all of Vitest and select only end-to-end? | **answered 2026-12-16:** always run all of Vitest; select only end-to-end | nothing now |
| Q2 | Remove Checks' push-to-main trigger? | **answered 2026-12-16:** yes | nothing now |
| Q3 | Raise the rollback floor to the first commit with the full suite, or let older SHAs deploy with today's checks and a warning? | **answered 2026-12-16:** raise it | nothing now |
| Q4 | GS-57 (Desmond): fold it into PR 4, or land it first? | **answered 2026-12-16:** fold it into PR 4 | nothing now |
| Q5 | Should Duet Bot accept "end-to-end not selected", plus the production full run, for PRs that change no UI? | **answered 2026-12-17:** yes | nothing now |
| Q6 | Run end-to-end tests locally on the host only, or as a compose service on the official Playwright image? | **answered 2026-12-17:** on the host only | nothing now |
| Q7 | Are 90% (`lib/**`) and 80% (`components/**`) the right coverage thresholds? | as proposed; enforced at these numbers from PR 7 | changing the numbers |
| Q8 | Keep the pinned live values in the content tests, or only the validation tests? | **answered 2026-12-17:** only validation, plus format checks for the live phone and email | nothing now |
| Q9 | A weekly scheduled full run? | not yet | nothing |
| Q10 | Keep the end-to-end exception to axe's `label-content-name-mismatch` rule for the calendar days, or change their accessible names? A day showed "28" and the event title, and its name was "Sat 28 November 2026: <title>". A name that only starts with "28 <title>" still fails, because axe reads the visible text as "28<title>" with no space. | **answered 2026-12-17:** change the names, as Desmond found (review on #65): "28 Auckland Cup 2026, Sat 28 November 2026", with a space after the number and after the title in the chip. The exception is removed | nothing now |

## Revisit if
- The full suite takes more than 10 min → trim it, or split it into parallel jobs (which needs a
  branch protection change).
- A selection miss reaches the preview more than once → widen the map, or run everything always
  (option 1A).
- The repo becomes private → runner minutes cost money; recheck the budget.
- The site gains async Server Components → Vitest cannot render them; cover them end to end.
- Playwright supports Alpine, or the dev container moves off Alpine → run end-to-end tests in
  the container.
- A paid service or a new GitHub Action is proposed → new ADR.
