# ADR-011: Production reuses the preview's WAF web ACL

- **Status:** proposed — 2026-12-13
- **Date:** 2026-12-13
- **Deciders:** Johnson Zhang (lead), with the development team
- **Source:** GS-43; prices from AWS's published WAF list prices. The real bill is tracked
  privately in GS-40. `docs/meetings/2026-12-15-production-deploy-decisions.md`.
  Companion to `ADR-010-production-deploys.md`.

## Context
`docs/maintenance/domain-and-dns.md` keeps **WAF on every distribution**. The preview
distribution already has a web ACL with **core protections only**; advanced DDoS protection is
not enabled. Production (ADR-010) needs one too.

WAF is the **largest running cost** of the site so far. At AWS list prices it costs
**US$5 per web ACL per month plus US$1 per rule per month**, so about **US$8 a month** for one
web ACL with three rules, plus **US$0.60 per million requests**. ADR-007's running-cost
estimate, roughly US$1 a month for delivery, **left WAF out**.

The real bill, and any credit applied to it, are tracked privately in GS-40, not in this repo.

## Options considered

### Option A — A second web ACL for production — rejected
Keeps preview and production rules independent. Adds a second set of web ACL charges on top
of preview's (another US$5 a month plus US$1 per rule), on the site's largest cost, for a rule
set that would be identical to preview's.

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
- No second web ACL's fixed charge. At list prices **the cost is almost entirely fixed**: US$5
  per web ACL and US$1 per rule each month. Request charges grow with traffic, but at US$0.60
  per million requests they stay small. A second web ACL would add another US$5 plus US$1 per
  rule each month.
- One rule set to review and keep current.

**Makes hard / accepted costs**
- **A rule change affects preview and production together.** There is no trying a WAF rule on
  preview first. Change it deliberately, and check both sites afterwards.
- **Preview and production cannot have different rules** (for example, restricting who can see the
  preview) without splitting the web ACL, which brings back Option A's cost.
- **Running costs.** The client's agreement (ADR-004) was reported on 2026-12-14
  (`docs/meetings/2026-12-14-price-and-running-cost-confirmation.md`). Details TODO(confirm):
  whether a monthly figure was agreed. WAF makes the real figure several times ADR-007's estimate,
  so **Johnson will raise it with the client using the real bill tracked in GS-40.**

## Open items
- Update the list prices above if AWS changes them.
- **CloudFront's flat-rate pricing plans**, which bundle WAF, are compared under GS-40 **after
  launch**, using list prices only (`docs/meetings/2026-12-15-production-deploy-decisions.md` D4).
  Until then both distributions stay on pay-as-you-go (ADR-010). Two things block a plan today:
  - a plan can't use a web ACL shared with another distribution. Each distribution would need its
    own, which undoes this ADR;
  - AWS won't put an account that uses the Free Tier on a plan.

## Revisit if
- Preview and production need different WAF rules → a second web ACL, with its cost shown to the
  client first.
- Real traffic or an attack makes advanced DDoS protection worth its cost → new ADR.
- The client declines the running cost → revisit WAF on preview first, then the plan (ADR-004).
