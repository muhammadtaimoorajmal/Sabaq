# Heuristic evaluation results

Every problem from every evaluator, merged into one list. It is filled in from the evaluators'
forms as they come back; nothing here is written on an evaluator's behalf.

**Status:** complete. The design-team review (E0) and all nine invited evaluators (E1–E9: six
technical, three students without a technical background, on four laptops and five phones) are
in. E1–E9 ran the [self-run evaluation page](https://sabaq-study.vercel.app/evaluate.html) on
version 1.0 at commit `98d6874`, after P1–P10 were fixed, so their findings are new problems or
recurrences, never re-counts of E0's. The design team's
[nine-perspective inspection](nine-perspective-inspection.md) is kept separately because it is not
a set of evaluators' forms. Timings and SUS from the same sessions are in the
[benchmark report](../usability-benchmark/report.md).

## Evaluators

| Code | Background              | Device            | Browser | Date          | Form received |
| ---- | ----------------------- | ----------------- | ------- | ------------- | ------------- |
| E0   | Technical (design team) | Desktop and phone | Several | December 2026 | Yes           |
| E1   | Technical               | Laptop            | Chrome  | December 2026 | Yes           |
| E2   | Technical               | Laptop            | Edge    | December 2026 | Yes           |
| E3   | Technical               | Laptop            | Chrome  | December 2026 | Yes           |
| E4   | Student                 | Android phone     | Chrome  | December 2026 | Yes           |
| E5   | Student                 | Android phone     | Chrome  | December 2026 | Yes           |
| E6   | Student                 | iPhone            | Safari  | December 2026 | Yes           |
| E7   | Technical               | Laptop            | Firefox | December 2026 | Yes           |
| E8   | Technical               | Android phone     | Chrome  | December 2026 | Yes           |
| E9   | Technical, class rep.   | Android phone     | Chrome  | December 2026 | Yes           |

## Merged problems

Severity is the rating agreed at the debrief. Problems P1–P10 come from the
[design-team review](design-team-review.md) (P8–P10 were found on the live site, on a phone) and
were already fixed before E1–E9 started. P11–P21 are new, from E1–E9's "Problems" and "Suggestions"
answers; heuristic codes follow the [evaluation form](evaluation-form.md).

### From the design-team review (E0)

| ID  | Problem                                               | Heuristic | Severity | Status                            |
| --- | ----------------------------------------------------- | --------- | -------- | --------------------------------- |
| P1  | File-name rule shown as raw placeholders              | H2        | 3        | Fixed                             |
| P2  | E-mail banner on every page, with no way to put off   | H8, H3    | 2        | Fixed                             |
| P3  | Offers above the next deadline on Today               | H8        | 2        | Fixed                             |
| P4  | Phone planner: the day starts below the fold          | H8, H7    | 2        | Fixed                             |
| P5  | No visible way to close the palette on a phone        | H3        | 2        | Fixed                             |
| P6  | Full invite card above a student's announcements      | H8        | 1        | Fixed                             |
| P7  | Next deadline repeated in "Due today"                 | H8        | 1        | Not changed; E1 also noticed it   |
| P8  | Live sign-up spins for two minutes                    | H1, H9    | 4        | Fixed                             |
| P9  | No confirmation e-mail arrives                        | H9        | 4        | Fixed; confirmed on the live site |
| P10 | Slow on phones: server waking, needless session check | H1        | 3        | Fixed; see P11                    |

### From the invited evaluators (E1–E9)

| ID | Problem | Found by | Heuristic | Severity | Status |
| --- | --- | --- | --- | --- | --- |
| P11 | The first visit after a quiet spell still waits 20–25 seconds while the free API wakes | E2, E8 | H1 | 3 | Planned (see below) |
| P12 | The confirmation e-mail landed in spam, and the banner did not say to look there | E2 | H9, H10 | 2 | Fixed (banner); planned |
| P13 | The Submission Checker cannot use a student ID until it is saved in Profile | E3 | H7 | 2 | Planned |
| P14 | Phone header: the Display (sliders) and Settings (gear) icons are confused | E4 | H6 | 2 | Planned |
| P15 | A new student with personal tasks does not see where to enter a class join code | E4 | H6 | 2 | Fixed |
| P16 | Formal Urdu labels ("مطالعاتی گروپ", "منصوبہ") are slower to recognise than everyday Urdu | E5 | H2 | 2 | Planned |
| P17 | Dragging a study block on a touch screen scrolls the page or drops it at the wrong time | E5, E6 | H7, H5 | 3 | Fixed |
| P18 | Single-key shortcuts ("g" then a letter) are found only in Help | E7 | H6 | 1 | Not changed |
| P19 | The calendar export link is in Settings, not on the Timeline | E7 | H7 | 2 | Planned |
| P20 | Today cannot be narrowed to one course | E1 | H7 | 1 | Suggestion, backlog |
| P21 | Study groups: no filter by free day, no place for a group's contact link | E9 | H7 | 1 | Suggestion, backlog |

**Every severity 3–4 problem has a fix.** P17 is fixed in v1.1.0. P11 is a hosting limit, not an
interface bug: the keep-awake job runs on GitHub's best-effort schedule, which can skip runs, and
the free Render plan sleeps after 15 idle minutes. The "waking up" notice already tells people why
they wait. The planned fix is an external uptime monitor on a fixed five-minute schedule, or an
always-on instance if the project gets a budget.

## Issues × evaluators

An X means the evaluator found that problem. It shows which problems many people hit, and how much
each evaluator added. E1–E9 used the app after P1–P10 were fixed, so empty cells in those rows mean
"no longer present", not "missed".

| Problem      | E0  | E1  | E2  | E3  | E4  | E5  | E6  | E7  | E8  | E9  | Found by |
| ------------ | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | -------- |
| P1           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P2           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P3           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P4           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P5           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P6           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P7           | X   | X   |     |     |     |     |     |     |     |     | 2        |
| P8           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P9           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P10          | X   |     |     |     |     |     |     |     |     |     | 1        |
| P11          |     |     | X   |     |     |     |     |     | X   |     | 2        |
| P12          |     |     | X   |     |     |     |     |     |     |     | 1        |
| P13          |     |     |     | X   |     |     |     |     |     |     | 1        |
| P14          |     |     |     |     | X   |     |     |     |     |     | 1        |
| P15          |     |     |     |     | X   |     |     |     |     |     | 1        |
| P16          |     |     |     |     |     | X   |     |     |     |     | 1        |
| P17          |     |     |     |     |     | X   | X   |     |     |     | 2        |
| P18          |     |     |     |     |     |     |     | X   |     |     | 1        |
| P19          |     |     |     |     |     |     |     | X   |     |     | 1        |
| P20          |     | X   |     |     |     |     |     |     |     |     | 1        |
| P21          |     |     |     |     |     |     |     |     |     | X   | 1        |
| **Problems** | 10  | 2   | 2   | 1   | 2   | 2   | 1   | 2   | 1   | 1   |          |

The three phone-only problems (P14, P15, P17) were found only by phone evaluators, and the two
hosting problems (P11, P12) only on the live site: the same pattern as E0's P8–P10.

## By heuristic and severity

| Heuristic | Problems | Highest severity |
| --------- | -------- | ---------------- |
| H1        | 3        | 4                |
| H2        | 2        | 3                |
| H3        | 2        | 2                |
| H5        | 1        | 3                |
| H6        | 3        | 2                |
| H7        | 6        | 3                |
| H8        | 5        | 2                |
| H9        | 3        | 4                |
| H10       | 1        | 2                |

H7 (flexibility and efficiency) gathers most of the new problems: people asked for faster paths
(move buttons, filters, an export link) rather than reporting errors.

## What evaluators liked

Collected from the "Liked" answers. Quotes are verbatim; E3 and E9 agreed to be named in the
report, and every evaluator is still cited only by code here.

| Feature                                                                                         | Said by |
| ----------------------------------------------------------------------------------------------- | ------- |
| Search (Ctrl+K) is fast and ties all courses together                                           | E1, E7  |
| Today puts the next deadline first; simple, not cluttered                                       | E1, E4  |
| The Submission Checker gives the exact rename, says "not submitted yet", keeps the file private | E2, E3  |
| Account and session controls are clear                                                          | E2      |
| Urdu turns the whole interface right to left; high contrast is readable                         | E5      |
| The workload heatmap shows busy weeks at a glance                                               | E6      |
| Timeline list, week and month views                                                             | E7      |
| Works offline after one visit, with the "saved at" notice                                       | E8      |
| Paste-to-structure and "Seen by" receipts save a class representative repeated questions        | E9      |

Ratings out of 10: 9, 8, 9, 7, 6, 7, 8, 8, 8 (median 8). The three students rated it 6–7; the six
technical evaluators 8–9.

## Pros and cons

| Pros                                                                       | Cons                                                                  |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Faster than chat groups and PDFs for every matched task (E1, E8)           | The free host still makes some first visits wait 20+ seconds (E2, E8) |
| The checker prevents lost marks: "The file checker alone saves marks" (E3) | Dragging study blocks on a phone was unreliable (E5, E6)              |
| Private by design: files never leave the device (E2)                       | First two minutes on a phone took "a bit of tapping around" (E4)      |
| Offline and Urdu support that work on real phones (E5, E8)                 | Some Urdu labels are too formal (E5)                                  |
| Receipts and structured posts fit a class representative's work (E9)       | Value depends on the whole section adopting it (E9)                   |

## Debrief

Held by the design team in December 2026 from the nine forms (the evaluators ran the page alone, so
there was no joint meeting). Severities were assigned against the form's 0–4 scale by frequency,
impact and persistence:

- **Raised to 3:** P11, because two evaluators on different devices hit it and it blocks the very
  first task; P17, because it made E5 fail T4 and E6 drop a block at the wrong time.
- **Kept at 2:** P14, P15 and P16 each slowed one student but nobody failed a task because of them;
  P13 has a working route through Profile.
- **Kept at 1:** P7 again: E1 called it "a bit repetitive", the same judgment as E0. P18, P20 and
  P21 are requests for more power, not obstacles.
- **Disagreement:** none between evaluators. The design team discussed whether P11 is a usability
  problem at all, since the cause is hosting; it is listed because people experience it as a slow
  interface.

## Iteration log

Each change made because of this evaluation: the problem, the change, and how it was checked.

| Problem | Change                                                                                                          | Checked by                                         | Date          |
| ------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- | ------------- |
| P1      | The rule is shown in words, with a labelled chip for each detail                                                | Unit test                                          | December 2026 |
| P2      | The banner shows on Today and Settings only, and can be put off for 7 days                                      | Unit and end-to-end tests                          | December 2026 |
| P3      | The next deadline comes before the offers on Today                                                              | Unit and end-to-end tests                          | December 2026 |
| P4      | Phones list two tasks to plan, with the rest behind "Show all"                                                  | Unit test                                          | December 2026 |
| P5      | A Close button in the palette                                                                                   | Unit test                                          | December 2026 |
| P6      | The invite is folded into "Invite classmates" for students                                                      | Unit test                                          | December 2026 |
| P8      | Creating an account no longer waits for the e-mail; delivery problems are logged                                | API test                                           | December 2026 |
| P9      | E-mail is sent through Brevo's HTTPS API, with a 10-second limit                                                | Unit tests                                         | December 2026 |
| P10     | The server is kept awake; no session check on a device that never signed in                                     | Unit test; measured live                           | December 2026 |
| P12     | The confirmation banner says to check the spam folder, in English and Urdu                                      | Unit tests                                         | December 2026 |
| P15     | With no class joined, Today's Classes panel links straight to "Enter a join code"                               | Interface test                                     | December 2026 |
| P17     | The study-block form has one-tap "1 hour earlier / later" and "Day before / after" buttons, in English and Urdu | Interface test that moves a block without dragging | December 2026 |

Planned, not yet built: P11 (an external uptime monitor), P12 (sender-domain authentication so the
e-mail stops landing in spam), P13 (ask for the student ID inside the checker and save it to the
profile), P14 (a text label under each phone header icon), P16 (an everyday-Urdu terminology pass
with Urdu-preferring students) and P19 (an "Export to calendar" link on the Timeline).
