# Task analysis

Hierarchical task analyses of Sabaq's core workflows, as implemented in version 1.0. Each lists the
precondition, the steps (user action → system response), decisions, alternate paths and likely
errors. They are checked against people's real behaviour in the think-aloud sessions and revised
where people work differently. Personas: [provisional personas](personas.md).

## 1. Find the next deadline

- **Precondition:** signed in, member of at least one class.
- **Steps:** open Sabaq → Today shows the next deadline first, with course, due time and a
  countdown → open it → the task page shows details and how to submit.
- **Decision:** if overdue items exist, they appear above upcoming work.
- **Alternate:** Timeline list view; the command palette.
- **Errors:** confusing due time with class time; offline data out of date (the offline notice
  shows when it was saved).
- **Links:** RQ1, H1 · target U1.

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

## 5. Create and move planner blocks

- **Steps:** open Planner → choose a task → drag it into a time, or use "Plan" with the keyboard →
  set two hours → move it by dragging or with the keyboard → a class clash is warned → undo or redo.
- **Alternate:** keyboard only; on phones two tasks show first, with "Show all".
- **Errors:** dropping at the wrong time on a touch screen; missing the clash warning.
- **Links:** RQ3 · target U4.

## 6. Read announcements

- **Steps:** Inbox shows unread counts → open an announcement → structured details (type, course,
  date) → a deadline announcement links to its task → it counts as seen once on screen.
- **Errors:** missing an edit (edit history is shown); reading "seen" as "read closely" (the
  receipts explain the difference).
- **Links:** RQ4, H4 · target U5.

## 7. Search for older messages

- **Steps:** Ctrl+K on a laptop, or the search button on a phone → type → results grouped by pages,
  actions, tasks, announcements, classes and groups → open one.
- **Errors:** not knowing search exists (help and tour mention it).
- **Links:** RQ1 · target U8.

## 8. Join or create a study group

- **Steps:** Study groups → choose a course → groups ranked by timetable fit and room → join, or
  request to join → or create a group with suggested free times.
- **Alternate:** withdraw a request.
- **Errors:** misreading fit; an uncertain request state (shown on the card).
- **Links:** RQ3 · target U6.

## 9. Switch language and theme

- **Steps:** Settings → Language: Urdu → the interface turns right to left → back to English →
  Theme: dark (or high contrast) → saved to the account.
- **Errors:** not finding Settings on a phone; mixed-direction text.
- **Links:** RQ6 · target U7.

## 10. Understand notifications and reminders

- **Steps:** the bell shows new items → open the notification center → each links to its source →
  Settings: reminders per kind, quiet hours, focus mode, optional e-mail digest.
- **Errors:** expecting notifications during quiet hours (they wait and arrive afterwards, as the
  setting says).
- **Links:** RQ1, RQ6.
