# Changelog

All notable changes to Sabaq are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [1.1.0] - 2026-12-05

The evaluation release. Nine participants used Sabaq on their own phones and laptops and compared
it with their usual tools; every milestone of the roadmap is now complete (30 of 30). Sabaq was
faster on all six matched tasks, completion rose from 92% to 98%, and the SUS median was 77.5
([benchmark report](docs/testing/usability-benchmark/report.md)).

### Added

- In the planner, a study block's form has one-tap "1 hour earlier", "1 hour later", "Day before"
  and "Day after" buttons, so a block moves on a phone without dragging (two participants could
  not drag reliably on a touch screen).
- On Today, a student with no class sees "Enter a join code" next to the empty timetable.
- Research and design results: the research synthesis (affinity map, behavioral variables and
  verdicts on all five hypotheses), evidence-traced personas, a task analysis with measured
  results, usability targets with their results, the heuristic-evaluation results of nine
  evaluators and the benchmark report (docs/research/synthesis, docs/design, docs/testing).

### Changed

- The e-mail confirmation banner says to check the spam folder.

## [1.0.0] - 2026-12-04

The first stable version. Every feature is built, tested on desktop and phone, audited for
accessibility, security and performance, and live at <https://sabaq-study.vercel.app>. The design
story, from the problem to what changed after testing, is told in the [case study](docs/case-study.md).
The independent evaluation and the usability benchmark continue on this version.

### Added

- A case study of the whole design process, with its evidence and what is still open (docs/case-study.md).
- Offline, the connection notice says how old the data on screen is, and that changes need a connection.

### Changed

- The "waking up the server" and "offline" notice floats over the page instead of pushing it down
  when it appears after the page has painted.
- The Submission Checker says that checking a file does not submit it; "Who has seen it" explains
  that an announcement counts as seen once it has appeared on a member's screen.
- Performance is reported as the median of five Lighthouse runs on the live site (91), not the best run.

## [0.9.0] - 2026-12-04

The public beta: every feature of the first version is built, tested and live at <https://sabaq-study.vercel.app>. Still to come before 1.0: the usability benchmark and the launch.

### Added

- A container image of the API, published to GitHub Packages with every release (`ghcr.io/muhammadtaimoorajmal/sabaq-api`), with a health check and a non-root user; built from `apps/api/Dockerfile`.
- Releases are published automatically: pushing a version tag builds the image and creates a GitHub release with that version's notes from this changelog.
- Screenshots of every main screen on desktop and phone, in light, dark and Urdu, and an animated tour, all captured from the real app with `npm run screenshots`.

- Visitor counts with Vercel Web Analytics on the hosted app: no cookies and nothing that identifies a person, served from Sabaq's own address; builds made anywhere else do not include it.
- A scheduled job keeps the API awake, so visitors no longer wait up to a minute after a quiet spell.
- Sabaq is live at <https://sabaq-study.vercel.app> (web app on Vercel, API on Render, data on MongoDB Atlas), with the demo class loaded.
- `DEBUG_CLIENT_IP`, off by default: tells each caller the address the API saw for them, to check `TRUST_PROXY` after deploying.
- Deployment configuration: a Render blueprint for the API (deploys `main` only after its checks pass) and a Vercel configuration for the web app that passes `/api` to the API, so sign-in stays first-party, and adds the security headers a page cannot set itself; with a step-by-step deployment guide in docs/guides/deployment.md.
- A heuristic evaluation kit (Nielsen's ten heuristics, a 0–4 severity scale, an evaluation form, the merged results with an issues × evaluators matrix, a debrief and an iteration log) and the design team's own review, in docs/testing/heuristic-evaluation.
- Hardening: an accessibility audit that opens every page in a real browser on desktop and phone, as a student with real class content and as an admin, and checks WCAG 2.2 AA with axe in four displays (230 scans, no violations), reflow at 200% and at 400% in right-to-left Urdu, the WCAG text-spacing overrides and a visible focus outline on every Tab stop; a screen-reader protocol for NVDA, TalkBack and VoiceOver; a security review against the OWASP Top 10 (2025) with end-to-end checks of headers, cookies, injection, access control and forged tokens; a size budget for what the app downloads (`npm run size`); and a performance record with Lighthouse on a phone. See docs/testing.
- A strict Content Security Policy for the web app: scripts only from Sabaq (the one inline script allowed by its hash), requests only to Sabaq's API, no plugins; injected markup cannot run scripts.
- A placeholder with Sabaq's name shows at once, in the person's theme and language, until the app has loaded, so a slow connection never shows a blank page.
- Admin console: platform figures (accounts, confirmed, new and active this week, admins, suspended, classes, announcements, tasks, study groups); people with search and filters, to make or remove admins and to suspend accounts (signed out everywhere at once; sign-in explains the suspension, only after the right password) or lift suspensions; classes with search, to archive and restore. Admins cannot change their own account, Sabaq always keeps an active admin, and every change is logged. A demo admin account is offered on the sign-in page in development.
- Power features and polish: a command palette (Ctrl+K, `/` or the search button in the header) that finds every page and primary action, and searches tasks, announcements, classes, courses and study groups in your classes, as an accessible combobox; keyboard shortcuts (`?` for help, `g` then a letter to go to a page) that never fire while typing and can be turned off, as WCAG 2.1.4 requires; help with a tip for the page you are on and every shortcut, and an optional four-step tour that outlines what it describes, offered once on Today; calendar export, a private address that Google Calendar, Outlook and Apple Calendar subscribe to (deadlines with a reminder a day before, planned sessions with cancellations and study time), which can be replaced or turned off, plus a one-off download; Sabaq can be installed as an app (manifest, icons and an install offer where the browser supports it); Undo after deleting a personal task; links to part of a page (such as Settings › Calendar) scroll to it and move focus there; on narrow screens with large text, display settings move into the account menu so the header never scrolls sideways. Every primary action is reachable both from the interface and from the palette, verified end to end on desktop and phone.
- Notifications and focus mode: a notification center (the bell in the header shows the unread count) where every notification, in the reader's language, opens its source; reminders a day before unfinished work is due (once per task), and notifications when class tasks or their submission rules change and when someone's role changes, besides announcements and study groups. Each kind can be turned off; hourly or evening digests; quiet hours are respected everywhere; focus mode holds every notification and hides unread counts until it ends, on every device; an optional e-mail digest in the reader's language.
- Study Group Finder: study groups per course with a topic, size, weekly meeting times and a place or online link. Browse your own groups and groups to join, filtered by class, course, words and room, ranked by room and by how well each group's meetings fit your timetable (clashes are named). Join open groups at once or ask to join closed ones with a message; organisers accept or decline (notifications respect quiet hours), remove members, edit and delete; the organiser role passes on when they leave. Starting a group suggests weekly times free for the class. A group's next meeting can be added to the planner. Each class has a Study groups tab.
- Planner: a weekly planner (one day at a time on phones) with class meetings shown behind the plan. Drag tasks from "Work to plan" onto a day, drag blocks to move them and drag their edge to resize them, or do all of it with the keyboard: a form for planning and editing, arrow keys to move by 15 minutes or a day, Shift with the arrows to resize, Delete to remove, with every change announced. Clashes with classes and other blocks are written on the block. Undo and redo for every change. Today shows what is planned for the day. New planner endpoints keep each person's slots private.
- Workload heatmap and clash warning: a Workload page for each person (all their classes and personal tasks) and a Workload tab for each class (all its courses), with a summary in words, a 4- or 16-week calendar whose days show their load with dots as well as colour, keyboard navigation, the tasks behind each day, and the same information as a table. While a due date is chosen in the announcement composer, an inline notice shows how busy the class already is that day and, when the day would become heavy, offers lighter nearby days to pick in one tap; it is advice only and never blocks posting. Two new endpoints return daily load for a person or a class.
- Submission Checker: every task has its own page with how to submit it and the student's exact file name ready to copy; drop a file (or choose one) and it is checked in the browser, never uploaded, against the file-name rule, accepted types, its real content (a Word document renamed to .pdf is caught), the size limit and the deadline with its late policy. Results put problems first, each with the exact fix. Instructors and class representatives set rules on any task, or while posting a deadline, with a pattern built from detail buttons and a live example. On a suite of 32 real mistakes and 15 correct files, every mistake is caught with zero false alarms.
- Today and Timeline: Today leads with the next deadline and a live countdown, then overdue work, what is due today, today's classes (announced cancellations and room changes applied, with the usual room), tomorrow and the rest of the week; a timeline in list, week and month views with class, course and kind filters, "Show done" and keyboard navigation of the month; personal tasks; mark as done with undo; empty states that say what to do next. A new agenda endpoint brings tasks and class meetings together for any range of up to 62 days. Sabaq now opens offline after the first visit (a service worker keeps the app; the agenda, classes and announcements are kept on the device and cleared on sign-out). Finding the next deadline takes one glance and under five seconds from signing in, verified end to end.
- Paste-to-structure assistant: paste a message from the class chat and the composer fills in the type, course, title, kind of task, date and time, venue, file-naming rule, file types and where to submit; reads English and Roman Urdu (relative days such as "next Wed" and "kal", several date forms, "raat 11 baje"); shows the message with every detected detail highlighted, lists what was understood and what was assumed, and marks each filled-in field until it is checked; nothing is posted without the sender's confirmation. 100% field accuracy on a 40-message corpus and 98% on a second set of unfamiliar wording.
- Structured announcements and receipts: six announcement types with the fields each needs (deadline, quiz or exam, venue change, cancellation, material, general); deadlines and assessments create one task for every member; an inbox across classes and a feed in each class with unread state, filters, search and "Mark all as read"; an unread count in the navigation; honest "seen" tracking (an announcement must be on screen for a moment); visible edit history, and changes to the time or place marked as updated for everyone who had seen them; pinning; "seen by" counts and a live list of who has not seen it for instructors and class representatives; notifications that wait for the end of each member's quiet hours. A post reaches every member and its receipts update live, verified end to end in two browsers.
- Onboarding, profile and personalization: three skippable welcome steps after sign-up (about you, comfort, your class) with visible progress, and a reminder on Today until finished or dismissed; profile with name, student ID and a photo that is cropped and compressed on the device; settings for display, date and time (time format, first day of the week, time zone) and notifications (e-mail, frequency, quiet hours) that apply instantly and are saved to the account, so they follow the person to every device; download a copy of your data as JSON; delete the account with the password, after handing over classes that would otherwise be left without a manager. A new student is set up in well under two minutes, verified end to end.
- Classes and membership: create a class (with section, term, institution and time zone) as its class representative or instructor; invite with a join code, a link that fills it in, the device's share sheet or a QR code, and replace the code when needed; join in one tap; members by role with role changes, removal and leaving (a class always keeps a manager; only instructors appoint or change instructors); courses with a weekly timetable, colors and duplicate-code protection; permission checks on every endpoint with clear refusals. A new student joins from a shared link in under 30 seconds, verified end to end.
- Account screens: create an account (with a password strength meter that discourages common passwords, personal details and patterns), confirm the e-mail address from the e-mailed link or a reminder banner, sign in (Caps Lock warning, the remaining minutes of a locked account, optional one-tap demo accounts), forgotten and reset passwords, and change password in settings. Validation in plain language appears after leaving a field or on submit and clears as soon as a problem is fixed; forms work with password managers.
- A development mailbox (`GET /api/dev/mail`) that keeps the e-mails the API would have sent when no e-mail service is configured; never available in production.
- App shell: routes that load on demand, with protected pages that return people to their destination after signing in; an API client that renews sessions silently and shares one renewal between parallel requests; cached server data; an honest connection banner for a waking server or a lost connection; a header with display settings and an account menu; sidebar navigation on wide screens and a bottom bar on phones; announced page changes (title and focus); error pages with recovery and support references, a not-found page, and a last-resort error screen; a sign-in page; settings with display preferences and signed-in devices (sign out one or all).
- End-to-end tests in a real browser (`npm run test:e2e`) for user journeys, keyboard access, accessibility scans including color contrast in every theme and in Urdu, layouts at 320 px, and a Lighthouse accessibility score of 100; run in continuous integration.
- Web app (`apps/web`) with the design system: semantic color, type, spacing, radius, elevation and motion tokens; light, dark and high-contrast themes verified against WCAG 2.2 (AA, and AAA in high contrast) by automated contrast tests; text size from 87.5% to 150%, comfortable and compact spacing, reduced motion, and English and right-to-left Urdu, all applied instantly, remembered, and following system settings; accessible components (button, icon button, form fields with linked hints and errors, password visibility, character count, error summary, date and time field in the class time zone, checkbox, switch, radio group, segmented control, slider, dialog, sheet, menu, tabs, tooltip, toast, alert, badge, course tag, avatar, card, empty state, skeleton, spinner, skip link); a living style guide; automated accessibility scans in every theme and language.
- `npm run dev` starts the API and the web app together, with same-origin `/api` forwarding as in production.
- Research synthesis tools: `npm run research:survey` validates the survey export against the questionnaire and writes a report with charts, tables, open answers and a verdict for each hypothesis using the pre-registered thresholds (refusing verdicts on too little data); `npm run lint:research` enforces that every insight cites at least two independent sources. Synthesis workspace for the affinity map, hypothesis verdicts and behavioral variables, and conventions for committing survey data.
- Authentication API: sign-up, sign-in, sign-out (one device or all), session refresh with rotating refresh tokens and theft detection, a list of signed-in devices, e-mail verification, forgotten and changed passwords; account lock after repeated failures, rate limits, and protection against account discovery and cross-site request forgery; bilingual e-mails (English and right-to-left Urdu) over SMTP, written to the log during development.
- Shared contract additions: authentication error codes, `authResponseSchema` and `sessionInfoSchema`.
- Documentation: the authentication design in the API guide, and an e-mail setup guide for Brevo.
- Database layer (`apps/api`): MongoDB connection with retries and exponential back-off, readiness reporting and graceful disconnect; Mongoose models and purposeful indexes for users, classes, memberships, courses, tasks, completions, announcements, receipts, study slots, study groups, join requests and notifications; Argon2id password hashing; a fictional demo institution with dates relative to today, loadable with `npm run db:seed` behind safety checks; a temporary in-memory database with demo data when no `MONGODB_URI` is set; tests that run without network access.
- `zonedDateTime` in `@sabaq/shared`: the instant of a wall-clock time in a time zone, with defined behavior across daylight-saving changes.
- Documentation: data model and a MongoDB Atlas setup guide.
- API foundation (`apps/api`): Express 5 and TypeScript; configuration validated at startup with readable messages; structured, privacy-preserving request logs with request IDs; one error format for every failure; Helmet security headers, CORS allow-list, rate limiting and body-size limits; liveness (`/api/health`) and readiness (`/api/health/ready`) endpoints; graceful shutdown; documented `.env.example`; tests for every module.
- Shared API contract in `@sabaq/shared`: error codes, the error response format, and health and readiness responses.
- `@sabaq/shared` package: Zod schemas and types for users, preferences, authentication, classes, courses, tasks, submission rules, announcements, study slots, study groups and notifications; a role-and-action permission matrix; and fully tested domain logic for the Submission Checker, workload and deadline-clash assessment, time-zone-aware urgency, calendar-day arithmetic and secure join codes.
- Test coverage reporting, with 100% coverage required for domain logic.
- Development tooling: npm workspaces, strict TypeScript base configuration, ESLint with accessibility rules, Prettier, markdownlint, a tested documentation link checker, Vitest, Git hooks (lint-staged, commitlint), GitHub Actions CI, Dependabot and recommended editor settings.
- User research kit: research plan with questions, falsifiable hypotheses and pre-registered survey thresholds; interview guides for students and for instructors and class representatives; contextual inquiry guide; survey specification; consent and privacy procedure; note, observation, participant, artifact and survey templates.
- Design-rationale records in Question–Option–Criteria format, with DR-001 (platform choice).
- Product vision, 30-milestone roadmap, README, license, contribution guide, code of conduct, security policy, issue forms (bug, feature, usability finding) and pull-request template, editor and line-ending configuration, and the monorepo folder structure.

### Fixed

- Creating an account (and other actions that send e-mail) no longer waits for the mail server: on the live site, sign-up waited about two minutes because the host blocks the SMTP ports. E-mail is sent in the background and delivery problems are logged.
- E-mail can now be sent through Brevo's HTTPS API (`BREVO_API_KEY`), which works where SMTP is blocked; SMTP connections give up after 10 seconds.
- A device that has never signed in no longer asks the server for a session, so the sign-in page appears at once even while the server wakes up, and no error is logged in the console.
- Commits on `main` are no longer cancelled by newer ones in continuous integration, so the status badge never shows a cancelled run as a failure.
- Seeding a database that is not on this computer now requires a private password (`SEED_PASSWORD`) for the demo accounts; the public demo password would have opened the demo administrator account to anyone.
- In the planner, an undo pressed while a change was still being saved took back the change before it; undo and redo now wait for changes in progress.
- A development dependency (`cross-spawn`, used by ESLint) had a critical advisory; updated, and `npm audit` reports no vulnerabilities.
- Demo notifications for announcements and study groups opened pages that do not exist; every demo notification now opens its source, checked by a test.

### Changed

- From the design team's heuristic review: a task's file-name rule is shown in words (Lab [task number] _ [student ID]) instead of placeholder codes; the e-mail confirmation reminder shows only on Today and Settings and can be put off for a week; Today shows the next deadline before the tour, install and setup offers; on phones the planner lists two tasks to plan so the day is near the top; the search and commands palette has a Close button for touch screens; students see the class invite folded into "Invite classmates".
- Faster start on phones: libraries used by one page load with that page, Urdu messages download only for people who use Urdu (first-page JavaScript 295 → 279 kB gzipped), date and number formatters are reused instead of created for every row, and a device that was signed in restores its session while the app downloads.
- Data restored for offline use is now always refreshed from the server on start-up when online, so a copy saved just before a change never passes for current.
- On phones the bottom bar now holds Today, Timeline, Planner, Inbox and Classes; Settings is in the account menu (and in the sidebar on wide screens).
- Toast close buttons are at least 24 px, the minimum touch target.
- When a naming rule ignores capital letters, a difference in capitals is now noted but no longer counts as something to check.
- Each task in Today and the timeline opens its own page; tasks with submission rules are marked.
- Today shows the agenda instead of a list of classes; classes are on the Classes page. The navigation gains Timeline.
- A class now opens on its announcements; courses, members and settings are the next tabs.
- Buttons wrap long labels instead of overflowing, and long e-mail addresses wrap in messages, so every screen fits a 320 px wide phone with text at 150%.
- Sign-up keeps the display settings chosen before the account existed.
- Class representatives can now edit the class, manage members and replace the join code, so classes they create can be run without an instructor account.
- The error summary takes focus once per submit attempt instead of whenever its contents change, so correcting a field never moves focus away from it.
- The greeting keeps a title with the first name ("Dr. Ayesha" rather than "Dr.").
- Continuous integration caches the MongoDB binary used by the database tests.
- Workspace packages build before the applications that depend on them, and type checks and tests read `@sabaq/shared` from its sources, so no build step is needed first.
- Prettier, commitlint and lint-staged settings moved into `package.json` to keep the repository root tidy.
- Dependabot no longer proposes major upgrades of ESLint, TypeScript and Node.js type definitions until the plugins that depend on them support the new versions.

[Unreleased]: https://github.com/muhammadtaimoorajmal/Sabaq/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/muhammadtaimoorajmal/Sabaq/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/muhammadtaimoorajmal/Sabaq/compare/v0.9.0...v1.0.0
[0.9.0]: https://github.com/muhammadtaimoorajmal/Sabaq/releases/tag/v0.9.0
