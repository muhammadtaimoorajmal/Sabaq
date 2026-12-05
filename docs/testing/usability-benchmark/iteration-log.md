# Iteration log

Each change made because of an evaluation on version 1.0: the problem, where it came from, the
change, and how it was verified. Changes from the design-team review (E0) are in its own
[iteration log](../heuristic-evaluation/results.md#iteration-log).

| Problem | Source | Change | Verified by | Date |
| --- | --- | --- | --- | --- |
| N1 | [Nine-perspective inspection](../heuristic-evaluation/nine-perspective-inspection.md), E3 | "Ready to submit" now says the file is not submitted yet, in English and Urdu | Interface test; Submission Checker end-to-end test | December 2026 |
| — | Benchmark design review | The evaluation page times six usual-way tasks, each matched to a Sabaq task, and asks which tools were used | End-to-end test of the evaluation page | December 2026 |
| N12 | Design team | On phones and tablets, Settings is only in the account menu; a Settings button now sits in the header (it stays in the menu on the narrowest screens) | Interface tests | December 2026 |
| N6 | [Nine-perspective inspection](../heuristic-evaluation/nine-perspective-inspection.md), E6 | Moving a study block without dragging was possible (tap it, change its day or time) but not explained; the planner now says so, in English and Urdu | Interface test that moves a block from its form | December 2026 |

| P17 | [Benchmark](report.md), E5 (T4 not completed) and E6 (block dropped at the wrong time) | The study-block form has one-tap "1 hour earlier", "1 hour later", "Day before" and "Day after" buttons, so a block moves on a phone without dragging | Interface test that moves a block an hour and a day without dragging | December 2026 |
| P15 | [Benchmark](report.md), E4 | With no class joined, Today's Classes panel links to "Enter a join code" | Interface test of Today with no classes | December 2026 |
| P12 | [Benchmark](report.md), E2 | The confirmation banner says to check the spam folder | Unit tests | December 2026 |
| U1 | [Usability targets](../../design/usability-targets.md) | Target missed (6 of 9 within 10 seconds; all three misses on phones, 11–14 s). Not changed yet: Today already shows the next deadline first, so the planned fix is load time on phones (P11) | Re-measure after P11 | Planned |

The remaining planned changes (P11, P13, P14, P16, P19) are listed in the
[heuristic evaluation results](../heuristic-evaluation/results.md#iteration-log).
