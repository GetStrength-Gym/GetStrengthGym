---
date: 2026-12-16
type: internal
attendees: [Kevin]
---

# Preview shows the confirmed prices — 2026-12-16

A follow-up to the confirmed prices (GS-46), asked for by Kevin. Not a client meeting; no price or
term changes.

## Purpose
Show the gym's confirmed prices on the preview site, not only in the live build.

## Discussion
- The confirmed prices reached `main` with PR #47, but the preview site still showed
  `prices.sample.json`: the "Unconfirmed prices" label, the old name "Student / sub-junior", and no
  cancellation period. Preview builds always read the sample file, confirmed or not.
- ADR-006 uses the sample file so that nobody mistakes unconfirmed prices for real ones. The gym
  approved the prices on 2026-12-14 (`2026-12-14-price-and-running-cost-confirmation.md` D1).

## Decisions
- **D1** — Once `confirmedWithClient` in `prices.json` has a date, preview builds show `prices.json`
  without the label, the same as the live site. While it is null, previews still show the labelled
  sample and a production build still fails. This replaces one rule of ADR-006, so it needs
  Johnson's confirmation. (proposed by: Kevin; Johnson's confirmation TODO(confirm))
  **Confirmed by Johnson** on Discord, as recorded in the approval on PR #51.

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Confirm D1 on GS-46 or PR #51, then mark ADR-013 accepted. **Done 2026-12-16** | Johnson | Before PR #51 merges |

## Open questions
- **Q1** — Is Johnson happy for the preview to show the confirmed prices without the label?
  (needs: Johnson) **Answered: yes** (PR #51 approval).

## Client-supplied facts
- None. The prices are those approved on 2026-12-14.

## Promoted to
- D1 → `frontend/lib/content.ts` (`getPrices`), ADR-013 (accepted; supersedes one rule of ADR-006),
  `docs/maintenance/content-changes.md`, `README.md`, `CLAUDE.md`, the glossary and the project
  brief changelog
