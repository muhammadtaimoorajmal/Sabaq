# Performance

Sabaq is used mostly on phones, often on slow mobile connections. This page records how fast it
is, how that is measured, what was improved, and what is still open.

**Measured:** 3 December 2026, on a production build served locally, with Lighthouse's default
mobile settings: a mid-range phone (CPU slowed 4×) on a slow 4G connection (150 ms round trips,
1.6 Mbit/s), simulated.

## Results

| Page                  | Score     | First paint | Largest paint | Blocking time | Layout shift |
| --------------------- | --------- | ----------- | ------------- | ------------- | ------------ |
| Sign-in (signed out)  | 86        | 0.8 s       | 4.1 s         | 90 ms         | 0            |
| Today (signed in)     | 74–79     | 0.8 s       | 4.4 s         | 270–490 ms    | 0            |
| Timeline (signed in)  | 60–71     | 0.8 s       | 4.5 s         | 510–890 ms    | 0            |

Scores vary between runs because blocking time depends on how busy the measuring machine is; the
largest-paint estimate is the same on every run.

**The goal of 90 is not met on a local build.** To find out why, the same page was measured twice more: with
the CPU at full speed, the sign-in page still paints its largest content at 3.8 s (score 89); with
a fast connection, it paints at 0.5 s (score 98). The limit is the network: the JavaScript the first
page needs, 279 kB gzipped, takes about two seconds to arrive over slow 4G, followed by round trips
for the page's own code, the session and the data.

## On the live site

**Measured:** 4 December 2026, five runs of Lighthouse's default mobile settings (the same simulated
phone and slow 4G as above) against the sign-in page of <https://sabaq-study.vercel.app>, served by
Vercel's CDN with compression and HTTP/2.

| Run    | Score | First paint | Largest paint | Blocking time | Layout shift |
| ------ | ----- | ----------- | ------------- | ------------- | ------------ |
| 1      | 78    | 1.3 s       | 3.1 s         | 320 ms        | 0.151        |
| 2      | 74    | 2.7 s       | 4.3 s         | 170 ms        | 0            |
| 3      | 95    | 1.0 s       | 2.7 s         | 130 ms        | 0            |
| 4      | 91    | 0.9 s       | 2.7 s         | 250 ms        | 0            |
| 5      | 96    | 1.0 s       | 2.7 s         | 110 ms        | 0            |
| Median | 91    | 1.0 s       | 2.7 s         | 170 ms        | 0            |

Accessibility scored 100 and best practices 100 on every run. The CDN's compression is what the
local measurement above lacks: the same code paints its largest content about 1.5 s sooner. Runs
vary because the measuring machine and the network vary; the median is the figure to quote.

**Layout shift found and fixed.** In run 1 the server took long enough to answer that the "Waking
up the server" notice appeared after the page had painted, and pushed the whole page down (shift
0.151, over the 0.1 limit). The notice now floats over the page instead of being inserted above it,
so it can never move content under someone's finger; a test checks this.

The signed-in pages (Today, Timeline) have not been measured on the live site, because Lighthouse
would need a signed-in account there; locally they score lower than sign-in (above).

## Improvements made

| Change                                                                                         | Effect                                                     |
| ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Libraries used by one page load with that page, not with the first page                        | First-page JavaScript 295 → 289 kB                         |
| Urdu messages download only for people who use Urdu (before the first screen, so no flash)     | First-page JavaScript 289 → 279 kB for everyone else       |
| Date and number formatters are created once and reused                                         | Task lists no longer create several formatters per row     |
| A device that was signed in restores the session while the app downloads, not after            | One round trip less before signed-in pages show content    |
| A placeholder with Sabaq's name shows at once, in the person's theme, until the app has loaded | No blank page on a slow connection                         |

Tried and reverted: preloading the interface font made the largest paint 0.5 s later, because the
font then competes with the scripts for the connection.

## Guards in CI

- **Size budget** (`npm run size`, part of `npm run check`): first-page JavaScript at most 290 kB,
  all CSS at most 16 kB, and any later chunk at most 60 kB, gzipped
  ([`scripts/check-bundle.mjs`](../../scripts/check-bundle.mjs)). This is exact, so it catches every
  regression in what a phone has to download. Raise a budget only with a reason recorded here.
- **Lighthouse on a phone** ([`e2e/tests/lighthouse.spec.ts`](../../e2e/tests/lighthouse.spec.ts)):
  a regression guard at the measured level (score at least 50, first paint under 1.8 s, layout shift
  under 0.1) on the three pages above.

## Open work toward 90

Reaching 90 needs the largest paint near 2.5 s, which means roughly halving the first-page
JavaScript or sending the first screen as HTML. In order of expected effect:

1. Pre-render the public pages (sign-in, sign-up) as HTML at build time.
2. Split the largest shared libraries further: load the toast, tooltip and menu components when
   first used, and the form validation schemas with the forms that use them.
3. Serve with Brotli compression and HTTP/2 from a CDN when Sabaq is deployed, then measure again
   on the real host.

## How to measure

```bash
npx playwright test -c e2e/playwright.config.ts lighthouse
npm run build && npm run size
```
