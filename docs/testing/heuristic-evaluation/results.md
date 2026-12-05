# Heuristic evaluation results

Every problem from every evaluator, merged into one list. It is filled in from the evaluators'
forms as they come back; nothing here is written on an evaluator's behalf.

**Status:** the design-team review (E0) is complete. The invited evaluators (E1–E9: six technical, three non-technical, on laptops and phones)
have been invited; their forms are added here as they come back. The design team's
[nine-perspective inspection](nine-perspective-inspection.md), from the nine reviewer profiles, is
kept separately because it is not a set of evaluators' forms.

## Evaluators

| Code | Background              | Device            | Date          | Form received |
| ---- | ----------------------- | ----------------- | ------------- | ------------- |
| E0   | Technical (design team) | Desktop and phone | December 2026 | Yes           |
| E1   | Technical               | Laptop            |               | Not yet       |
| E2   | Technical               | Laptop            |               | Not yet       |
| E3   | Technical               | Laptop            |               | Not yet       |
| E4   | Non-technical           | Phone             |               | Not yet       |
| E5   | Non-technical           | Phone             |               | Not yet       |
| E6   | Non-technical           | Phone             |               | Not yet       |
| E7   | Technical               | Laptop            |               | Not yet       |
| E8   | Technical               | Phone             |               | Not yet       |
| E9   | Technical               | Phone             |               | Not yet       |

## Merged problems

Severity is the rating agreed at the debrief. Until then it is the highest rating any evaluator
gave. Problems P1–P10 come from the [design-team review](design-team-review.md); P8–P10 were found
on the live site, on a phone.

| ID  | Problem                                               | Heuristic | Severity | Status                                         |
| --- | ----------------------------------------------------- | --------- | -------- | ---------------------------------------------- |
| P1  | File-name rule shown as raw placeholders              | H2        | 3        | Fixed                                          |
| P2  | E-mail banner on every page, with no way to put off   | H8, H3    | 2        | Fixed                                          |
| P3  | Offers above the next deadline on Today               | H8        | 2        | Fixed                                          |
| P4  | Phone planner: the day starts below the fold          | H8, H7    | 2        | Fixed                                          |
| P5  | No visible way to close the palette on a phone        | H3        | 2        | Fixed                                          |
| P6  | Full invite card above a student's announcements      | H8        | 1        | Fixed                                          |
| P7  | Next deadline repeated in "Due today"                 | H8        | 1        | Not changed                                    |
| P8  | Live sign-up spins for two minutes                    | H1, H9    | 4        | Fixed                                          |
| P9  | No confirmation e-mail arrives                        | H9        | 4        | Fixed; confirmed on the live site              |
| P10 | Slow on phones: server waking, needless session check | H1        | 3        | Fixed                                          |

## Issues × evaluators

An X means the evaluator found that problem. It shows which problems many people hit, and how much
each evaluator added.

| Problem      | E0  | E1  | E2  | E3  | E4  | E5  | E6  | E7  | E8  | E9  | Found by |
| ------------ | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | -------- |
| P1           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P2           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P3           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P4           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P5           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P6           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P7           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P8           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P9           | X   |     |     |     |     |     |     |     |     |     | 1        |
| P10          | X   |     |     |     |     |     |     |     |     |     | 1        |
| **Problems** | 10  |     |     |     |     |     |     |     |     |     |          |

## By heuristic and severity

| Heuristic | Problems | Highest severity |
| --------- | -------- | ---------------- |
| H1        | 2        | 4                |
| H2        | 1        | 3                |
| H3        | 2        | 2                |
| H7        | 1        | 2                |
| H8        | 6        | 2                |
| H9        | 2        | 4                |

## What evaluators liked

Collected from the "What works well" and "Pros" parts of each form, with the codes of everyone
who said it.

| Feature | Said by |
| ------- | ------- |
|         |         |

## Pros and cons

| Pros | Cons |
| ---- | ---- |
|      |      |

## Debrief

Date, who took part, the severities agreed, and any disagreements. To be held once the forms are
in.

## Iteration log

Each change made because of this evaluation: the problem, the change, and how it was checked.

| Problem | Change                                                                           | Checked by                | Date          |
| ------- | -------------------------------------------------------------------------------- | ------------------------- | ------------- |
| P1      | The rule is shown in words, with a labelled chip for each detail                 | Unit test                 | December 2026 |
| P2      | The banner shows on Today and Settings only, and can be put off for 7 days       | Unit and end-to-end tests | December 2026 |
| P3      | The next deadline comes before the offers on Today                               | Unit and end-to-end tests | December 2026 |
| P4      | Phones list two tasks to plan, with the rest behind "Show all"                   | Unit test                 | December 2026 |
| P5      | A Close button in the palette                                                    | Unit test                 | December 2026 |
| P6      | The invite is folded into "Invite classmates" for students                       | Unit test                 | December 2026 |
| P8      | Creating an account no longer waits for the e-mail; delivery problems are logged | API test                  | December 2026 |
| P9      | E-mail is sent through Brevo's HTTPS API, with a 10-second limit                 | Unit tests                | December 2026 |
| P10     | The server is kept awake; no session check on a device that never signed in      | Unit test; measured live  | December 2026 |
