# Task analysis

Hierarchical task analyses of Sabaq's core workflows, as implemented in version 1.0. Each lists the
precondition, the steps (user action → system response), decisions, alternate paths and likely
errors. Each is now checked against what nine participants did in the
[benchmark](../testing/usability-benchmark/report.md) and wrote in their routine notes
([affinity map](../research/synthesis/affinity-map.md)): **Today's way** is how they do it now,
**Measured** is what happened in Sabaq. Personas: [personas](personas.md).

## 1. Find the next deadline

- **Precondition:** signed in, member of at least one class.
- **Steps:** open Sabaq → Today shows the next deadline first, with course, due time and a
  countdown → open it → the task page shows details and how to submit.
- **Decision:** if overdue items exist, they appear above upcoming work.
- **Alternate:** Timeline list view; the command palette.
- **Errors:** confusing due time with class time; offline data out of date (the offline notice
  shows when it was saved).
- **Links:** RQ1, H1 · target U1.
- **Today's way (B1):** scroll the class group and the LMS; median 53 s (P1-02, P4-01).
- **Measured:** T1 9/9, median 9 s; 6/9 within 10 s (target U1 missed on phones). E1 found the next deadline repeated in "Due today" (problem P7).

## 2. Understand the submission requirements

- **Precondition:** a task with submission rules.
- **Steps:** open the task → "How to submit" shows the rule in words and the student's exact file
  name, accepted types, size limit, channel and late policy → optionally drop the file into the
  Submission Checker → each check shows pass, note, check or problem with the exact fix → the
  result says the file is not submitted yet.
- **Decision:** if the profile lacks a detail the rule needs (for example the student ID), the
  checker asks for it instead of guessing.
- **Errors:** renaming a file instead of exporting it (the checker detects the real content);
  thinking a passed check means submitted (addressed by N1).
- **Links:** RQ2, H2 · target U2.
- **Today's way (B2):** hunt through the lab manual or PDF; median 72.5 s, 8/9 (P3-03, P5-02).
- **Measured:** T2 9/9, median 16 s. The checker caught a real wrong name (O3-01). New error: the checker needed the student ID saved in Profile first (O3-02; problem P13).

## 3. Create and manage personal tasks

- **Steps:** "Add a personal task" → title, course (optional), due date → saved to Today and the
  Timeline → mark done → toast with Undo.
- **Alternate:** delete, with undo.
- **Errors:** wrong date; marking the wrong task done (undo).
- **Links:** RQ5, H5.

## 4. View weekly and monthly timelines

- **Steps:** open Timeline → List, Week or Month → Previous, Today, Next → filter by class, course
  or kind.
- **Errors:** losing track of the current period (Today button); hidden done items (the "Show done"
  switch).
- **Links:** RQ3, H3 · target U3.
- **Today's way (B3):** reconstruct the week from chat and LMS; median 80 s, 8/9 (P6-02).
- **Measured:** T3 9/9, median 13 s. Asked for: an export link on the Timeline (problem P19).

## 5. Create and move planner blocks

- **Steps:** open Planner → choose a task → drag it into a time, or use "Plan" with the keyboard →
  set two hours → move it by dragging or with the keyboard → a class clash is warned → undo or redo.
- **Alternate:** keyboard only; on touch screens, tap the block and use the move buttons; on phones two tasks show first, with "Show all".
- **Errors:** dropping at the wrong time on a touch screen; missing the clash warning.
- **Links:** RQ3 · target U4.
- **Today's way (B4):** three of nine skipped it because they do not plan study time (P8-03); the six who did took a median of 54 s.
- **Measured:** T4 8/9, median 27.5 s. On phones, dragging scrolled the page or dropped the block at the wrong time (O5-02, O6-01). Changed: the block's form now has one-tap "1 hour earlier / later" and "Day before / after" buttons, which is the touch path.

## 6. Read announcements

- **Steps:** Inbox shows unread counts → open an announcement → structured details (type, course,
  date) → a deadline announcement links to its task → it counts as seen once on screen.
- **Errors:** missing an edit (edit history is shown); reading "seen" as "read closely" (the
  receipts explain the difference).
- **Links:** RQ4, H4 · target U5.
- **Today's way (B5):** scroll back through the group; median 40.5 s, 8/9 (P3-02).
- **Measured:** T5 9/9, median 9 s.

## 7. Search for older messages

- **Steps:** Ctrl+K on a laptop, or the search button on a phone → type → results grouped by pages,
  actions, tasks, announcements, classes and groups → open one.
- **Errors:** not knowing search exists (help and tour mention it).
- **Links:** RQ1 · target U8.
- **Today's way (B6):** WhatsApp search, which fails on screenshots and voice notes; median 86.5 s, 8/9 (P7-04).
- **Measured:** T8 9/9, median 19 s; search was the most liked feature (O1-01, E7).

## 8. Join or create a study group

- **Steps:** Study groups → choose a course → groups ranked by timetable fit and room → join, or
  request to join → or create a group with suggested free times.
- **Alternate:** withdraw a request.
- **Errors:** misreading fit; an uncertain request state (shown on the card).
- **Links:** RQ3 · target U6.
- **Measured:** T6 8/8 attempted, median 20 s. Asked for: a free-day filter and a contact link (O9-02).

## 9. Switch language and theme

- **Steps:** Settings → Language: Urdu → the interface turns right to left → back to English →
  Theme: dark (or high contrast) → saved to the account.
- **Errors:** not finding Settings on a phone; mixed-direction text.
- **Links:** RQ6 · target U7.
- **Measured:** T7 9/9, median 14 s. On a phone, the Display and Settings icons were confused (O4-01; problem P14); formal Urdu labels slowed recognition (O5-01; problem P16).

## 10. Understand notifications and reminders

- **Steps:** the bell shows new items → open the notification center → each links to its source →
  Settings: reminders per kind, quiet hours, focus mode, optional e-mail digest.
- **Errors:** expecting notifications during quiet hours (they wait and arrive afterwards, as the
  setting says).
- **Links:** RQ1, RQ6.
