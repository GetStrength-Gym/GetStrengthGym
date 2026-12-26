# Domain and DNS — runbook

How the site's domain, DNS and certificate are set up and checked. Why it works this way:
ADR-009 (domain and DNS at Cloudflare) and ADR-007 (CloudFront, OAC, the function).

The live site is **`getstrengthgym.co.nz`**. The bare domain is canonical and `www`
returns 301 to it. The gym's official address is `info@getstrengthgym.co.nz`, on Google
Workspace, with its mail records in this zone (confirmed 2026-12-17). Its older mail is Google Workspace on
`getstrengthgym.com`, whose DNS is at WPX; nothing here touches it. (Corrected 2026-12-15: this
used to say `getstrength.com`, which the gym has no access to.)

Every value in `<...>` is a placeholder. **Never commit the real values**: the repo is public.

## Who does what

| Who | Does |
|---|---|
| Johnson | Account-level steps in AWS and Cloudflare: certificates, distributions, alternate names, DNS records, access |
| Ticket owner | Writes the change up, runs every check below, and records the result on the ticket |

Who holds which AWS and Cloudflare access, and when it is removed, is kept privately, not in
this repo.

## How it fits together

- **Domain and DNS:** Cloudflare, in GetStrength's account. Cloudflare Registrar needs its own
  nameservers, so Route 53 is not used for this domain.
- **Every record is DNS only** (grey cloud), never proxied. CloudFront serves the site.
- **TTL stays on Auto.**
- **Certificate:** ACM in **us-east-1**, for `getstrengthgym.co.nz` and
  `*.getstrengthgym.co.nz`, DNS-validated. Renews automatically while its validation CNAME
  stays in the Cloudflare zone; the expiry date is kept in the private access record. **Never delete that record.**
- **Mail is Google Workspace** (confirmed 2026-12-17, `docs/meetings/2026-12-17-email-address-confirmed.md`).
  Seen in the zone on 2026-12-16 (GS-45, GS-36): MX `smtp.google.com`, an SPF record that
  includes `_spf.google.com`, DMARC `p=none`, a Google DKIM key (selector `google`) and Google
  site-verification records. **Never change or remove them** with a site change. ADR-012's
  Email Routing plan was not adopted.

## Preview: `preview.getstrengthgym.co.nz`

Done and verified 2026-11-30. The name is an alternate domain name on the **existing preview
distribution**. It is `noindex` only (an `x-robots-tag` response header) and has no access
control: anyone with the address can open it.

Steps (Johnson):
1. In ACM, **us-east-1**, request the certificate above and add its validation CNAME at
   Cloudflare, DNS only.
2. Wait for the certificate to show **Issued**.
3. On the preview distribution, add `preview.getstrengthgym.co.nz` as an alternate domain name
   and attach the certificate.
4. At Cloudflare, add `CNAME preview` → `<preview-distribution-domain>`, DNS only.

Checks (ticket owner):

```sh
dig +short CNAME preview.getstrengthgym.co.nz       # <preview-distribution-domain>.
curl -sI https://preview.getstrengthgym.co.nz/      # 200, and an x-robots-tag line with noindex
curl -sI https://preview.getstrengthgym.co.nz/about # 301, location: /about/
dig +short MX getstrengthgym.co.nz                  # smtp.google.com. (mail, unchanged)
dig +short TXT _dmarc.getstrengthgym.co.nz          # "v=DMARC1; p=none..." (unchanged)
curl -sI https://<preview-distribution-domain>/     # still 200
```

- In ACM, us-east-1, the certificate's status is **Issued**.
- After the next merge to `main` that changes `frontend/`, **Actions → Deploy preview** is
  green and the change shows at `https://preview.getstrengthgym.co.nz/`.

## Launch: `getstrengthgym.co.nz` and `www`

Done. The DNS switch (step 3) was on 2026-12-15 at 12:46, Auckland time: Cloudflare shows both
records created then (read on 2026-12-26, GS-33). The first production deploy ran on 2026-12-16, and
Desmond's checks that day record the bare domain and `www` serving the production site (GS-36,
GS-43). Production deploys are a deliberate step, never a side effect of a merge.

The steps are kept as the record of the set-up. Run the checks below after every production deploy,
and after any change to DNS or to the CloudFront Function.

1. **GS-43** (Johnson): build the production bucket and distribution as ADR-010 sets out:
   private bucket, OAC, production's own copy of the CloudFront Function, 403 → `/404.html`,
   HTTP redirected to HTTPS, the AWS managed `SecurityHeadersPolicy`, WAF on. **No `noindex`
   header.** The first real upload went through the production workflow
   (`deploy-production.yml`, ADR-010) on 2026-12-16; steps in `docs/maintenance/content-changes.md`.
   Its `SITE_URL` must be `https://getstrengthgym.co.nz`.
2. **Before GS-33:** the `www.` → bare-domain 301 (ADR-009) is built in the CloudFront Function,
   `frontend/cloudfront/viewer-request.js`: a generic rule with tests and no domain in the code.
   It is published by hand, to the preview distribution first and then to production (done
   under GS-43; publish again after any change to the file). Without it on production, `www`
   serves the site instead of redirecting.
3. **GS-33** (Johnson): on the production distribution, add `getstrengthgym.co.nz` and
   `www.getstrengthgym.co.nz` as alternate domain names and attach the same certificate. At
   Cloudflare, add `CNAME @` (flattened) and `CNAME www`, both → `<production-distribution-domain>`,
   both DNS only.

Checks (ticket owner):

```sh
curl -sI https://getstrengthgym.co.nz/              # 200, no x-robots-tag
curl -sI https://www.getstrengthgym.co.nz/          # 301, location: https://getstrengthgym.co.nz/
curl -sI https://getstrengthgym.co.nz/about         # 301, location: /about/
curl -s https://getstrengthgym.co.nz/robots.txt     # Allow: / and Sitemap: https://getstrengthgym.co.nz/sitemap.xml
curl -s https://getstrengthgym.co.nz/sitemap.xml    # every <loc> starts https://getstrengthgym.co.nz/, none has preview.
# Query strings survive both redirects. The preview can't show the first: it has no www name.
curl -sI 'https://www.getstrengthgym.co.nz/?q=a%20b'          # 301, location exactly: https://getstrengthgym.co.nz/?q=a%20b (still %20, not a space or +)
curl -sI 'https://getstrengthgym.co.nz/contact?utm_source=flyer' # 301, location: /contact/?utm_source=flyer
dig +short MX getstrengthgym.co.nz                  # still smtp.google.com. (mail untouched)
dig +short TXT getstrengthgym.co.nz                 # SPF still includes _spf.google.com
curl -sI https://preview.getstrengthgym.co.nz/      # preview still 200, still noindex
```

## Rollback

**The site is live, so this takes it off its domain.** Use it only to undo a DNS change. To undo a
bad deploy, use **Roll back** in `docs/maintenance/content-changes.md` instead.

Delete the records you added at Cloudflare. The distributions keep working on their
CloudFront addresses. The gym's mail is unaffected as long as its records in this zone were not
touched; never delete them in a rollback. Mail on `getstrengthgym.com` is at WPX, outside this.
Never delete the certificate's validation CNAME as part of a rollback.

## Common problems

- **Certificate stuck on Pending validation.** The validation CNAME is missing, mistyped, or
  proxied. Check it exists at Cloudflare exactly as ACM shows it, and is DNS only.
- **Name already in use** when adding an alternate domain name. Another distribution already
  has that name. Remove it there first.
- **The certificate doesn't appear in the distribution's list.** It was requested outside
  **us-east-1**. CloudFront only uses certificates from us-east-1; request it there.

## Rules kept

- **No Route 53 changes** for this domain.
- **WAF stays on** on every distribution.
- **No S3 static website hosting**; buckets stay private behind OAC.
- **No access keys.** Deploys use OIDC (ADR-008).
- **No IDs in the repo**: no account ID, distribution ID, certificate ARN, CloudFront address
  or bucket name. Use placeholders.
- **Never change or remove the zone's mail records** (MX, SPF, DKIM, DMARC, Google
  verification) as part of a site change.
- Do not let `getstrengthgym.com` lapse or its WPX DNS be removed until the gym confirms its
  old mail is retired (project brief Q26).
