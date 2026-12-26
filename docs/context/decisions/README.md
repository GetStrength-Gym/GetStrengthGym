# Architecture Decision Records

One file per significant decision: `ADR-001-short-slug.md`. Copy `ADR-000-template.md`.

Record a decision here when it is expensive to reverse or when someone will later ask
"why is it like this?" — stack choice, CMS vs static, hosting, booking integration,
whether to keep the existing domain/theme, design system.

Never edit an accepted ADR to change the decision. Write a new one and mark the old
`superseded by ADR-00n`.

## Index
| ADR | Title | Status |
|-----|-------|--------|
| [ADR-001](ADR-001-static-site-architecture.md) | Build a new static site; abandon the old WordPress install | accepted 2026-09-22 |
| [ADR-002](ADR-002-stack-eleventy-decap-netlify.md) | Eleventy + Markdown in Git, Decap CMS, Netlify hosting | superseded 2026-10-05 (by ADR-003, ADR-004, ADR-005) |
| [ADR-003](ADR-003-maintenance-team-editing.md) | Content changes go through our maintenance team; no in-site CMS | accepted 2026-10-05 |
| [ADR-004](ADR-004-hosting-on-aws.md) | Host on AWS; Docker is local development only | accepted 2026-10-05 |
| [ADR-005](ADR-005-nextjs-static-export.md) | Next.js with static export as the site generator | accepted 2026-10-05 |
| [ADR-006](ADR-006-content-as-files.md) | Content as files read at build time; prices in one data file | accepted 2026-10-11; blog-post parts unused since the blog was removed (2026-10-18 meeting); which prices a preview shows: see ADR-013 |
| [ADR-007](ADR-007-aws-delivery-route53-oac.md) | AWS delivery: Route 53 DNS, private S3 origin with OAC, CloudFront Function | accepted 2026-10-10; DNS part superseded by ADR-009 |
| [ADR-008](ADR-008-auto-deploy-preview.md) | Deploy the preview automatically on merge to main (GitHub Actions + OIDC) | accepted 2026-11-08; production: see ADR-010; tests before each upload: see ADR-014 |
| [ADR-009](ADR-009-cloudflare-dns-getstrengthgym-co-nz.md) | Launch on getstrengthgym.co.nz, with DNS at Cloudflare (DNS only) | accepted 2026-11-30; production: see ADR-010; email facts corrected 2026-12-15; mail on Google Workspace, confirmed 2026-12-17 (dated note) |
| [ADR-010](ADR-010-production-deploys.md) | Production deploys: a fresh distribution, a manual approved workflow | accepted 2026-12-16; test job and rollback floor: see ADR-014 |
| [ADR-011](ADR-011-shared-waf-web-acl.md) | Production reuses the preview's WAF web ACL | proposed 2026-12-13 |
| [ADR-012](ADR-012-email-forwarding-getstrengthgym-co-nz.md) | Receive mail on getstrengthgym.co.nz through Cloudflare Email Routing | not adopted 2026-12-17 (Google Workspace instead) |
| [ADR-013](ADR-013-preview-shows-confirmed-prices.md) | The preview shows the confirmed prices once there are any | accepted 2026-12-16 |
| [ADR-014](ADR-014-test-pyramid-and-test-gates.md) | Test pyramid, change-based test selection and test gates on both deploys | accepted 2026-12-26 |
