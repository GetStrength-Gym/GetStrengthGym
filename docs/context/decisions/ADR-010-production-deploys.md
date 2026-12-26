# ADR-010: Production deploys — a fresh distribution, a manual approved workflow

- **Status:** accepted — 2026-12-16, decided by Johnson
  (`docs/meetings/2026-12-16-production-deploy-followups.md` D1). Proposed 2026-12-13.
- **Date:** 2026-12-13
- **Deciders:** Johnson Zhang (lead), with the development team
- **Source:** GS-43, GS-50; `docs/meetings/2026-12-15-production-deploy-decisions.md`.
  Answers the "Out of scope: production" section of
  `ADR-008-auto-deploy-preview.md` and the "production deploy mechanism" open item in
  `ADR-009-cloudflare-dns-getstrengthgym-co-nz.md`. Related: GS-33, GS-46, GS-50. Its WAF
  part is `ADR-011-shared-waf-web-acl.md`.
- **Note 2026-12-14:** prices are confirmed (GS-46,
  `docs/meetings/2026-12-14-price-and-running-cost-confirmation.md`), so the price check no
  longer stops a production build. The "Until prices are confirmed" section below is history.
- **Note 2026-12-15:** the workflow is built (PR #53) and Johnson has answered this ADR's open
  items (`docs/meetings/2026-12-15-production-deploy-decisions.md`). The text below is updated
  to match.
- **Note 2026-12-16:** the first production deploy ran on 2026-12-16: Deploy production run #1,
  commit `2a08c83`, approved by Johnson. It assumed the production role through OIDC and uploaded,
  so the sign-in and permissions are tested
  (`docs/meetings/2026-12-16-production-deploy-followups.md` D2). Lines below that put the first
  run in the future, or say production serves only a placeholder page, are history.
- **Note 2026-12-26:** ADR-014 is accepted and changes two things here. A `test` job runs the full
  suite on the exact commit between `verify` and the approval, with no environment and no AWS
  access. The **rollback floor** under "Rollback" below, `b4d3f2a`, is superseded: it is now
  **`50d781b`** (the PR #66 merge), the first commit on `main` with the test suite. The approval,
  the role, the "preview only" guard and the upload are unchanged.

## Context
The preview has deployed automatically since ADR-008. The live site has a production bucket
and distribution serving only a placeholder page. It has no custom domain, certificate or real
content yet. The manual commands for a production upload and invalidation now live in
`docs/maintenance/content-changes.md` ("Live site: manual fallback"). ADR-008 set what a production pipeline needs
before it can exist: its own workflow and ADR, a deliberate trigger with a required approval,
`SITE_ENV=production`, ADR-007's "preview only" guard, and a separate role that can reach only
production.

Constraints that apply:
- The repo is **public**. No account ID, ARN, distribution ID, bucket name, CloudFront address
  or web ACL name or ID may be committed (ADR-008, `docs/maintenance/domain-and-dns.md`).
- **There is no infrastructure-as-code.** The preview was built by hand in the AWS console.
- A production build fails while `confirmedWithClient` in `prices.json` is `null` (ADR-006,
  GS-46). The client confirmed prices on 2026-12-14.
- The preview job authenticates with an OIDC subject of `...:ref:refs/heads/main` and **must not
  use a GitHub environment** (ADR-008, Security): an environment changes the token's subject and
  the preview role's trust policy would stop matching.
- The client's agreement to AWS running costs (ADR-004) was reported on 2026-12-14
  (`docs/meetings/2026-12-14-price-and-running-cost-confirmation.md`). Details TODO(confirm):
  whether a monthly figure was agreed.

## Options considered

### Option A — Deploy production on every merge to `main` — rejected
What ADR-008 does for the preview. Every merged PR would go live within minutes with review as
the only gate; for a client-visible site with real prices, ADR-008 already ruled that out
("a deliberate trigger and a required approval"). It would also fail on every merge until GS-46
is closed, because the price check stops the build.

### Option B — One shared GitHub environment and role for preview and production — rejected
Simpler to set up once. But putting the preview job in an environment breaks its OIDC trust
(ADR-008); a required reviewer on a shared environment would hold every automatic preview
deploy for approval, which is what ADR-008 removed; and one role able to reach both buckets
means a preview run could overwrite production.

### Option C — Clone the preview distribution — rejected
Quicker in the console, but it carries over what production must not have: the preview's
`x-robots-tag` response header, its alternate domain name (CloudFront refuses a name already in
use on another distribution), and the preview's CloudFront Function, so a function change could
not be tried on preview first. Creating production fresh makes every setting a deliberate choice
that this ADR records.

### Option D — Fresh distribution, manual approved workflow — chosen
Below.

## Decision

### Infrastructure: built like preview, created fresh in the console
| Piece | Setting |
|---|---|
| S3 bucket | Private, Block Public Access on, no static website hosting |
| Origin access | CloudFront **Origin Access Control**; bucket policy allows only the production distribution |
| Pricing plan | Pay-as-you-go |
| Price class | All edge locations |
| Default root object | `index.html` |
| Viewer protocol | Redirect HTTP to HTTPS |
| Allowed methods | GET, HEAD |
| Cache policy | `CachingOptimized` (AWS managed) |
| Missing pages | Custom error response **403 → `/404.html`, status 404** (ADR-007) |
| Response headers | AWS managed **`SecurityHeadersPolicy`** (below). **No `x-robots-tag`**, unlike preview. |
| WAF | Preview's existing web ACL, reused (ADR-011) |
| Custom domain, certificate | **None yet.** GS-33 (Johnson) adds `getstrengthgym.co.nz`, `www` and the ACM certificate (ADR-009). |

No real identifier from this setup goes in the repo; docs use placeholders.

### CloudFront Function: its own copy
Production gets **its own** CloudFront Function, separate from preview's: a **viewer-request**
function on the **`cloudfront-js-2.0`** runtime, as in ADR-007.
`frontend/cloudfront/viewer-request.js` is the **source of truth**; the console copies follow it.
A change is published by hand **only after its PR is reviewed and merged**: **to preview first**,
then **to production**. The console code is never edited without the repo file changing too.
Production's copy must include the `www` rule from PR #44 before GS-33 attaches the domain.

### Response headers: AWS managed `SecurityHeadersPolicy`
| Header | Value |
|---|---|
| `Strict-Transport-Security` | `max-age=31536000` (no `includeSubDomains`, no `preload`) |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `X-XSS-Protection` | `1; mode=block` |

**No `Content-Security-Policy` for now.** A full CSP risks breaking the Next.js static export,
whose pages rely on inline scripts. Adding one is a later, tested change.

### Deploy mechanism: `.github/workflows/deploy-production.yml`
Manual `workflow_dispatch` only, run from `main`, deploying **one specific commit** given as its
full 40-character SHA. Built in PR #53. The first target is `2a08c83`.

1. **`verify` job** checks that the SHA is on `main` and that a **successful
   `deploy-preview.yml` run exists for that SHA**. Preview builds without `SITE_ENV`, so that run
   proves the code builds and deploys; it does not prove the production build (the price check,
   no "preview only" labels). Steps 3 and 4 below check those.
2. **`deploy` job** runs in the protected GitHub environment **`production`**:
   - deployment branches: `main` only;
   - three required reviewers, Desmond, Kevin and Johnson, with **prevent self-review** on and
     **administrator bypass off**. One of them, other than whoever started the run, approves it.
3. It checks out the SHA and builds with **`SITE_ENV=production`**.
4. It **refuses to upload** if `out/` contains the text `preview only` (ADR-007's guard).
5. AWS access is **OIDC** for an **environment-scoped role**: its trust policy matches the
   `production` environment's subject (`...:environment:production`, in the same immutable
   subject form as ADR-008), and it can reach only the production bucket and distribution
   (`s3:ListBucket`, `s3:PutObject`, `s3:DeleteObject`, `cloudfront:CreateInvalidation`, as
   ADR-008's preview role). Its identifiers are environment secrets, never repository-wide ones:
   `PRODUCTION_AWS_ROLE_ARN`, `PRODUCTION_BUCKET` and `PRODUCTION_CLOUDFRONT_DISTRIBUTION_ID`.
6. Upload is the **same three-pass `aws s3 sync`** as preview, with the same `Cache-Control`
   headers (`_next/static/` immutable for a year; pages `max-age=0,s-maxage=86400,must-revalidate`),
   then a **`/*` invalidation**.

**Only one deploy runs at a time**, and a running one is never cancelled. GitHub keeps **one**
waiting run, so a third run cancels the second.

**Rollback:** run the workflow again with the last good SHA; it already has a successful preview
run. It must be **`b4d3f2a`** (the PR #47 merge) **or later**: older commits fail a production
build because their prices are unconfirmed.

**After any production deploy**, run the launch checks (`curl`) in
`docs/maintenance/domain-and-dns.md`.

**The preview job stays as it is and must not use a GitHub environment** (ADR-008).

**The `production` environment is set up (GS-50).** The role's OIDC sign-in and permissions are
first tested by the first real run.

### Until prices are confirmed (GS-46)
A production build fails while `prices.json` has `"confirmedWithClient": null`. Until the client
confirms prices in writing, production serves a **placeholder page**, and the first real upload
through the workflow happens **at launch**. The placeholder is a minimal `noindex` "Coming soon"
`index.html` and a `404.html`, uploaded to the production bucket **by hand** when the bucket was
created. The first workflow deploy replaces them at launch, once prices are confirmed (GS-46).

### robots.txt, sitemap and canonical URLs
Generated **at build time** from the site's domain, set in the GitHub variable **`SITE_URL`**
rather than in code or config. This answers ADR-009's open item on sitemap, `robots.txt` and
canonical URLs without committing a domain to code. Built in PR #46.

- The **`production` environment variable** holds the real domain. The **repository variable** of
  the same name holds the preview address, for the Checks and Deploy preview workflows.
- It is **required in CI and in every production build**; the build fails without it. A production
  build also refuses a `preview.` or `www.` address.
- `npm run check:seo` checks the finished build against it in all three workflows.

### Fallback
If Actions is unavailable, the exact manual commands live in `docs/maintenance/content-changes.md`
("Live site: manual fallback"): the same `SITE_ENV=production` build, "preview only" guard,
three-pass sync and `/*` invalidation as above.

- **Only Desmond and Johnson** may run them, and only when the workflow is unavailable. They post
  on GS-43 before starting, and again once the launch checks pass.
- Access is through IAM Identity Center, never access keys: the SSO profile
  **`getstrength-production`**, set up with `aws configure sso`.

## Consequences

**Makes easy**
- Every production deploy is deliberate, approved by a second person, and names the exact commit.
  The Actions log records who asked, who approved and what went out.
- Production only receives a commit that already built and deployed successfully as a preview.
  That is not a test of the production build; the build and guard in the `deploy` job are.
- The preview pipeline is untouched; its trust policy and automatic deploys keep working.
- No AWS keys anywhere. The production role reaches nothing but production.
- Security headers come from a managed policy, so nothing to maintain in code.

**Makes hard / accepted costs**
- **No infrastructure-as-code.** Both distributions are console-built and can drift. This ADR's
  settings table is the record; check production against it after any console change.
- **Two copies of the CloudFront Function** to keep in step with the repo file, by hand. Forgetting
  production after a merge leaves it on the old code; forgetting preview first skips the test.
- **Every deploy needs two people.** With prevent self-review on, whoever triggers a run cannot
  approve it, and administrator bypass is off. Desmond and Kevin can approve a run Johnson
  triggers.
- **The SHA must have a successful preview run.** `verify` rejects any other SHA.
  `deploy-preview.yml` runs on a push to `main` that changes `frontend/**` or
  `.github/workflows/deploy-preview.yml`, and on a manual `workflow_dispatch`; a docs-only commit
  gets no run. After a docs-only commit, trigger **Deploy preview** by hand on the current `main`
  to give that SHA a run, then deploy it.
- **The environment's branch rule checks the ref the workflow runs from, not the SHA input.**
  That is why `verify` checks the SHA is on `main` itself; that check must not be removed.
- **HSTS for a year.** Once the domain is attached (GS-33), browsers refuse plain HTTP to it for a
  year. Without `includeSubDomains`, `preview.getstrengthgym.co.nz` is not covered.
- **No CSP.** The site has no forms or logins yet, so the exposure is small, but a CSP is owed.
- **Running cost.** A second distribution and bucket add little; WAF is the real cost (ADR-011).
  The client's agreement was reported on 2026-12-14; details TODO(confirm), as in Context.

## Revisit if
- Infrastructure-as-code is introduced → the settings table moves into it, and this ADR points there.
- A reviewer joins or leaves the project → update the environment's reviewers.
- A CSP is tested against the static export → add it with a custom response headers policy.
- Deploys become frequent enough that the manual trigger is the bottleneck → reconsider a
  tag-triggered release (ADR-008, Option C), still behind the environment's approval.
- GitHub or AWS change how OIDC subjects are formed, or the environment is renamed → update the
  production role's trust policy, or deploys stop.
