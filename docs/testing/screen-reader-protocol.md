# Screen-reader pass: protocol

Automated checks find about a third of accessibility problems. This protocol covers what only a
person with a screen reader can judge: whether every page makes sense when heard, in order, and
whether every task can be finished without seeing the screen.

Record results in the table at the end. Write down only what was observed; an untested cell stays
empty.

## Set-up

| Platform          | Screen reader                     | Browser          |
| ----------------- | --------------------------------- | ---------------- |
| Windows           | NVDA (latest)                     | Chrome, Firefox  |
| Android           | TalkBack                          | Chrome           |
| iPhone            | VoiceOver                         | Safari           |
| macOS (optional)  | VoiceOver                         | Safari           |

- Use a fresh account for each run (sign up with a new address), never the shared demo accounts.
- Join the demo class with the code `NRTH-5A26` (Classes → Join a class), so pages have content.
- Run once in English and, for at least one platform, once in Urdu.
- Do not look at the screen during the tasks (turn the screen curtain on: NVDA+Ctrl+Esc, or
  VoiceOver's three-finger triple tap).

## Tasks

Each task starts on Today. A task passes when it is finished without sighted help and every control
used was announced with a name, a role and its state.

1. **Find what is due.** Find the next deadline and say its course and due date.
2. **Open a task and mark it done.** Open that task, mark it done, then undo.
3. **Add a personal task** for Friday, with a title and the type "Quiz".
4. **Read an announcement** in the inbox and acknowledge it.
5. **Switch the timeline** to the week view and move to the next week.
6. **Join a study group** in the class.
7. **Change a display setting:** turn on high contrast, then return to the system theme.
8. **Search** with the command palette (Ctrl+K) for a course and open it.
9. **Sign out**, then sign in again with a wrong password, and hear the error.

## What to listen for

- Each page announces its title, and its main heading is reached with the heading key (H).
- Landmarks (banner, navigation, main) are present and named; the skip link works.
- Buttons, links, tabs and menus announce their role and state (pressed, selected, expanded).
- Dialogs and sheets move focus inside, keep it there, and return it on close.
- Toasts and form errors are announced without moving focus.
- Lists announce how many items they hold; dates and times are read in full.
- In Urdu, text is read in Urdu with the right direction, and numbers and dates make sense.

## Results

| Task | NVDA + Chrome | NVDA + Firefox | TalkBack | VoiceOver iOS | Notes |
| ---- | ------------- | -------------- | -------- | ------------- | ----- |
| 1    |               |                |          |               |       |
| 2    |               |                |          |               |       |
| 3    |               |                |          |               |       |
| 4    |               |                |          |               |       |
| 5    |               |                |          |               |       |
| 6    |               |                |          |               |       |
| 7    |               |                |          |               |       |
| 8    |               |                |          |               |       |
| 9    |               |                |          |               |       |

Every problem found becomes an issue labelled `accessibility`, linked here, and is re-tested after
the fix.
