# ADR-012: Receive mail on getstrengthgym.co.nz through Cloudflare Email Routing

- **Status:** not adopted, 2026-12-17. The domain's mail was set up on Google Workspace instead,
  and Email Routing cannot run beside Google's MX records
  (`docs/meetings/2026-12-17-email-address-confirmed.md`). Kept for the record. Proposed 2026-12-15.
- **Date:** 2026-12-15
- **Deciders:** Johnson Zhang (lead)
- **Source:** `docs/meetings/2026-12-15-email-domain-correction.md`. Answers ADR-009's
  "Revisit if: mail is wanted on `getstrengthgym.co.nz`".

## Context
ADR-009 set `getstrengthgym.co.nz` to refuse all mail: `TXT @ "v=spf1 -all"`,
`TXT _dmarc "v=DMARC1; p=reject"`, no MX. The site's contact email is
`info@getstrengthgym.com`, on the gym's Google Workspace, whose DNS is at WPX.

ADR-009 and the docs around it said that Google Workspace was on `getstrength.com`. That was
wrong (2026-12-15 record): it is on `getstrengthgym.com`, and the gym has no access to
`getstrength.com`.

The gym wants an address on the site's own domain. Constraints:
- The gym's existing mail on `getstrengthgym.com` must not break. Its DNS is at WPX, which
  nothing here touches.
- Every record on `getstrengthgym.co.nz` stays DNS only (ADR-009).
- No mail hosting cost is agreed.

## Options considered

### Option A — Cloudflare Email Routing, forwarding to a Gmail inbox — chosen
Free on the zone already at Cloudflare. Receives and forwards; hosts no mailboxes. Adds MX
records and replaces the SPF record on `getstrengthgym.co.nz` only.

### Option B — Add `getstrengthgym.co.nz` to the gym's Google Workspace
Real mailboxes on the new domain. Needs Google Workspace admin access and may add cost;
not what the gym asked for.

### Option C — Keep the site on `info@getstrengthgym.com`
No change and no risk, but the site's contact address stays off its own domain.

## Decision
1. Turn on **Cloudflare Email Routing** for `getstrengthgym.co.nz`, with a route for
   `info@getstrengthgym.co.nz` forwarding to the Gmail
   inbox the gym chooses (TODO(confirm), Joe). Use the MX and SPF records Cloudflare's setup
   gives; the zone can hold only one SPF record, so it **replaces** `v=spf1 -all`.
2. **Keep `DMARC p=reject`** unless Cloudflare's setup requires otherwise. The domain only
   receives and forwards, and sends nothing as itself.
3. **Order:** verify the destination inbox, then add the routing records, then send a test
   message from an outside address, then switch the site.
4. **Then switch the site's contact email** in `frontend/content/site.json` to
   **`info@getstrengthgym.co.nz`**. Not before the test passes: the site would show an
   address that bounces.
5. `getstrengthgym.com` and its WPX DNS are **not touched**.

## Consequences

**Makes easy**
- The contact address is on the site's own domain, at no cost.
- The gym's existing Google Workspace mail is unaffected.

**Makes hard / accepted costs**
- **Two mail setups:** Google Workspace on `getstrengthgym.com`, forwarding on
  `getstrengthgym.co.nz`. Replies sent from the Gmail inbox come from that inbox's own
  address, not from the `.co.nz` one.
- The runbook's checks for the exact `-all` SPF and no MX change when routing goes live
  (`docs/maintenance/domain-and-dns.md`).
- `getstrengthgym.com` still depends on WPX: cancelling WPX or removing its DNS stops the
  gym's mail.

## Revisit if
- The gym wants to send mail as the `.co.nz` address → mailboxes or a sending service,
  with SPF, DKIM and DMARC set for it.
- The gym leaves WPX → move `getstrengthgym.com`'s DNS first, copying every record, as its
  own task.
