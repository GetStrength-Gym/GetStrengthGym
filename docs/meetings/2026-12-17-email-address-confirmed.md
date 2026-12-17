---
date: 2026-12-17
type: internal
attendees: [Johnson Zhang]
duration:
---

# Official email address confirmed: info@getstrengthgym.co.nz (2026-12-17)

Not a meeting: a record of a confirmation given in a Claude Code session on 2026-12-17, written
before the site or the docs changed, as CLAUDE.md requires. Tracked in GS-54 (show the address
on the site) and GS-45 (set up the address).

## Attendees
- Johnson Zhang (lead). Confirmed in writing on GS-45 on 2026-12-17 (comment 10938, written
  through Claude Code from Johnson's Jira account). Desmond's GS-45 comment of 2026-12-16 records
  that Johnson had earlier confirmed on a call that the mailbox on getstrengthgym.co.nz exists.

## Purpose
Bring the repo in line with the gym's email, which had moved to getstrengthgym.co.nz with no
record here.

## Discussion

### What was confirmed
- The gym's email has already moved to getstrengthgym.co.nz. The official address is
  `info@getstrengthgym.co.nz`.
- GS-45 (set up the address) and GS-54 (show it on the site) are to be marked done.

### What DNS showed (Desmond, 2026-12-16, on GS-45 and GS-36)
- getstrengthgym.co.nz has MX `smtp.google.com`, an SPF record that includes `_spf.google.com`,
  DMARC `p=none`, a Google DKIM key (selector `google`) and Google site-verification records. The
  domain's mail is on Google Workspace.
- That is not ADR-012's plan (Cloudflare Email Routing, forwarding to a Gmail inbox), and Email
  Routing cannot run beside Google's MX records.
- Not re-checked for these minutes: the session that wrote them cannot make DNS queries.

### Still unknown
- When the mail moved, and who set it up.
- Whether getstrengthgym.co.nz is the gym's main Workspace domain or an alias of
  getstrengthgym.com.
- What happens to getstrengthgym.com's mail and its DNS at WPX. GS-45's title says the old
  domain's email is being retired. Until that is confirmed, the warning against cancelling WPX
  stays.

## Decisions
- **D1**: The site's contact email is `info@getstrengthgym.co.nz` (decided by: Johnson,
  GS-45).
- **D2**: ADR-012 (Cloudflare Email Routing) is not adopted: the domain's mail runs on Google
  Workspace (decided by: as D1).
- **D3**: GS-45 and GS-54 are marked done (decided by: as D1).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Change `site.json`, its test, and the docs that describe the old setup | GS-54 | this PR |
| A2 | Run Deploy production once the PR merges, so the live site shows the new address | Johnson or Desmond | after merge |
| A3 | Answer Q24 to Q26 in the project brief | Johnson | TODO(confirm) |
| A4 | Decide whether to raise DMARC from `p=none` once mail is known to work (Desmond, GS-45) | Johnson | TODO(confirm) |

## Open questions
- **Q1**: When did the mail move to getstrengthgym.co.nz, and who set it up? (needs: Johnson)
- **Q2**: Is getstrengthgym.co.nz the main Workspace domain, or an alias of getstrengthgym.com?
  (needs: Johnson)
- **Q3**: Is getstrengthgym.com's mail being retired, and from when can WPX go? (needs:
  Johnson, client)

## Client-supplied facts
- The gym's email address is `info@getstrengthgym.co.nz` (Johnson, in writing on GS-45, 2026-12-17).

## Promoted to
- D1 → `frontend/content/site.json`, and its test in `frontend/lib/content.test.mjs`
- D2 → ADR-012 status (not adopted), a dated note on ADR-009, the ADR index and
  `docs/maintenance/domain-and-dns.md`
- D1, D2 → `CLAUDE.md`, `HANDOVER.md`, `README.md` and the project brief's third-party systems
- Q1 to Q3 → project brief, Open questions Q24 to Q26

## Raw source
Not in the repo: the confirmation was given in a Claude Code session. Desmond's DNS findings are
on GS-45 (2026-12-16) and GS-36 (2026-12-17).
