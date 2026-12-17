---
date: 2026-12-17
type: internal
attendees: [TODO(confirm)]
duration:
---

# Test pyramid answers: Q5, Q6, Q8 and Q10 (2026-12-17)

Not a meeting: a record of four answers given in the Claude Code session building GS-58, written
here before any test or code changed, as CLAUDE.md requires. Follows
`2026-12-16-test-pyramid-request.md`. The questions are ADR-014's "Open items".

## Attendees
- TODO(confirm) that the build-session answers are Johnson's, as for D5 to D9 of
  `2026-12-16-test-pyramid-request.md`.

## Purpose
Record the answers to ADR-014 Q5, Q6, Q8 and Q10, so the PRs they block have a source.

## Discussion

### Q5: PRs whose changes select no end-to-end spec
- The selector (PR 8, #67) runs only the end-to-end specs that the changed files map to. The
  Checks summary lists the rest as not selected. Every Deploy production run still runs the full
  suite.
- Duet Bot's review stage 1b (its REVIEW.md, which is not in this repository) asks for
  end-to-end evidence on every PR, and runs the specs itself when the map skips them.

### Q6: end-to-end tests on a developer's machine
- The dev container is Alpine, and Playwright's browsers do not run on Alpine. The README tells
  developers to install Chromium once (`npx playwright install chromium`) and run
  `npm run test:e2e` on the host.
- The other option was a compose service on Playwright's official image.

### Q8: pinned live values
- `frontend/lib/content.test.mjs` ("the live site facts") pins the address locality, the nav
  labels, the Instagram link, the phone, the partner names, the email, the coach names and one
  coach photo, so every content change also edits that test.
- `lib/content.ts` checks that the phone and email are strings, not their format. It already
  checks that nav links are site paths and that every photo file exists.
- Prices are not pinned: the price tests compare the build with `prices.json` itself.

### Q10: the calendar's axe exception
- Desmond (review on #65, 2026-12-17): a day's name that only starts with "28 <title>" still
  fails axe's `label-content-name-mismatch`, because axe reads the visible text with no space
  between the number and the title. The name "28 Auckland Cup 2026, Sat 28 November 2026", plus a
  space after the number and after the title in the chip, passed the pages and events specs with
  the exception removed.

## Decisions
- **D1**: Duet Bot accepts "end-to-end not selected", plus the production full run, for PRs whose
  changed files select no spec (Q5; decided by: TODO(confirm), as D5 of the 2026-12-16 minutes).
- **D2**: End-to-end tests run locally on the host only; each developer installs Chromium. No
  compose service (Q6; decided by: as D1).
- **D3**: The content tests stop pinning live values. They check that the live phone and email
  are well formed instead (Q8; decided by: as D1).
- **D4**: Calendar days get Desmond's accessible name, and the end-to-end exception to
  `label-content-name-mismatch` is removed (Q10; decided by: as D1).

## Actions
| # | Action | Owner | Due |
|---|--------|-------|-----|
| A1 | Change Duet Bot's REVIEW.md stage 1b to accept "end-to-end not selected" (D1) | Johnson, TODO(confirm) | before #67 merges |
| A2 | D3 in PR 3b (#61) | GS-58 | with #61 |
| A3 | D4 in PR 6 (#65) | GS-58 | with #65 |

## Open questions
- None new.

## Client-supplied facts
- None. No gym facts change.

## Promoted to
- D1 to D4 → ADR-014, "Consequences" and "Open items" (Q5, Q6, Q8, Q10)
- D3 → `frontend/lib/content.test.mjs` (#61)
- D4 → `frontend/components/EventsCalendar.tsx`, `EventsCalendar.test.jsx` and
  `e2e/pages.spec.mjs` (#65)

## Raw source
Not in the repo: the answers were given in the GS-58 Claude Code session.
