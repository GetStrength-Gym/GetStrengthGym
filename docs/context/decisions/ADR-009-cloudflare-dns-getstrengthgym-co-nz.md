# ADR-009: Launch on getstrengthgym.co.nz, with DNS at Cloudflare (DNS only)

- **Status:** accepted — 2026-11-30. **Supersedes the DNS and domain parts of
  `ADR-007-aws-delivery-route53-oac.md`**; the rest of ADR-007 stands (see Supersedes).
- **Date:** 2026-11-30
- **Deciders:** Johnson Zhang (lead), with the development team
- **Source:** GS-27 and GS-26 comments, 2026-11-19 to 2026-11-30. No meeting minutes yet;
  client sign-off minutes TODO(confirm). Answers the first "Revisit if" in ADR-007: the
  client keeps DNS somewhere we can actually be given access to.
- **Note 2026-12-15 (correction of fact, not of this decision):** the gym's Google Workspace
  email is on `getstrengthgym.com`, DNS at WPX, not on `getstrength.com` as this ADR says; the
  gym has no access to `getstrength.com` (`docs/meetings/2026-12-15-email-domain-correction.md`).
  Read this ADR's `getstrength.com` email lines as applying to `getstrengthgym.com`. Mail on
  `getstrengthgym.co.nz` is proposed in ADR-012.
- **Note 2026-12-17 (change of fact, not of this decision):** `getstrengthgym.co.nz` now receives
  mail on Google Workspace, and `info@getstrengthgym.co.nz` is the gym's official address
  (`docs/meetings/2026-12-17-email-address-confirmed.md`). This ADR's "no mail on this domain"
  rows (`v=spf1 -all`, DMARC `p=reject`) no longer describe the zone; ADR-012 was not adopted.
- **Note 2026-12-15 (open items, not this decision):** the sitemap, `robots.txt` and canonical
  URL open item was resolved by PR #46 (built from the `SITE_URL` variable), and the production
  deploy mechanism by ADR-010 (proposed) and PR #53. Both items are kept as written under Open
  items.

## Context
ADR-007 chose Route 53 because the only domain then in play, `getstrength.com`, had its DNS
zone in WPX's panel, which we cannot open, and its apex needed an alias record. It also
carried the gym's email, so moving it was the project's one irreversible hazard.

That domain is no longer the launch domain:
- The site launches on **`getstrengthgym.co.nz`**. The bare domain is canonical; `www`
  returns 301 to it. `getstrength.com` is **not moved**; the client keeps WPX.
- `getstrengthgym.co.nz` is registered at **Cloudflare**, in GetStrength's account, under
  their admin. We have access, removed when the support year ends.
- **Cloudflare Registrar requires Cloudflare's own nameservers**, so the zone cannot be
  delegated to Route 53 while the domain stays registered there.
- The new domain carries **no mail**.

This ADR names the domain in documentation. ADR-008's rule that no domain may be committed
(its Context, "Constraints that apply") is read as applying to code and config, not to docs.

## Options considered

### Option A — Route 53 hosted zone — rejected
What ADR-007 chose. Not available without moving the registration: Cloudflare Registrar
only works with Cloudflare's nameservers. It would also add a monthly
hosted-zone charge for nothing the Cloudflare zone cannot do.

### Option B — Register the domain somewhere else — rejected
Moving the registration to a registrar that allows outside nameservers would free the zone
for Route 53. It means a transfer, a second registrar account in GetStrength's name, and a
change to what the client already set up, for a site that only needs a few records.

### Option C — Cloudflare DNS, every record DNS only — chosen
DNS stays where the domain is registered. Every record is **DNS only** (grey cloud, no
Cloudflare proxy), so CloudFront still serves the site, terminates TLS with the ACM
certificate, and keeps the function, OAC and 403 → 404 behaviour from ADR-007 unchanged.
The apex points at CloudFront by **CNAME flattening**, which covers what ADR-007 needed an
alias record for.

## Decision
**Request path:**

```
Users ──(DNS lookup)──► Cloudflare DNS (DNS only) ──► CloudFront distribution address
Users ──(HTTPS)───────► CloudFront ──► CloudFront Function ──► S3 (private, OAC)
                        └─ ACM certificate, us-east-1, attached once at setup
Mail: none on getstrengthgym.co.nz (SPF -all, DMARC reject)
```

| Piece | Setting |
|---|---|
| Domain | `getstrengthgym.co.nz`, registered at Cloudflare in GetStrength's account, under their admin |
| DNS | Cloudflare zone for the same domain. Every record **DNS only**, no proxy. TTL left on **Auto**. Route 53 is not used for this domain. |
| Apex | CNAME to the production distribution, flattened by Cloudflare. Canonical. |
| `www` | CNAME to the production distribution; returns **301 to the bare domain** |
| TLS | ACM public certificate in **us-east-1** for `getstrengthgym.co.nz` and `*.getstrengthgym.co.nz`, DNS-validated. Renews automatically while the validation CNAME stays in the zone; the expiry date is kept in the private access record. |
| Preview | `preview.getstrengthgym.co.nz`: an alternate domain name on the **existing preview distribution**, DNS-only CNAME to `<preview-distribution-domain>`. `noindex` only (an `x-robots-tag` response header); no access control. Done and verified 2026-11-30. |
| Production | GS-43 builds the production bucket and distribution (no `noindex`). GS-33 attaches the certificate and adds the apex and `www` records. Production deploys are a deliberate step. |
| Email | No mail on this domain. `TXT @ "v=spf1 -all"` and `TXT _dmarc "v=DMARC1; p=reject"` are set. If mail is ever wanted, replace both along with adding MX. |
| Rollback | Delete the new records. |

**`www` → bare redirect** is a generic "strip a leading `www.`" rule, built in the CloudFront
Function (`frontend/cloudfront/viewer-request.js`), with tests. No domain name goes into the
code. It is published by hand, to the preview distribution first and then to production.

## Consequences

**Makes easy**
- **The email hazard leaves the launch.** No nameserver change touches `getstrength.com`, so
  its WPX zone and Google Workspace records stay exactly as they are. Launch is adding
  records to a new zone, and rollback is deleting them.
- The preview already runs on its own name on the new domain.
- No Route 53 hosted-zone charge. Domain registration is on GetStrength's Cloudflare account
  and billing; the amount is TODO(confirm).

**Makes hard / accepted costs**
- **A second provider.** DNS is at Cloudflare and everything else is in AWS. Handover has to
  cover both, and the Cloudflare access record is kept privately, not in this repo.
- **The proxy must stay off.** Turning a record orange puts a second CDN, with its own TLS
  and caching, in front of CloudFront. That is not this decision; every record is DNS only.
- **Certificate renewal depends on one record.** Deleting the ACM validation CNAME stops
  automatic renewal; the certificate then expires on the date kept in the private access record.
- **`getstrength.com` must not lapse.** It still carries `@getstrength.com` email at WPX.
  The client keeps WPX; do not let the domain lapse or its WPX DNS be removed while anyone
  uses those addresses.
- **Two domains.** `getstrength.com` and its WPX hosting, including the old site, are left
  as they are; what the client does with them is their decision (TODO(confirm)). The new
  site is not reachable at `getstrength.com`.

## Supersedes
The ADR-007 line numbers below refer to ADR-007 as accepted, before its 2026-11-30 status note.

**From ADR-007, replaced by this ADR:**
- line 1 — "Route 53 DNS" in the title;
- lines 12–13 — Route 53 as an addition to the architecture;
- lines 20–24 — why Route 53 was mandatory (WPX zone, `getstrength.com` apex);
- lines 36–41 — the DNS options (Route 53 chosen, "leave it where it is" rejected);
- line 48 — Route 53 in the request path;
- line 51 — mail through Route 53 MX;
- lines 75–76 — certificate names (`getstrength.com`, `www.getstrength.com`) and the Route 53
  DNS row;
- line 102 — Route 53 and email records as launch work;
- lines 105–112 — the email hazard of the nameserver switch;
- lines 115–117 — the Route 53 line of the running cost;
- line 122 — Route 53 as a second place DNS can go wrong.

**From ADR-007, unchanged:** the private bucket with Block Public Access, Origin Access
Control, the CloudFront Function, 403 → `/404.html`, the ACM certificate in **us-east-1**,
redirect HTTP to HTTPS, and the `SITE_ENV=production` guard on every production upload.

**No longer apply to the launch:** ADR-001 lines 24 and 33–34 (publishing at `getstrength.com`
by repointing DNS, and reconstructing the zone before nameservers change), and ADR-004 lines
39–42 (pointing `getstrength.com` at CloudFront, gated on reconstructing the whole zone before
any nameserver change). Both are accepted ADRs and are not edited.

## Open items
- TODO(confirm): a client sign-off meeting for this domain, and its minutes.
- TODO(confirm): `getstrength.co.nz`, and the gym's Google Maps listing's website link.
- TODO(confirm): the enquiry address in `frontend/content/site.json` is on
  `getstrengthgym.com`, not this domain. This domain is set to refuse mail.
- TODO(confirm): sitemap, `robots.txt` and canonical URLs. A canonical URL or sitemap needs
  the domain at build time, which ADR-008 keeps out of code and config.
- TODO(confirm): the production deploy mechanism (ADR-008: its own workflow and ADR).

## Revisit if
- The domain is transferred away from Cloudflare Registrar → the zone can move, and Route 53
  becomes an option again.
- Mail is wanted on `getstrengthgym.co.nz` → replace the SPF and DMARC records with real ones
  and add MX before anyone uses an address.
- Someone wants Cloudflare's proxy, firewall or caching in front of the site → new ADR; it
  changes TLS and caching.
- The client wants `getstrength.com` to point at the new site → its WPX zone and email
  records come back into play, with ADR-007's email hazard.
