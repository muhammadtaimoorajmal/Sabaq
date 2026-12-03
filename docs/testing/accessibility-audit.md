# Accessibility audit

Sabaq targets [WCAG 2.2](https://www.w3.org/TR/WCAG22/) level AA. This audit combines automated
checks that run in CI on every change with manual passes that need a person.

**Audited:** 3 December 2026.

## Automated audit

[`e2e/tests/audit.spec.ts`](../../e2e/tests/audit.spec.ts) opens every page in a real browser, in two
profiles (a desktop Chrome window, and a Pixel 7 phone), as a fresh student who has joined the demo
class, so class, task and study-group pages are checked with real content rather than empty states.
The admin console is checked with the demo admin account, without changing anything.

| Check (WCAG criteria)                                         | Scope                                                     | Result                               |
| ------------------------------------------------------------- | --------------------------------------------------------- | ------------------------------------ |
| axe-core, WCAG 2.0 to 2.2 A and AA plus best practices        | 31 pages in 4 displays, 2 profiles                        | 230 scans, 0 violations              |
| Reflow at 200% zoom (1.4.4, 1.4.10)                           | 21 pages at 640 by 400 px (1280 by 800 at 200%)           | No sideways scrolling                |
| Reflow at 400% zoom, right to left (1.4.10)                   | 28 pages at 320 px wide, in Urdu                          | No sideways scrolling                |
| Text spacing overrides (1.4.12)                               | 21 pages                                                  | No clipped or overflowing content    |
| Visible focus on every Tab stop (2.4.7, 2.4.11)               | First 40 Tab stops on 21 pages                            | A 3 px outline, always on screen     |
| Lighthouse accessibility                                      | 9 pages                                                   | 100 on every page                    |

The 31 pages are 21 signed-in pages, 7 public pages and 3 admin views. The four displays are light;
dark and compact; high contrast with text at 150%; and Urdu, right to left. The text spacing
overrides are line height 1.5, letter spacing 0.12em, word spacing 0.16em and paragraph spacing
2em.

Result of the run on the date above: **26 of 26 audit tests passed** in both profiles, with **zero
violations of any severity**.

Other automated checks that support the audit:

- Every web component and page has unit tests that run axe in jsdom (`accessibilityViolations`).
- [`shell.spec.ts`](../../e2e/tests/shell.spec.ts) checks that the skip link comes first and every
  control is reachable by Tab, that every page fits 320 px left to right, and that form fields have
  visible borders in every theme.
- [`power.spec.ts`](../../e2e/tests/power.spec.ts) checks that every primary action can be done
  from the keyboard, both through the interface and the command palette.
- ESLint's `jsx-a11y` rules run on every change.

## Manual passes

### Keyboard only

Every task in the [screen-reader protocol](screen-reader-protocol.md) is also run with the keyboard
alone, without a screen reader. The planner's drag-and-drop has a full keyboard alternative: a
form plans a task at a chosen time, the arrow keys move a block, Shift with the arrow keys resizes
it, and Ctrl+Z undoes. This is tested end to end in
[`planner.spec.ts`](../../e2e/tests/planner.spec.ts).

### Screen readers

Run with NVDA, TalkBack and VoiceOver following the
[screen-reader protocol](screen-reader-protocol.md), which records results per task and platform.
Results are added there as each pass is completed; none are claimed here before they are observed.

## What the automated audit cannot prove

- That labels and announcements make sense when heard (screen-reader pass).
- That the Urdu translation reads naturally (review by a native speaker).
- Cognitive load and plain language, which the usability studies measure.

## How to repeat the audit

```bash
npx playwright test -c e2e/playwright.config.ts audit
```
