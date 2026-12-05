# Heuristic evaluation

A heuristic evaluation is an expert review: a few evaluators each go through the live app on their
own, judge it against ten well-known usability principles, and rate how bad each problem is. Their
lists are then merged, discussed in a debrief, and turned into changes. It finds many problems
cheaply, before (and alongside) testing with students on real tasks.

Sabaq is reviewed by a mix of **technical evaluators** (people who build or design software) and
**non-technical evaluators** (students and staff who would use it). Technical evaluators catch
problems of consistency, error handling and standards; non-technical evaluators catch wording,
jargon and anything that only makes sense if you already know how the app works.

| Document                                    | Use                                                             |
| ------------------------------------------- | --------------------------------------------------------------- |
| [Evaluation form](evaluation-form.md)       | One copy per evaluator: their problems, likes and suggestions   |
| [Design-team review](design-team-review.md) | The design team's own evaluation (E0), with what was changed    |
| [Aggregated results](results.md)            | Every problem from every evaluator, the matrix, and the debrief |

## Evaluators

Evaluators are known by a code only (see [consent and privacy](../../research/consent-and-privacy.md)).
Names are never written in this repository.

| Code  | Who                                    | Background                         |
| ----- | -------------------------------------- | ---------------------------------- |
| E0    | The design team (self-review)          | Technical                          |
| E1–E9 | Invited evaluators, each working alone | Six technical, three non-technical |

More evaluators are added as E10, E11 and so on.

## Running it remotely

Evaluators who cannot meet in person use the self-run page on the live app,
[sabaq-study.vercel.app/evaluate.html](https://sabaq-study.vercel.app/evaluate.html). It times
six tasks in the evaluator's usual tools and eight in Sabaq (six of them matched pairs), asks the ten System Usability Scale
statements (scored with the standard formula), collects likes, problems, suggestions and a rating,
and builds one message for the evaluator to send back. Answers stay in their browser until they
send it, and the message carries only their code. The returned messages feed the matrix in
[results](results.md) and the benchmark in M29.

## How a session runs

1. **Briefing (5 minutes).** The evaluator is told what Sabaq is for, who uses it, and how the
   evaluation works. They get the ten heuristics, the severity scale and a blank form. They are
   told the app is being tested, not them, and that they can stop at any time.
2. **Evaluation (30–45 minutes, alone).** The evaluator goes through the app at least twice: once
   to get a feel for it, then screen by screen against the heuristics. They use a demo student
   account on their own phone or laptop, following the scenarios below, and are free to explore.
   Every problem goes on the form with where it is, which heuristic it breaks, and a severity.
   The observer does not help, except to answer questions about the domain.
3. **Likes and suggestions (5 minutes).** On the same form: what they liked and would keep, the
   pros and cons overall, and what they would change first.
4. **Aggregation.** The design team merges all forms into one list (the same problem found by two
   evaluators becomes one row), and builds the issues × evaluators matrix in
   [results](results.md).
5. **Debrief.** Evaluators and the design team go through the merged list together, agree on the
   final severity of each problem, and suggest fixes. Disagreements are written down.
6. **Iteration.** Each problem gets a decision: fixed (with the change and how it was checked),
   planned, or not changed (with the reason). The result goes in the iteration log.

## Scenarios

Evaluators use these as a route through the app, not as a test of speed.

1. Create an account and join the class with code `NRTH-5A26`.
2. On Today, find what is due next and how you would submit it.
3. Open that task and work out the exact file name you must use.
4. Find this week's deadlines on the Timeline, then look at the month.
5. Plan two hours of study for a task this week in the Planner, then move it.
6. Read the unread announcements in the Inbox and mark one as done.
7. Join or create a study group.
8. Change the language to Urdu and back, and switch on the dark theme.
9. Find something with the search (Ctrl+K, or the search button on a phone).

## The ten heuristics

Jakob Nielsen's ten usability heuristics, with what each means for Sabaq.

| #   | Heuristic                                              | In Sabaq, for example                                                    |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------ |
| H1  | Visibility of system status                            | Saving, offline, sync, unread counts and countdowns are always clear     |
| H2  | Match between the system and the real world            | Words students use, dates in their time zone, no internal codes          |
| H3  | User control and freedom                               | Undo, cancel, close and back work everywhere                             |
| H4  | Consistency and standards                              | The same action looks and is named the same on every page                |
| H5  | Error prevention                                       | Rules checked before submitting, confirmations before deleting           |
| H6  | Recognition rather than recall                         | Options are visible; nothing must be remembered between screens          |
| H7  | Flexibility and efficiency of use                      | Shortcuts and search for frequent users, without getting in anyone's way |
| H8  | Aesthetic and minimalist design                        | Only what matters on each screen, most important first                   |
| H9  | Help users recognize, diagnose and recover from errors | Error messages say what happened and what to do, in plain words          |
| H10 | Help and documentation                                 | The tour and help are there when needed and easy to find                 |

## Severity scale

| Rating | Meaning                                   |
| ------ | ----------------------------------------- |
| 0      | Not a usability problem                   |
| 1      | Cosmetic: fix only if there is time       |
| 2      | Minor: low priority to fix                |
| 3      | Major: important to fix, high priority    |
| 4      | Catastrophe: must be fixed before release |

Severity combines how often the problem happens, how badly it affects people when it does, and
whether they can get past it once they know about it.
