# ADR-011: Production reuses the preview's WAF web ACL

- **Status:** proposed — 2026-12-13
- **Date:** 2026-12-13
- **Deciders:** Johnson Zhang (lead), with the development team
- **Source:** GS-43; cost figures from the AWS billing console, to be updated from GS-40.
  No meeting minutes. Companion to `ADR-010-production-deploys.md`.

## Context
`docs/maintenance/domain-and-dns.md` keeps **WAF on every distribution**. The preview
distribution already has a web ACL with **core protections only**; advanced DDoS protection is
not enabled. Production (ADR-010) needs one too.

WAF is the **largest running cost** of the site so far:

| Month | Cost | Note |
|---|---|---|
| October 2026 | US$2.27 | Partial month, from 23 October |
| November 2026 | US$8.00 WAF, plus US$0.01 S3 | The only full month |
| December 2026 | US$3.14 as of 13 December | Partial month |

All figures are **gross, before credits**. The partial months run at about the same daily rate
as November. ADR-007's running-cost estimate, roughly US$1 a month for delivery, **left WAF out**.

**The November WAF charge was fully offset** by an "AWS Free Tier" credit applied from another
account, so the net November bill was **US$0.00**. The credit's issuer, its expiry and who pays
once it ends are unknown: TODO(confirm), tracked in GS-40.

When creating a **new** web ACL, the AWS console estimated **about US$14 per 10 million requests a
month**. That is the console's estimate, not billing.

**These figures are to be updated from GS-40**, where Johnson records the real figure.

## Options considered

### Option A — A second web ACL for production — rejected
Keeps preview and production rules independent. Adds a second set of web ACL charges on top
of preview's (the console's estimate above), on the site's largest cost, for a rule set that
would be identical to preview's.

### Option B — No WAF on production — rejected
Cheapest, but breaks the rule that WAF stays on every distribution, on the one distribution the
public will actually use.

### Option C — Reuse the preview's web ACL — chosen
One web ACL, associated with both distributions.

## Decision
**Production is associated with the preview's existing web ACL.** No second web ACL is created.
It stays at core protections only; advanced DDoS protection is not enabled. Its name and ID stay
out of the repo.

## Consequences

**Makes easy**
- No second web ACL's fixed charge. November 2026 WAF charges (Billing > Bills, WAF > Global):
  US$5.00 for one web ACL, US$3.00 for three rules (US$1.00 per rule), and US$0.00 for 3,032
  requests (US$0.60 per million requests). **The cost is almost entirely fixed.** Request
  charges grow with traffic, but at US$0.60 per million requests they stay small. A second web
  ACL would add another US$5.00 plus US$1.00 per rule each month.
- One rule set to review and keep current.

**Makes hard / accepted costs**
- **A rule change affects preview and production together.** There is no trying a WAF rule on
  preview first. Change it deliberately, and check both sites afterwards.
- **Preview and production cannot have different rules** (for example, restricting who can see the
  preview) without splitting the web ACL, which brings back Option A's cost.
- **The client has not agreed to running costs** (ADR-004). WAF makes the real figure several times
  ADR-007's estimate. **Johnson will raise it with the client using the real figure recorded in
  GS-40.** Nothing here implies the client has agreed.

## Open items
- Update this table if GS-40 changes the figures.
- **CloudFront's flat-rate pricing plans**, which bundle WAF, exist and were **not evaluated in
  detail**. Preview is on pay-as-you-go, and production matches it (ADR-010). TODO(confirm), for
  Johnson: whether to compare them under GS-40.

## Revisit if
- Preview and production need different WAF rules → a second web ACL, with its cost shown to the
  client first.
- Real traffic or an attack makes advanced DDoS protection worth its cost → new ADR.
- The client declines the running cost → revisit WAF on preview first, then the plan (ADR-004).
