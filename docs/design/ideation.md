# Ideation and concept selection

Before committing to one structure, four genuinely different concepts were explored for the same
problem: course information arrives through chat groups, the LMS, PDFs and word of mouth, and
students miss deadlines, rules and clashes as a result ([vision](../vision.md)). The selection is
recorded in [DR-002](../decisions/DR-002-concept.md).

## Brainstorm log

The session started from the four problems in the vision and asked, for each, "how might we…?".
Ideas were written down without judging them, then grouped.

| How might we… | Ideas |
| --- | --- |
| …make sure no announcement is missed? | Pin important posts; unread counts; a daily summary; turn posts into tasks; "seen by" counts for the sender; e-mail digests; push reminders |
| …make submission rules impossible to miss? | Show the rule on the task; fill in the student's own file name; check the file before upload; a checklist per task; warn about the deadline while checking |
| …make workload visible? | A heatmap of busy days; warn the instructor when adding a deadline to a busy day; suggest lighter days; a weekly load score |
| …fit how classes already communicate? | Paste a chat message and fill a form from it; a chat bot that reads the group; forward an e-mail to Sabaq; a browser extension for the LMS |
| …help students act, not just know? | A "next deadline" card; plan study time against classes; study groups per course; calendar export |

Ideas rejected during grouping, and why:

- **A bot that reads the class chat group.** Reads people's messages without their consent and depends on a platform that does not offer this; paste-to-structure keeps the person in control instead.
- **A browser extension for the LMS.** Each institution's LMS differs, and it would not work on phones, where most students are.
- **A weekly load score.** A single number hides which day is heavy; the heatmap and its table show it.

## Concepts

Each concept answers the same question: *what does a student see first, and how does information
get in?*

### C1 · Chat-first

Sabaq is a class chat with structure added: messages can be marked as deadlines, and a side panel
lists them.

```mermaid
flowchart LR
    A["Class chat"] --> B["Mark a message as a deadline"] --> C["Side panel of deadlines"]
```

Storyboard: the class representative posts in the chat as usual → a student long-presses the
message and marks it as a deadline → it appears in the side panel → the student scrolls the chat
for the file-naming rule.

### C2 · Calendar-first

Sabaq is a shared academic calendar: every deadline and class is an event; announcements are
attached to events.

```mermaid
flowchart LR
    A["Month calendar"] --> B["Event"] --> C["Attached announcement and rules"]
```

Storyboard: the student opens the month view → finds Thursday crowded → opens each event to read
its rules → switches to the week to see today.

### C3 · Feed-first

Sabaq is an announcement feed: structured posts in time order, filterable by course; deadlines are
badges on posts.

```mermaid
flowchart LR
    A["Announcement feed"] --> B["Post with a deadline badge"] --> C["Rules in the post"]
```

Storyboard: the student opens the feed → scrolls past room changes and slides → finds the lab
post → reads the rule in its text.

### C4 · Today-first (selected)

Sabaq opens on what to do next: the next deadline, overdue work, what is due today and today's
classes. Structured announcements create the tasks; the timeline, inbox, planner and workload are
one tap away.

```mermaid
flowchart LR
    A["Structured announcement"] --> B["Task for every member"]
    B --> T["Today: next deadline first"]
    T --> D["Task: rules and the exact file name"]
    D --> E["Submission Checker"]
    T --> F["Timeline · Inbox · Planner · Workload"]
```

Storyboard: the class representative pastes the chat message into Sabaq, checks the filled-in
form and posts → every student's Today shows "Lab 10, due tonight" first → the student opens it,
sees their exact file name, checks the file and submits it where the teacher asked.

## Comparison

The criteria come from the four problems in the vision and the constraints of the audience (phones
first, slow connections, English and Urdu). The full analysis is in
[DR-002](../decisions/DR-002-concept.md).

| Criterion | C1 Chat | C2 Calendar | C3 Feed | C4 Today |
| --- | --- | --- | --- | --- |
| Nothing important is missed | − buried in chat again | ○ visible only on its day | ○ scrolls away | + next deadline first |
| Rules are found at the moment of need | − in the chat history | ○ one level down | ○ in post text | + on the task, with the file name |
| Workload is visible | − | + month view | − | + heatmap and table one tap away |
| Fits how classes communicate | + | − re-entry by hand | ○ | + paste-to-structure |
| Works on a small phone screen | + | − month grids are cramped | + | + a short list |
| Senders know who saw it | ○ | − | + | + receipts on every post |

\+ strong · ○ partial · − weak

C4 keeps the strengths of the others as secondary views: the calendar becomes the timeline's week
and month views, and the feed becomes the inbox.
