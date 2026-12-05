# Usability targets

Measurable targets for the core tasks, set **before** the human sessions so they cannot be bent to
fit the results. They are proposed by the design team from the [task analysis](task-analysis.md)
and the roadmap's examples, and are confirmed or adjusted once, after the research synthesis, before
the [benchmark](../testing/usability-benchmark/README.md) starts.

**Status:** measured. The targets were kept unchanged after the research synthesis, then measured
with nine participants in the [benchmark](../testing/usability-benchmark/report.md) (December 2026,
version 1.0). **Ten of eleven are met; U1 is missed.** Times are self-timed; completion counts only
unaided success.

| ID | Task | Target | Measured by | Result | Met? |
| --- | --- | --- | --- | --- | --- |
| U1 | Find the next deadline | 80% of first-time users, within 10 seconds of Today appearing, without help | T1 time and outcome | 9/9 completed, median 9 s; but only 6/9 (67%) within 10 s. All three over 10 s were on phones (11, 12, 14 s) | **Missed** |
| U2 | Find the exact file name | 90% find the correct name and constraints without a critical error | T2 outcome | 9/9 (100%), median 16 s | Met |
| U3 | Week and month on the Timeline | 90% without help | T3 outcome | 9/9 (100%), median 13 s | Met |
| U4 | Plan and move two hours | 80% by touch or keyboard, without losing the task | T4 outcome and errors | 8/9 (89%), median 27.5 s; one failure and one wrong drop, both dragging on a phone (P17, now fixed) | Met, with a fix |
| U5 | Read unread announcements | 90% find every unread announcement | T5 outcome | 9/9 (100%), median 9 s | Met |
| U6 | Join or create a study group | 80% complete the action and understand the result | T6 outcome | 8/8 attempted (100%), one skipped; 8/9 (89%) of all participants | Met |
| U7 | Urdu and back, dark theme | 90% change both and recognise the result | T7 outcome | 9/9 (100%), median 14 s | Met |
| U8 | Search | 90% open the right item | T8 outcome | 9/9 (100%), median 19 s | Met |
| U9 | Phone use | No sideways scrolling on any core page at phone width | End-to-end tests | Met in the tests; no participant reported sideways scrolling | Met |
| U10 | Overall | SUS median of 68 or more (the commonly used average) | SUS on the evaluation page | Median 77.5, mean 75.8, range 60–90, n = 9 (phones 70, laptops 82.5) | Met |
| U11 | Compared with the usual way | Sabaq is faster on at least four of the six matched tasks | Benchmark time medians | Faster on 6 of 6; median saving 26.5–67.5 s; faster for every participant on all 46 completed pairs | Met |

**U1 missed.** The task itself worked (everyone found the right deadline), but phone users took
11–14 seconds, which includes reading the task and, for some, a slow first load (P11). The change
planned is load time on phones, then re-measuring; see the
[iteration log](../testing/usability-benchmark/iteration-log.md).

**Who the targets were met for.** The three students without a technical background had the
lowest SUS scores (60, 65, 70) and the slowest Sabaq times; U10 is met overall but only at the
average for phone users. The [primary persona](personas.md) is that student, so the next round
should check the phone fixes with them first.

## Rules

- Success, partial success and failure are defined in the
  [benchmark outcomes](../testing/usability-benchmark/README.md#outcomes).
- Help given counts as "completed with help", never as success.
- A missed target is reported as missed and leads to a change in the
  [iteration log](../testing/usability-benchmark/iteration-log.md).
