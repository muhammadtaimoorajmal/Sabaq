# @sabaq/web

The Sabaq web app: React 19, TypeScript, Vite and Tailwind CSS 4, with accessible components built on Radix primitives. It shares validation and domain logic with the API through [`@sabaq/shared`](../../packages/shared/README.md).

> [!NOTE]
> Every screen described below works today: accounts, classes, announcements, Today and the timeline, the Submission Checker, workload, the planner, study groups, notifications and personalization. What comes next is in the [roadmap](../../docs/roadmap.md).

## Running locally

From the repository root:

```bash
npm install
npm run dev        # the API on :4000 and the web app on :5173, together
```

Open <http://localhost:5173> and sign in with the demo student `zara.ahmed@northfield.example` and password `sabaq-demo` (other demo accounts are listed in the [data model](../../docs/data-model.md#demo-data)). The style guide is at <http://localhost:5173/design-system>. Requests to `/api` are forwarded to the API, the same way the production host forwards them, so the browser always talks to one origin.

| Command (from the repository root) | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the web app together |
| `npm run dev:web` | Starts only the web app |
| `npm run build` | Builds every package, including an optimized web app in `apps/web/dist` |
| `npm test` | Runs all tests, including component and accessibility tests |
| `npm run test:e2e` | Runs end-to-end tests in a real browser (see below) |

## Principles

- **Accessible by construction.** Components come with labels, keyboard support, focus management and announcements built in, so screens cannot easily get them wrong.
- **Personal.** Theme, text size, spacing, language and motion apply instantly and are remembered on the device; "Match my device" follows the operating system as it changes.
- **Bilingual and bidirectional.** English and Urdu share one message type, so a missing translation fails the build. Layouts use logical properties (start/end), so right-to-left needs no extra styles.
- **Honest feedback.** Errors say what happened and how to fix it, appear next to the field and in a summary, and every API error code has a translated explanation.

## How the shell works

- **Pages load on demand.** Each route is a separate download, so the first visit fetches only what it shows.
- **Sessions survive reloads.** The access token lives in memory only; on load, the refresh cookie restores the session. When an access token expires, the API client renews it once (shared by parallel requests) and repeats the request, so nobody is signed out while their session is valid.
- **Protected pages remember the destination.** Signed-out visitors go to sign-in and return to the page they wanted. A session that ends while someone is working is explained, not silently dropped.
- **An honest connection state.** If the server takes longer than 2.5 seconds (a free host waking up), a banner says so and retries automatically; offline devices are told they are offline.
- **Page changes are announced.** After each navigation the document title updates and focus moves to the new page's heading, so screen-reader and keyboard users know where they are.
- **Responsive navigation.** A sidebar on wide screens, a bottom bar within thumb reach on phones; only one is rendered at a time.
- **Failures are recoverable.** Pages that fail show a way forward and a support reference; even a crash outside the router shows a bilingual reload message instead of a blank screen.

## Power features

- **Command palette.** Ctrl+K (Cmd+K on a Mac), `/` or the search button in the header opens it. Type to find any page or primary action, or a task, announcement, class, course or study group in your classes; the arrow keys choose and Enter opens. It is a combobox with a grouped listbox, so screen readers announce every option and the number of results. Every primary action is reachable both from the interface and from the palette (checked end to end).
- **Keyboard shortcuts.** `?` opens help, and `g` then a letter goes to a page (`g` `t` Today, `g` `p` Planner, `g` `i` Inbox …). They never fire while typing, and can be turned off in Help for people who use speech input (WCAG 2.1.4); Ctrl+K always works.
- **Help and the tour.** Help, from the account menu or `?`, gives a tip for the page you are on and lists every shortcut. The four-step tour outlines what each step describes without moving focus out of its dialog; it is offered once on Today.
- **Calendar export.** Settings › Calendar gives a private address to subscribe to in Google Calendar, Outlook or Apple Calendar, with copy, a one-off download, replace and turn off.
- **Install as an app.** A web app manifest and icons (drawn from the logo by `scripts/make-app-icons.mjs`); where the browser offers installation, Today and the palette offer it too.
- **Undo, or a clear question.** Changes that only affect you can be undone: marking work done, deleting a personal task, every planner change. Actions that reach other people (deleting an announcement or a group, removing a member) ask first instead, because undoing them could not take back what others already saw.
- **Opening a form from an address.** `?new=task` on Today, `?new=slot` on the Planner, `?new=announcement` in the Inbox and `?new=group` on Study groups open the form, then tidy the address, so the palette and app shortcuts can start these actions.

## Admin console

| Screen | Path | Highlights |
| --- | --- | --- |
| Admin | `/admin` (in the sidebar, the account menu and the palette, for admins only) | Overview figures; people with search, role and status filters, to make or remove admins and to suspend accounts or lift suspensions; classes with search and status, to archive and restore. Each change asks first and names its effect; lists page 25 at a time and announce "26–50 of 112". The tab is kept in the address (`?tab=people`). People who are not admins see a clear message, and the API refuses them too |

## Account screens

| Screen | Path | Highlights |
| --- | --- | --- |
| Create an account | `/sign-up` | Strength meter that also flags the person's own name and e-mail; optional student ID; "Sign in instead" when the address is taken |
| Sign in | `/sign-in` | Caps Lock warning; "Forgot your password?" carries the typed address; a locked account says how many minutes remain; optional one-tap demo accounts |
| Confirm e-mail | `/verify-email#token=…` | Confirms automatically from the e-mailed link; a reminder banner with one-tap resend until confirmed |
| Forgot password | `/forgot-password` | Always the same answer, so accounts stay private; "Send again" |
| Choose a new password | `/reset-password#token=…` | Strength meter; clear next steps for expired or incomplete links |
| Change password | Settings | Needs the current password; signs out other devices |

## Notifications and focus mode

| Screen | Path | Highlights |
| --- | --- | --- |
| Notifications | `/notifications` (the bell in the header, with the unread count) | Every notification in the reader's language, newest first; new ones marked in words, not only colour; each opens its source and is marked read; "Mark all as read"; older pages on request |

- **Focus mode:** for 30 minutes, an hour, two hours or until the morning (when quiet hours end). Notifications wait, unread counts are hidden, and a banner on every page shows until when, with "End focus". It is saved with the account, so it holds on every device.
- **Settings:** each kind of notification can be turned off, besides quiet hours, digests and e-mail updates.

## Study groups

| Screen | Path | Highlights |
| --- | --- | --- |
| Study groups | `/groups` (in the sidebar; on phones from Classes), and the **Study groups** tab of each class | Your groups first, then groups to join with room and the best fit first; filters for class, course, words and room. Each group shows when and where it meets, how many people are in it, and in words whether it fits your timetable or what it clashes with |
| Group | `/groups/:id` | Join, ask to join with a message, or withdraw; members; for the organiser, requests to accept or decline, removing members, editing and deleting; "Add the next meeting to my planner" |

- **Starting a group** suggests weekly times when the class has no lectures or labs, one tap each.
- The meeting link of an online group is shown to its members only.

## Planner

| Screen | Path | Highlights |
| --- | --- | --- |
| Planner | `/planner` (in the navigation) | The week (one day at a time on phones) with class meetings behind the plan; "Work to plan" lists what is due in the next two weeks and how much time is already planned for each |

- **Mouse:** drag a task from the list onto a day, drag a block to move it (to another time or day), drag its bottom edge to change its length. Steps are 15 minutes.
- **Keyboard, everything the mouse can do:** "Plan" on a task and "Add study time" open a form (day, start, length, task); on a block, the up and down arrows move it by 15 minutes, left and right by a day, Shift with up or down shortens or lengthens it, Delete removes it and Enter opens it. Every move is announced.
- **Touch:** blocks scroll the page; the corner grip moves them and the bottom edge resizes them.
- **Undo and redo** for every change (buttons that name the change, and Ctrl+Z / Ctrl+Y).
- **Clashes** with a class, or with another block, are written on the block and in the form.
- **Planned today** appears on Today.

## Workload

| Screen | Path | Highlights |
| --- | --- | --- |
| Workload | `/workload` (from the timeline), and the **Workload** tab of each class | A summary in words (heavy days ahead, the busiest week); the next 4 or 16 weeks as a calendar whose days show their load with dots as well as colour (arrow keys move between days; choosing one lists what is due); the same days as a table; a legend and how load is counted |

- **Clash warning while posting.** Choosing a due date in the announcement composer shows how busy the class already is that day, across all its courses. When the day would become heavy, it names the tasks already due and offers lighter nearby days (same time) to pick in one tap. It is advice only and never blocks posting; without a connection it is left out.

## Submission Checker

| Screen | Path | Highlights |
| --- | --- | --- |
| Task | `/tasks/:id` | When it is due, details, mark as done, and **Submit it right**: the student's exact file name with a Copy button, accepted types, size limit, where to submit and the late policy; a drop zone (or "Choose a file") that checks a file before it is submitted |

- **Nothing is uploaded.** Only the file's name, size and first 64 KB are read, in the browser; the checker works offline.
- **Results lead with problems**, each with its fix: the corrected name to copy, "export it as PDF" instead of renaming, compressing an oversized file, or asking the class representative for details the class has not set. Focus moves to the verdict so screen readers announce it.
- **Renamed files are caught:** a Word document renamed to `.pdf` is reported as a Word document.
- **Rules editor** (instructors and class representatives; also in the announcement composer for deadlines): a file-name pattern built with detail buttons and a live example, one-tap file types, size limit, where to submit with a link, late policy with grace period and penalty. Removing rules offers Undo.

## Today and Timeline

| Screen | Path | Highlights |
| --- | --- | --- |
| Today | `/` | The next deadline first, with a live countdown; then overdue work, what is due today, today's classes (cancelled and moved classes marked, with the usual room), tomorrow and the rest of the week. On phones today's classes follow what is due today; on wide screens they sit beside it |
| Timeline | `/timeline` | List (30 days), week and month views; class, course and kind filters (folded behind a button on phones); "Show done"; previous, today and next. The view, day and filters are in the address. The month grid works with arrow keys |

- **Tick it off, undo it.** Marking a task done changes the screen at once and offers Undo; if the server refuses (for example offline), the change is put back with an explanation.
- **Personal tasks** sit beside class work: add, edit and delete them from Today or the timeline.
- **Countdowns** ("in 5 hours", "yesterday") refresh every minute while the page is open.

### Working offline

After the first visit, Sabaq opens without a connection:

- A service worker (`public/sw.js`) keeps every file of the build, listed at build time in `precache.json`. Pages come from the network first and from the saved copy offline; API requests are never cached by the worker.
- The agenda, classes and announcements are kept on the device (at most 7 days old) and shown while offline, with the "You are offline" banner. Changes need a connection and say so.
- If the device is offline at start-up, the app opens with the last signed-in person; the real session is restored as soon as the connection returns.
- Signing out, or a session ending, removes everything kept for offline use.

## Announcements

| Screen | Path | Highlights |
| --- | --- | --- |
| Inbox | `/inbox` | Every class's announcements; unread count in the navigation; filters for unread, type and words; "Mark all as read" |
| Class announcements | `/classes/:id` (first tab) | The same feed for one class; `?announcement=<id>` (used by notifications) scrolls to and focuses that announcement |

- **One line that matters.** Each card leads with its type (icon and name, never color alone), course and class, then the one fact a student needs, such as "Due Friday, January 8 at 11:59 PM" in their own time zone and clock.
- **Honest "seen".** An announcement counts as seen only after it has been mostly on screen for a second; quickly scrolling past does not count. Announcements seen together are reported in one request.
- **Changes are never missed.** An announcement whose time or place changed after someone saw it is marked "Updated since you saw it", and its edit history says who changed what and when.
- **Receipts for senders.** Instructors and class representatives see "Seen by 18 of 31" on each card, and a panel listing who has not seen it yet, refreshed every few seconds while open.
- **A composer that asks only what applies.** The type comes first and decides the fields (a deadline needs a due time and creates a task for everyone; a venue change needs the new room). Dates are entered in the class's time zone, links are checked, and a live preview shows exactly what students will see.

### Paste a message

The composer starts with "Paste a message": a message from the class chat fills in the form (type, course, title, kind of task, due date or class time, venue and file rules). The message is shown with every detected detail highlighted and labelled for screen readers, a summary lists what was understood and anything assumed ("The message gives no time, so one was assumed"), and every filled-in field says "Filled in from the message; check it" until the sender changes it. Nothing is posted until the sender presses Post.

## Onboarding and settings

| Screen | Path | Highlights |
| --- | --- | --- |
| Welcome | `/welcome` | Three steps (about you, comfort, your class) with visible progress, Back, and "Skip setup" on every step; the step is in the address, so the browser's Back button works; focus moves to each step's heading. Shown after sign-up; Today offers to finish it until done or dismissed |
| Settings | `/settings` | Profile with photo, display, date and time, notifications with quiet hours, password and devices, and your data (download a copy, delete the account), with "On this page" links |

**Preferences follow the person.** Display, time and notification settings apply instantly, are remembered on the device, and are saved to the account a moment after each change (several quick changes are sent together). Signing in on another device brings them along; sign-up keeps the settings chosen before the account existed. If saving fails, the change still applies on this device and a single message explains it.

**Photos are prepared on the device.** A chosen photo is cropped to a square, scaled to 256 pixels and compressed before upload, so even a large phone photo becomes a few kilobytes.

**Validation at the right moment.** Problems appear after leaving a field you filled in, or on submit, never while typing a field for the first time and never for empty fields you merely tab through. They disappear the moment they are fixed. After a submit, an error summary lists every problem and takes focus once; it never steals focus while you correct a field.

**Password managers.** Every field uses the right `autocomplete` value (`username`, `current-password`, `new-password`, `email`, `name`), and the change-password form tells managers which account it belongs to.

**Demo accounts.** The sign-in page offers one-tap demo accounts in development, and on any build with `VITE_DEMO_ACCOUNTS=true` (for a public demo backed by the demo data).

**E-mail in development.** Without an e-mail service, messages go to the API's development mailbox: open <http://localhost:4000/api/dev/mail> to follow verification and password links.

## Quality checks

| Check | Where | What it proves |
| --- | --- | --- |
| Component and page tests | `npm test` (jsdom) | Behavior, keyboard use, focus, announcements, translations, every API error code explained |
| Contrast tests | `src/styles/tokens.test.ts` | Every color pair meets WCAG 2.2 (AA; AAA in high contrast) |
| End-to-end tests | `npm run test:e2e` (Chrome, desktop and phone sizes) | Real sign-in with the demo API, sessions across reloads, Tab-only navigation, no sideways scrolling at 320 px, visible field outlines |
| Accessibility scans | End-to-end tests with axe-core | Zero WCAG 2.2 A/AA violations, including color contrast, in light, dark, high contrast at 150% and Urdu |
| Lighthouse | End-to-end tests | Accessibility score of 100 on every page |

## Structure

```text
src/
├── api/              API client (silent session refresh), connection status, data caching
├── app/              Providers, routes and the app shell (layouts, navigation, command palette, help and tour)
├── auth/             The session: restore, sign in, sign out
├── components/ui/    The component library (see docs/design-system)
├── i18n/             Translations (English, Urdu) and setup
├── pages/            Screens, one folder per feature:
│   ├── account/          Settings, profile, photo, password, data export, calendar
│   ├── admin/            The admin console
│   ├── agenda/           Timeline, task items, personal task editor
│   ├── announcements/    Inbox, feed, composer, paste-to-structure, receipts
│   ├── auth/             Sign in, sign up, password recovery, e-mail confirmation
│   ├── classes/          Classes, join, create, a class with its tabs
│   ├── design-system/    The living style guide
│   ├── groups/           Study groups and a group's page
│   ├── notifications/    The notification center and focus mode
│   ├── onboarding/       Welcome steps
│   ├── planner/          The weekly planner
│   ├── status/           Not found and error pages
│   ├── tasks/            A task's page and the Submission Checker
│   ├── today/            The home page
│   └── workload/         Workload calendar, table and the due-date advice
├── preferences/      Display preferences: storage, system settings, the settings panel
├── styles/           Design tokens and themes (index.css), contrast tests
├── lib/              Small utilities
└── test/             Test setup and helpers (rendering, accessibility checks)
```
