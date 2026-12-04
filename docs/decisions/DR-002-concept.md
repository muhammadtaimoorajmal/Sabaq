# DR-002 · Open on what to do next (Today-first), with structured announcements creating tasks

| Field | Value |
| --- | --- |
| Status | Accepted (provisional, pending research) |
| Date | 2026-12-04 |
| Related | [Ideation](../design/ideation.md), [vision](../vision.md), [DR-001](DR-001-platform.md) |

## Question

What should a student see first, and how should course information get into Sabaq?

## Context

Course information arrives through chat groups, the LMS, PDFs and word of mouth. Most students use
a phone, often on a slow connection, in English or Urdu. The concept chosen here decides the home
screen and the navigation of everything built after it.

## Options

| ID | Option | Summary |
| --- | --- | --- |
| O1 | Chat-first | A class chat where messages can be marked as deadlines |
| O2 | Calendar-first | A shared calendar; announcements attached to events |
| O3 | Feed-first | A feed of structured announcements with deadline badges |
| O4 | Today-first | The next deadline first; structured announcements create tasks; timeline, inbox, planner and workload as views |

## Criteria

| ID | Criterion | Why it matters (evidence or source) |
| --- | --- | --- |
| C1 | Nothing important is missed | Problem 1 in the vision: announcements get buried |
| C2 | Rules are at hand when submitting | Problem 2: rules hide in documents |
| C3 | Workload across courses is visible | Problem 3: workload is invisible |
| C4 | Fits how classes already communicate | Adoption: class representatives will not retype every message |
| C5 | Works on a small phone screen | Most students use phones |
| C6 | Senders learn whether the class saw a post | Problem 4: senders do not know who saw it |

## Assessment

| | C1 | C2 | C3 | C4 | C5 | C6 |
| --- | --- | --- | --- | --- | --- | --- |
| O1 Chat | − | − | − | + | + | ○ |
| O2 Calendar | ○ | ○ | + | − | − | − |
| O3 Feed | ○ | ○ | − | ○ | + | + |
| O4 Today | + | + | + | + | + | + |

\+ meets · ○ partly · − fails

## Decision

**O4, Today-first.** It is the only option that puts the next action first (C1) and the rules on
the task itself (C2), while keeping the strengths of the others as secondary views: the calendar
becomes the timeline's week and month views (C3), the feed becomes the inbox with receipts (C6),
and paste-to-structure accepts chat messages as they are (C4).

**Consequences.** Every deadline must be a task, so announcements of the deadline and assessment
types create one for each member. The home screen has to stay short enough for a phone, so it
shows only the next deadline, overdue work, today's tasks and today's classes.

**Revisit if** research shows that students mainly want to browse announcements rather than act on
deadlines, or that class representatives will not post through Sabaq at all.
