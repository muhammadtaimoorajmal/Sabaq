# Case study: designing and building Sabaq

Sabaq is an academic companion for students, class representatives and instructors. This case
study tells the story of version 1.0 and the evaluation that led to 1.1: the problem, how the
product was designed and built, how it was checked with nine participants, what changed along the
way, and what is still open. Every claim links to the evidence
in this repository.

## 1. The problem

Course information reaches students through channels that were never designed for it: busy chat
groups, the learning management system, PDF handouts and verbal reminders. Four problems follow
([vision](vision.md)):

| Problem | What happens |
| --- | --- |
| Announcements get buried | A deadline posted in a busy chat group is easy to miss |
| Rules hide in documents | A file-naming rule sits inside a PDF, and a wrong name can cost marks |
| Workload is invisible | Nobody sees when several courses put deadlines on the same day |
| Senders do not know who saw a message | The same questions are asked again and again |

## 2. Who it is for

| Role | Main goal |
| --- | --- |
| Student | Know what is due, submit it correctly, plan the week |
| Class representative | Post once instead of answering the same question many times |
| Instructor | Set clear deadlines and rules without overloading the class |
| Admin | Keep programs, classes and accounts in order |

Phones on unreliable connections and a mix of English and Urdu shaped the product more than
anything else: phone-first layouts, a strict download budget, offline use after the first visit,
and a full right-to-left Urdu interface. The research later confirmed the first (five of nine
participants used a phone; hostel Wi-Fi and mobile data "keep dropping") and refined the second:
students write in English and Roman Urdu, and formal Urdu labels are not easier to read
([personas](design/personas.md)).

## 3. Process

Sabaq was planned as 30 milestones in five phases ([roadmap](roadmap.md)), each with a definition
of done, verified by automated checks before it was released.

```mermaid
flowchart LR
    F["Foundation<br/>M01–M04"] --> B["Backend core<br/>M05–M07"]
    B --> R["Research and design<br/>M08–M12"]
    B --> UI["Frontend foundation<br/>M13–M16"]
    UI --> FE["Features<br/>M17–M27"]
    FE --> Q["Quality and launch<br/>M28–M30"]
    R -.-> FE
```

- **Research kit first (M02).** Interview guides for students and staff, a contextual-inquiry
  guide, a survey, consent and privacy rules, and analysis tools were written before any screen
  was designed ([research](research/README.md)). The fieldwork came from nine participants (section
  7), and the [synthesis](research/synthesis/README.md) and [personas](design/personas.md) were
  written from it afterwards.
- **One source of truth for the rules (M04).** Dates, workload, submission rules and the
  paste-to-structure parser live in a shared package used by both the web app and the API, with
  100% test coverage, so the screen and the server can never disagree about a deadline.
- **Design system before features (M13).** Tokens, themes (light, dark, high contrast), text
  size, density and right-to-left layout were built and tested once, so every later screen
  inherited them ([design system](design-system/README.md)).
- **Features in order of the problems (M17–M27).** Classes, structured announcements with
  receipts, paste-to-structure, Today and the timeline, the Submission Checker, workload, the
  planner, study groups, notifications and power features.
- **Hardening (M28).** Accessibility, security and performance were audited across the whole
  product ([testing](testing/README.md)).

## 4. Key design decisions

| Decision | Why |
| --- | --- |
| A web app that installs like an app, not a native app | One code base for every phone and laptop, nothing to install from a store ([DR-001](decisions/DR-001-platform.md)) |
| A structured announcement creates the task | The class representative posts once; every student's timeline is correct |
| Paste-to-structure fills a form; a person presses Post | Accepts how classes already communicate, without publishing anything unchecked |
| The Submission Checker runs in the browser | The student's file never leaves their device |
| Workload has a table as well as a heatmap | Colour alone must never carry meaning |
| Every drag has a keyboard alternative | The planner works for people who cannot drag |
| Receipts count what appeared on screen | Senders learn whether the class saw a post, and the interface says that seen is not the same as read |

## 5. What was built

Sabaq 1.0 covers accounts, classes, six kinds of structured announcements with "seen by"
receipts, paste-to-structure, Today and the timeline, the Submission Checker, the workload heatmap
and clash warning, the planner, study groups, notifications with quiet hours and focus mode, a
command palette, calendar export, an admin console, English and Urdu, and offline use. The
[README](../README.md#what-works-today) lists every feature, with screenshots and a tour.

| Layer | Technology |
| --- | --- |
| Web app | React, TypeScript, Vite, Tailwind CSS, Radix UI, TanStack Query, i18next |
| API | Node.js, Express, Zod, Mongoose |
| Data | MongoDB Atlas |
| Hosting | Vercel (web), Render (API), Brevo (e-mail), GitHub Packages (container image) |
| Quality | Vitest, Supertest, Playwright, axe-core, Lighthouse, GitHub Actions |

## 6. How it was checked

| Area | Evidence |
| --- | --- |
| Automated tests | About 1,030 unit and interface tests and 180 end-to-end journeys in real browsers, on desktop and phone, on every push |
| Accessibility | 230 axe scans with no WCAG 2.2 AA violations; keyboard-only use; 200% and 400% zoom; right to left ([audit](testing/accessibility-audit.md)) |
| Security | Review against the OWASP Top 10 (2025) with end-to-end checks ([review](testing/security-review.md)) |
| Performance | A download budget enforced in CI; Lighthouse on a simulated phone on slow 4G: median 91 on the live site ([performance](testing/performance.md)) |
| Accuracy | Paste-to-structure and the Submission Checker are measured against labelled cases in the shared package's tests |
| Usability | The design team's heuristic evaluation (E0) of the live app ([review](testing/heuristic-evaluation/design-team-review.md)); nine invited evaluators (E1–E9) on their own phones and laptops ([results](testing/heuristic-evaluation/results.md)) |
| Benchmark | Six matched tasks in each participant's usual tools and in Sabaq, plus SUS ([report](testing/usability-benchmark/report.md)) |

## 7. What changed because of testing

The design team's review of the live app found ten problems; nine were fixed and one was kept
with a reason ([results](testing/heuristic-evaluation/results.md)). The most serious ones:

| Found | Changed |
| --- | --- |
| Sign-up on the live site spun for two minutes, and no confirmation e-mail arrived (severity 4) | E-mail goes through Brevo's HTTPS API in the background; nobody waits for it |
| The first visit after a quiet spell took up to a minute | A scheduled job keeps the API awake; a device that never signed in skips the session check |
| File-name rules were shown as raw placeholders (severity 3) | The rule is explained in words, with the student's own exact file name |
| On a phone, the planner's day started below the fold | Fewer tasks are shown first, with "Show all" |
| The "waking up" notice pushed the page down after it had painted | It floats over the page; offline, it also says how old the data is |

### With participants (version 1.1)

Nine participants (E1–E9: six technical, three students without a technical background; four
laptops, five phones) ran the self-run evaluation on the live app and wrote a short note on how
they handle deadlines today.

| Measure | Usual tools | Sabaq |
| --- | --- | --- |
| Completion, six matched tasks | 47 of 51 (92%) | 53 of 54 (98%) |
| Median time, per task | 40.5–86.5 s | 9–27.5 s |
| Faster on matched tasks | — | 6 of 6; every participant on all 46 completed pairs |
| SUS | — | Median 77.5 (mean 75.8, range 60–90) |

What the research found ([affinity map](research/synthesis/affinity-map.md)): all nine rely on
WhatsApp groups and four had missed or nearly missed something buried there; naming rules differ
per teacher and three had made a real submission mistake; digital trackers were dropped because of
manual entry; the class representative answers 10–15 repeated questions after each post. All five
hypotheses are qualitatively supported or partly supported, and stay **open** because the survey
was not run ([verdicts](research/synthesis/hypotheses.md)).

| Found | Changed in 1.1 |
| --- | --- |
| Dragging a study block on a phone scrolled the page; one participant could not finish the task (severity 3) | One-tap "1 hour earlier / later" and "Day before / after" buttons in the block's form |
| A new student did not see where to enter a join code | Today links to "Enter a join code" until a class is joined |
| The confirmation e-mail landed in spam | The banner says to check the spam folder |

## 8. What is still open

- **The first visit can still wait 20+ seconds (P11, severity 3).** The free host sleeps and the
  keep-awake schedule is best-effort; an external uptime monitor is planned.
- **Target U1 missed.** Everyone found the next deadline, but phone users took 11–14 seconds
  against a 10-second target ([targets](design/usability-targets.md)).
- **Smaller planned changes:** student ID inside the checker, labels under phone header icons,
  everyday Urdu wording, and an export link on the Timeline
  ([results](testing/heuristic-evaluation/results.md#iteration-log)).
- **The survey was not run**, so hypotheses rest on nine people. Instructors did not take part,
  so the instructor persona is not validated.
- **Performance of signed-in pages.** They score below 90 on a local build; the next steps are in
  [performance](testing/performance.md#open-work-toward-90).

## 9. Lessons

1. **Test on the real host early.** The two most serious problems (blocked e-mail ports and a
   sleeping server) did not exist locally and appeared only on a phone against the live site.
2. **Put the rules in one place.** Sharing the domain logic between the web app and the API removed
   a whole class of disagreement bugs.
3. **Quote medians, not best runs.** Performance varies from run to run; a single good score
   overstated it.
4. **Participants find what inspections miss.** Ten of the eleven problems E1–E9 reported were new; the planner's
   drag problem passed automated tests and the design team's review, and appeared only on real
   phones in people's hands.
5. **Accessibility is cheaper as a foundation than as a fix.** Building it into the design system
   meant 230 scans found nothing to fix late.
