# Design-team review (E0)

The design team's own heuristic evaluation, done before the invited evaluators see the app, so that
their time goes on problems the team could not see for itself. It is a self-review by the people
who built Sabaq and is reported as such: it does not replace the invited evaluators (E1 onwards).

## How it was done

- **When:** December 2026, on the production build of the app with the demo class, and again
  on the live site from a phone on mobile data (P8–P10).
- **Who:** the design team, as E0 (technical).
- **How:**
  - Every main screen was captured at desktop size (1280 × 800) and on a phone (Pixel 7):
    sign-in, sign-up, welcome, Today, Timeline (week and month), a task, Inbox, Classes, a class
    and its workload, Planner, Study groups, a group, Notifications, Settings, Join, the missing
    page, and the command palette.
  - Fresh student accounts were used: one that had not finished the welcome steps and one that
    had.
  - Each screen was judged against the ten heuristics, following the scenarios in the
    [README](README.md).

## Problems found

| ID  | Where                                | Problem                                                                                                                                                                               | Heuristic | Severity | Status                                         |
| --- | ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- | -------- | ---------------------------------------------- |
| P1  | Task page, "How to submit"           | The file-name rule was shown in its raw form, `Lab{TASK_NO}_{STUDENT_ID}`. Braces and capitalised codes mean nothing to students.                                                     | H2        | 3        | Fixed                                          |
| P2  | Every page after signing up          | The "Confirm your e-mail address" banner sat at the top of every page, including the planner and class pages where people work, and could not be put off.                             | H8, H3    | 2        | Fixed                                          |
| P3  | Today                                | The tour offer, the install offer and the "Finish setting up" card all came before the next deadline, so the most important thing on the page was pushed down.                        | H8        | 2        | Fixed                                          |
| P4  | Planner, on a phone                  | "Work to plan" listed five tasks above the day, so on a phone the day itself started below the fold.                                                                                  | H8, H7    | 2        | Fixed                                          |
| P5  | Search and commands, on a phone      | The palette could be closed with Escape or by tapping outside it, but it covers almost the whole screen on a phone and had no visible way out.                                        | H3        | 2        | Fixed                                          |
| P6  | A class, as a student                | The full invite card (join code, copy, QR code) came before the tabs. Students can invite classmates, but they open a class to read its announcements.                                | H8        | 1        | Fixed                                          |
| P7  | Today, "Due today"                   | The next deadline appears both in the "Next deadline" card and in the "Due today" list.                                                                                               | H8        | 1        | Not changed                                    |
| P8  | Sign-up on the live site, on a phone | "Creating your account…" spun for about two minutes. The account was created, but nothing said so, and it looked broken.                                                              | H1, H9    | 4        | Fixed                                          |
| P9  | Confirming the e-mail address, live  | No confirmation e-mail arrived, so the address could not be confirmed and a forgotten password could not be reset.                                                                    | H9        | 4        | Fixed in code; live once the e-mail key is set |
| P10 | The live site, on a phone            | It felt slow. The first visit after a quiet spell waited up to a minute for the server to wake, and visitors who had never signed in waited for a session check that could only fail. | H1        | 3        | Fixed                                          |

## What was changed

- **P1.** The rule is now shown in words. Fixed text stays as it is, and each detail to fill in is
  a labelled chip, so it reads "Lab [task number] \_ [student ID]". The student's own exact file
  name, ready to copy, still comes first. The chips are translated in Urdu.
- **P2.** The banner now shows only on Today and Settings. It has a "Remind me later" button that
  hides it for seven days and says so. It never hides from Settings, where confirming an address
  belongs.
- **P3.** On Today the next deadline now comes straight after the greeting, and the offers come
  after it.
- **P4.** On a phone, two tasks are listed and the rest are behind "Show all". Desktop still lists
  five, in a column beside the week.
- **P5.** The palette now has a Close button beside the result count. It is a full-size touch
  target on phones.
- **P6.** For students, the invite is folded into "Invite classmates" and opens with a tap.
  People who manage the class still see the full card, with "Get a new code".
- **P8.** Creating an account no longer waits for the confirmation e-mail. The e-mail is sent
  in the background, and a delivery problem is logged for the team instead of holding up the
  person. The cause was that the host blocks the ports that e-mail servers (SMTP) use, so every
  attempt waited for a time-out.
- **P9.** E-mail now goes through Brevo's web API over HTTPS, which the host allows, with a
  10-second limit; SMTP stays available for hosts that allow it.
- **P10.** A scheduled job asks the server for its health every 10 minutes, so it no longer
  sleeps. A device that has never signed in no longer asks for a session at all: the sign-in page
  appears at once, even if the server is waking. On the live site Lighthouse's simulated
  mid-range phone scores 95–96 for performance and 100 for accessibility at best; over five later runs the median was 91 (see [performance](../performance.md#on-the-live-site)).
- **P7, not changed.** The card is the summary of what to do next. The list is the full day, with
  the tick box to mark it done. Taking the task out of the list would make the "Due today" count
  wrong and move the place where people tick work off. To be checked with the invited
  evaluators.

## How the changes were checked

| ID  | Check                                                                                                                                   |
| --- | --------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | Unit test: the rule reads "Lab task number \_ student ID \_ section" and contains no braces                                             |
| P2  | Unit test: the banner is hidden on other pages and stays away for a week once put off. End-to-end: hidden after sign-up, shown on Today |
| P3  | The Today unit tests, and the full end-to-end suite on desktop and phone                                                                |
| P4  | Unit test: two tasks are listed on a phone, with "Show all 4"                                                                           |
| P5  | Unit test: the Close button closes the palette                                                                                          |
| P6  | Unit test: a student sees "Invite classmates", folded, with no "Get a new code"; tapping it shows the code                              |
| P8  | API test: an account is created at once even when the mail server never answers, and a failed delivery is logged                        |
| P9  | Unit tests of sending through Brevo's API, its refusal message and the sender address; to confirm live by signing up                    |
| P10 | Unit test: no session request on a device that has never signed in. Live: the health check answers warm in about 0.4 s                  |

Every page still passes the automated accessibility audit on desktop and phone.

## What works well

Strengths the team found, to keep and to check with the invited evaluators:

- **Status.** Countdowns ("in 15 hours"), overdue items in red with a word as well as a colour,
  and unread counts on the Inbox.
- **Submitting.** The exact file name for this student is ready to copy. The file checker catches
  a wrong name, type or size before submitting.
- **Undo.** The planner has undo and redo, and deleting is undoable instead of confirmed.
- **Keyboard and search.** Ctrl+K for everything, and the planner works fully with the keyboard.
- **Language.** Urdu with right-to-left layout throughout, and dates in the person's own time zone.
