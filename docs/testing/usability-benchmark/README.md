# Usability benchmark (M29)

A comparison of the same academic tasks done two ways: in each participant's usual tools (chat
groups, the learning management system, PDF handouts, calendars, notes) and in Sabaq. It measures
completion, time, errors and the System Usability Scale (SUS).

**Status:** complete. Nine participants (E1–E9) ran the self-run sessions in December 2026; the
results are in the [report](report.md) and the changes in the [iteration log](iteration-log.md).

| File | Contents |
| --- | --- |
| This page | Protocol, tasks, success criteria, errors, timing, data sheet, SUS |
| [Report](report.md) | The results: completion, time, errors and SUS from E1–E9 |
| [Report template](report-template.md) | The structure of the benchmark report |
| [Iteration log](iteration-log.md) | Problem → change → verification, for the second formative round |

## Question

Do participants complete core academic-information tasks more often, faster and with fewer errors
in Sabaq than in the tools they already use?

## Participants

- At least **six**, aiming for nine: phone and laptop users, technical and non-technical.
- Each gets a code (E1, E2…). Names stay in the private key, never in this repository
  ([consent and privacy](../../research/consent-and-privacy.md)).
- Record the actual device, browser, connection and language. Do not assume them.

## Instrument

The [self-run evaluation page](https://sabaq-study.vercel.app/evaluate.html) runs the whole
session on the participant's own phone or laptop. It times each task with Start and Done (or
"Couldn't"), asks the ten SUS statements, scores them, collects comments and a 0–10 rating, and
builds one message carrying only the participant's code. Answers stay in the browser until the
participant sends the message. A moderator may run the same tasks in person with a stopwatch.

## Order

Alternate the order to reduce learning effects: odd codes do the usual way first, even codes do
Sabaq first. Record the order actually used.

## Matched tasks

| Pair | Usual way | Sabaq | Success criterion |
| --- | --- | --- | --- |
| B1 · T1 | Find what is due next across all courses | On Today, find what is due next | Correct task, course and due date and time |
| B2 · T2 | Find the file-naming rule for the latest lab or assignment | Open that task and find the exact file name | Correct file name, type and size rules, and where to submit |
| B3 · T3 | Find this week's deadlines, then this month's | On the Timeline, find this week's deadlines, then the month view | All deadlines in the period identified |
| B4 · T4 | Plan two hours of study for a task, then move it | In the Planner, plan two hours, then move it | A two-hour block at the final time chosen |
| B5 · T5 | Find the latest unread announcements | In the Inbox, read the unread announcements | Every unread announcement found and understood |
| B6 · T8 | Find one specific old message or rule by searching | Search for it (Ctrl+K, or the search button on a phone) | The right item opened |
| — · T6 | (no fair baseline) | Join or create a study group | A group joined, requested or created |
| — · T7 | (no fair baseline) | Switch to Urdu and back, and turn on the dark theme | Both changed and the result recognised |

T6 and T7 are Sabaq-only and are never used in a time comparison. If a baseline task does not
apply to someone (for example, they never plan study time), record "not applicable" instead of a
time.

## Outcomes

| Outcome | Meaning |
| --- | --- |
| Completed | Success criterion met without help |
| Completed with help | Met after a hint; reported separately, never merged |
| Not completed | "Couldn't", or a wrong answer |
| Not applicable | The task does not exist in this person's usual tools |
| Blocked by environment | The server, network or demo data failed; excluded and reported |

## Errors

An error is a wrong answer (wrong date, course, file name or time), a wrong turn that has to be
undone, or a failed action. Count the same way in both conditions, and record whether the
participant recovered alone. Do not blame the interface for errors caused by unclear source
information or a failed network without evidence.

## Timing

Time runs from Start (task read, ready to begin) to Done or "Couldn't". The self-run page uses the
browser clock and depends on the participant pressing the buttons, so its times are
**self-timed** and are reported as such. Server delays are not removed; they are noted.

## Data sheet

One row per participant, condition and task.

| Code | Order | Condition | Task | Tools used | Outcome | Seconds | Errors | Help | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E_ | 1 | Usual way | B1 | WhatsApp, PDF | Completed | — | 0 | No | Example row format, not data |

## SUS

The ten standard statements (Brooke, 1996), each answered from 1 (strongly disagree) to 5
(strongly agree), after the participant has used Sabaq. The evaluation page words them for Sabaq
without changing their meaning.

1. I think I would like to use Sabaq often.
2. I found Sabaq unnecessarily complicated.
3. I thought Sabaq was easy to use.
4. I think I would need help from a technical person to use Sabaq.
5. I found the different parts of Sabaq worked well together.
6. I thought there was too much inconsistency in Sabaq.
7. I think most people would learn to use Sabaq very quickly.
8. I found Sabaq very awkward to use.
9. I felt very confident using Sabaq.
10. I needed to learn a lot of things before I could get going with Sabaq.

**Scoring:** odd items score the answer minus 1; even items score 5 minus the answer; the sum
times 2.5 gives 0–100. A score is not a percentage. Report each participant's score, the median
and the range with the sample size. SUS is only asked about Sabaq; a collection of unrelated tools
has no single SUS score.

## Analysis

- **Completion rate** per task and condition: completed ÷ valid attempts × 100.
- **Time:** median and range of completed attempts, with the count that failed shown beside it.
- **Time saved**, matched pairs only: usual median − Sabaq median.
- **Errors:** total and per attempt, by type.
- Charts: paired dots per participant for each matched task; completion bars; SUS dots with the
  median.

## Evidence

| Requirement | Status |
| --- | --- |
| Six or more completed participants | Met: nine ([report](report.md#1-participants)) |
| Matched tasks timed in both conditions | Met: six pairs, 46 paired attempts |
| SUS answers from every participant | Met: nine, median 77.5 |
| Second formative round with iteration log | Met ([iteration log](iteration-log.md)) |

Automated browser tests are never counted as participants.
