---
date: 2026-12-15
type: internal
attendees: [Johnson Zhang]
duration:
---

# Email domain correction and forwarding plan — 2026-12-15

Not a meeting: a record of facts and a plan Johnson gave the team on 2026-12-15, written here
before any doc or code changed, as CLAUDE.md requires.

## Attendees
- Johnson Zhang (lead)

## Purpose
Correct where the gym's email lives, and record the plan for email on `getstrengthgym.co.nz`.

## Discussion

### Where the gym's email lives (correction)
- The repo said the gym's Google Workspace email was on `getstrength.com`, with its MX records
  in WPX's DNS (CLAUDE.md, HANDOVER.md, README.md, the project brief, the DNS runbook, ADR-009).
  **That was wrong.**
- Johnson: the gym's Google Workspace is on **`getstrengthgym.com`**. That domain's DNS,
  holding the Google Workspace MX records, is hosted at **WPX**.
- Johnson: the gym has **no access** to `getstrength.com`. It does not carry their mail.
- `info@getstrengthgym.com`, the enquiry address on the site since 2026-11-16, is on that
  Google Workspace.

### Email on getstrengthgym.co.nz
- Plan: Cloudflare Email Routing on `getstrengthgym.co.nz`, forwarding to a Gmail inbox the gym
  chooses. It forwards only: no mailboxes. `getstrengthgym.com` and its WPX DNS are not touched.
- Joe has not yet said which inbox receives the mail.
- Once forwarding is live and tested, the site's contact email switches from
  `info@getstrengthgym.com` to **`info@getstrengthgym.co.nz`** (Johnson, option 2).

## Decisions
- **D1** — The gym's email is Google Workspace on `getstrengthgym.com`, DNS at WPX. The repo's
  `getstrength.com` email warnings are replaced (decided by: Johnson).
- **D2** — `getstrengthgym.co.nz` will receive mail through Cloudflare Email Routing, and the
  site's contact email moves to it once forwarding is live (decided by: Johnson).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Confirm which Gmail inbox receives the forwarded mail | Joe | TODO(confirm) |
| A2 | Choose the new address on `getstrengthgym.co.nz`: **done, `info@getstrengthgym.co.nz`** | Johnson | 2026-12-15 |
| A3 | Set up Email Routing, test it, then switch `site.json` `email` | Johnson | After A1, A2 |
| A4 | Confirm who at the gym has the WPX login | Johnson | TODO(confirm) |

## Open questions
- **Q1** — Who at the gym can log in to WPX, which holds `getstrengthgym.com`'s mail records?
  (needs: Joe)
- **Q2** — Does the client-facing quote line "Moving getstrength.com across, keeping your
  email working" (`docs/requirements.md`) still apply? (needs: Johnson; changing it also
  changes the client's Google Doc)

## Client-supplied facts
- The gym's Google Workspace is on `getstrengthgym.com`; its DNS is at WPX.
- The gym has no access to `getstrength.com`.

## Promoted to
- D1 → CLAUDE.md ("Hard hazard"), HANDOVER.md (Watch-outs), README.md, `docs/context/project-brief.md`,
  `docs/maintenance/domain-and-dns.md`, ADR-009 (dated note)
- D2 → `docs/context/decisions/ADR-012-email-forwarding-getstrengthgym-co-nz.md` (proposed)
- Q1, Q2 → HANDOVER.md

## Raw source
None. Relayed by Johnson in chat on 2026-12-15.
