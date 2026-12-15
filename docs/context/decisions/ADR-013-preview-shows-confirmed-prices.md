# ADR-013: The preview shows the confirmed prices once there are any

- **Status:** accepted — 2026-12-16. Johnson confirmed it on Discord ("yes I approved"), as
  recorded in the approval on PR #51.
- **Date:** 2026-12-16
- **Deciders:** Johnson Zhang (lead), Kevin Wang
- **Source:** GS-46; `docs/meetings/2026-12-16-preview-shows-confirmed-prices.md`.
  **Supersedes one rule of ADR-006:** the first bullet of point 5, "Preview uses
  `prices.sample.json`". The rest of ADR-006 still applies.

## Context
ADR-006 makes every preview build show `prices.sample.json`, labelled as unconfirmed, so nobody
mistakes unconfirmed prices for real ones. The label was removed and put back in November, and
the rule was kept on purpose (project brief Q19, resolved 2026-11-30).

The gym approved its prices on 2026-12-14, and they are in `prices.json` (PR #47). The preview
still shows the sample: an "Unconfirmed prices" label, an old plan name and no cancellation
period. The gym's approved changes have to be on the preview before launch (GS-34), so it should
see its own prices there.

## Options considered

### Option A — Show `prices.json` on every build once it is confirmed — chosen
The preview matches the live site. Unconfirmed prices still appear only as a labelled sample.

### Option B — Keep ADR-006's rule
No change, but the confirmed prices can't be seen until launch, and the label is no longer true.

### Option C — Copy the confirmed prices into `prices.sample.json`
No code change, but the same facts sit in two files that can drift apart, still labelled
unconfirmed.

## Decision
1. When `confirmedWithClient` in `prices.json` has a date, **preview builds show `prices.json`**,
   without the label, the same as production.
2. While it is `null`, preview builds show `prices.sample.json` with the label, as before.
3. Preview builds check both files either way, so the sample stays usable as the fallback.
4. ADR-006's launch check is unchanged: a production build fails while `confirmedWithClient` is
   `null`, and never reads the sample file.

## Consequences

**Makes easy**
- The gym and the team check the real prices on the preview before they go live.
- A price change shows on the preview as soon as it merges.

**Makes hard / accepted costs**
- **`confirmedWithClient` now also controls the preview.** Changing a price without the gym's
  confirmation would show it there unlabelled. Set the date only when the gym has confirmed
  (`docs/maintenance/content-changes.md`, "Change a price").

## Revisit if
- The gym wants to see proposed prices on the preview before confirming them.
