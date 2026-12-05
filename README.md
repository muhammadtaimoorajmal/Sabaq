<div align="center">

<img src="docs/assets/banner.svg" alt="Sabaq · سبق: your semester, in one calm place" width="100%" />

<br />

[![Live app](https://img.shields.io/badge/live-sabaq--study.vercel.app-2f6bff?logo=vercel&logoColor=white)](https://sabaq-study.vercel.app)
[![CI](https://github.com/muhammadtaimoorajmal/Sabaq/actions/workflows/ci.yml/badge.svg)](https://github.com/muhammadtaimoorajmal/Sabaq/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/muhammadtaimoorajmal/Sabaq?include_prereleases&label=release&color=1d3fb8)](https://github.com/muhammadtaimoorajmal/Sabaq/releases)
[![Roadmap](https://img.shields.io/badge/roadmap-30%20of%2030%20milestones-blue)](#roadmap)
[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
<br />
[![WCAG 2.2 AA](https://img.shields.io/badge/accessibility-WCAG%202.2%20AA-0b7a3e)](docs/testing/README.md)
[![Lighthouse](https://img.shields.io/badge/Lighthouse-a11y%20100%20·%20perf%2091-0b7a3e?logo=lighthouse&logoColor=white)](docs/testing/README.md)
[![Languages](https://img.shields.io/badge/languages-English%20·%20اردو-7c3aed)](#see-it-in-action)
[![Docker](https://img.shields.io/badge/API%20image-ghcr.io-2496ed?logo=docker&logoColor=white)](https://github.com/muhammadtaimoorajmal/Sabaq/pkgs/container/sabaq-api)

**[Try it now](https://sabaq-study.vercel.app)** · [Case study](docs/case-study.md) · [Vision](docs/vision.md) · [Roadmap](docs/roadmap.md) · [Documentation](docs/README.md) · [Contributing](CONTRIBUTING.md)

</div>

---

> [!TIP]
> **Try it in a minute at [sabaq-study.vercel.app](https://sabaq-study.vercel.app).** Create an account, then join the demo class with the code `NRTH-5A26` to see real deadlines, announcements and study groups. It works on any phone or laptop, installs as an app and keeps working offline after the first visit.

## See it in action

<p align="center">
  <img src="docs/assets/tour.gif" alt="A tour of Sabaq: Today, the timeline, the inbox, a task with its submission rules, workload, the planner, study groups, a class and the command palette" width="100%" />
</p>

<table>
  <tr>
    <td width="25%"><img src="docs/assets/screenshots/phone-today.png" alt="Today on a phone: the next deadline first" /></td>
    <td width="25%"><img src="docs/assets/screenshots/phone-task.png" alt="A task on a phone, with the exact file name to submit" /></td>
    <td width="25%"><img src="docs/assets/screenshots/phone-workload.png" alt="Workload on a phone: how heavy each day is" /></td>
    <td width="25%"><img src="docs/assets/screenshots/phone-timeline-dark.png" alt="The timeline on a phone in the dark theme" /></td>
  </tr>
  <tr>
    <td align="center"><b>Today</b><br /><sub>The next deadline first</sub></td>
    <td align="center"><b>Submit it right</b><br /><sub>Your exact file name</sub></td>
    <td align="center"><b>Workload</b><br /><sub>See crunch days coming</sub></td>
    <td align="center"><b>Dark theme</b><br /><sub>And high contrast</sub></td>
  </tr>
</table>

<details>
<summary><b>More screens</b>: desktop, dark theme, Urdu (right to left) and the command palette</summary>

| | |
| --- | --- |
| ![Today on desktop](docs/assets/screenshots/desktop-today.png) | ![The timeline](docs/assets/screenshots/desktop-timeline.png) |
| **Today**: overdue work, what is due and today's classes | **Timeline**: list, week and month views with filters |
| ![The announcements inbox](docs/assets/screenshots/desktop-inbox.png) | ![A task with its submission rules](docs/assets/screenshots/desktop-task.png) |
| **Inbox**: structured announcements with "seen by" receipts | **Submission Checker**: rules checked before you submit |
| ![The workload heatmap](docs/assets/screenshots/desktop-workload.png) | ![The planner](docs/assets/screenshots/desktop-planner.png) |
| **Workload**: a heatmap of busy days | **Planner**: drag work into study time, or use the keyboard |
| ![Study groups](docs/assets/screenshots/desktop-groups.png) | ![A class](docs/assets/screenshots/desktop-class.png) |
| **Study groups** ranked by how well they fit your timetable | **Classes**: members, courses and timetables |
| ![Today in the dark theme](docs/assets/screenshots/desktop-today-dark.png) | ![Today in Urdu](docs/assets/screenshots/desktop-today-urdu.png) |
| **Dark theme** | **Urdu**, right to left |
| ![The command palette](docs/assets/screenshots/desktop-palette.png) | |
| **Command palette** (Ctrl+K): any page, action or item | |

</details>

## Quality at a glance

| | |
| --- | --- |
| **Tests** | About 1,030 unit and interface tests and 180 end-to-end journeys in real browsers on desktop and phone, on every push |
| **Accessibility** | WCAG 2.2 AA: 230 automated scans with no violations, keyboard-only use, screen readers, 400% zoom, right to left |
| **Performance** | Lighthouse on a simulated phone on slow 4G, live site, median of five runs: performance 91, accessibility 100, best practices 100; a size budget enforced in CI ([details](docs/testing/performance.md)) |
| **Security** | Reviewed against the OWASP Top 10 (2025): strict Content Security Policy, argon2 passwords, rotating sessions, rate limits |
| **Accuracy** | Paste-to-structure: 100% of fields right on 40 real chat messages; Submission Checker: 32 of 32 mistakes caught, no false alarms |

## Why Sabaq

Course information usually arrives through channels that were never designed for it: chat groups, the learning management system (LMS), PDF handouts and verbal reminders. The result:

- **Announcements get buried.** A deadline posted in a busy chat group is easy to miss.
- **Rules hide in documents.** File-naming rules such as `Lab11_<StudentID>_<Section>` sit inside a PDF, and a wrong name can cost marks.
- **Workload is invisible.** Nobody, student or instructor, can see when several courses pile deadlines onto the same day.
- **Senders fly blind.** Whoever posts an announcement never knows whether the class actually saw it.

## What Sabaq does

| Feature | What it does |
| --- | --- |
| **Today and Timeline** | Every deadline, quiz and class across all courses, ordered by urgency |
| **Structured Announcements** | One post by a class representative or instructor becomes a deadline in every student's timeline |
| **"Seen by" receipts** | Senders see how many students have seen each announcement |
| **Paste-to-Structure Assistant** | Paste a chat-style message; Sabaq drafts a structured announcement for you to confirm |
| **Submission Checker** | Checks a file's name, type, size and timing against the assignment's rules before upload, entirely in the browser |
| **Workload Heatmap and Clash Warning** | Shows crunch days, and warns instructors when a new deadline lands on an already busy day |
| **Planner** | Drag tasks into study slots, with a full keyboard alternative |
| **Study Group Finder** | Find or form study groups for each course |
| **Focus and personalization** | Quiet hours; light, dark and high-contrast themes; text size; density; multiple languages including right-to-left |

### What makes it different

Learning management systems, calendars and to-do apps already exist, but none of them:

1. turn **one** announcement into a correct deadline for the **whole class**;
2. check **submission rules before upload**;
3. warn instructors about **deadline clashes across courses**;
4. accept **the way classes already communicate** (pasted chat messages);
5. tell senders **who has actually seen** an announcement.

Read the full reasoning in the [product vision](docs/vision.md).

## Who it is for

| Role | Uses Sabaq to |
| --- | --- |
| **Students** | See what is due, submit correctly, plan the week, find study partners |
| **Class representatives** | Post announcements once instead of answering the same questions again and again |
| **Instructors** | Set deadlines with clear rules, avoid overloading the class, confirm information arrived |
| **Admins** | Manage programs, classes and users |

## Designed with users, not just for them

Sabaq follows a user-centered design process: field research → personas and task analysis → competing concepts → low-fidelity prototypes → usability testing → iteration → a measured benchmark against today's workflow. Research instruments, findings, design decisions and test results are all published in [`docs/`](docs/README.md).

Accessibility is a requirement, not a feature: every screen is built to work with a keyboard alone, with screen readers, at 200% zoom, in high contrast and in right-to-left languages.

## Architecture

```mermaid
flowchart LR
    U["Browser<br/>(phone or laptop)<br/>installable, works offline"] --> W["Web app<br/>React + TypeScript<br/>Vercel"]
    W -->|"/api (same-origin proxy)"| A["REST API<br/>Node.js + Express<br/>Render"]
    A --> D[("MongoDB Atlas")]
    A -->|"e-mail over HTTPS"| M["Brevo"]
    G["GitHub Actions<br/>checks, e2e, releases"] -.->|"deploys after checks pass"| A
    G -.-> W
```

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Vite, Tailwind CSS, Radix UI, TanStack Query, i18next |
| Backend | Node.js, Express, TypeScript, Zod |
| Database | MongoDB Atlas with Mongoose |
| Shared | Zod schemas and domain logic used by both frontend and backend |
| Testing | Vitest, Supertest, Playwright, axe-core |
| Hosting | Vercel (web), Render (API), MongoDB Atlas (data) |

## Repository structure

```text
Sabaq/
├── apps/
│   ├── web/          React frontend
│   └── api/          Express backend
├── packages/
│   └── shared/       Types, validation schemas and domain logic
├── e2e/              End-to-end, accessibility and Lighthouse tests (Playwright)
├── scripts/          Repository checks (links, secrets, research evidence), survey analysis, app icons
├── docs/             Vision, roadmap, research, design, decisions, testing
├── .github/          Workflows, issue and pull request templates, Dependabot
├── .husky/           Git hooks: formatting and linting before each commit, commit messages
└── .vscode/          Recommended editor settings and extensions
```

## Getting started

**Requirements:** [Node.js](https://nodejs.org/) 22.12 or newer (see [`.nvmrc`](.nvmrc)) and Git.

```bash
git clone https://github.com/muhammadtaimoorajmal/Sabaq.git
cd Sabaq
npm install        # also installs the Git hooks
npm run dev        # the API on :4000 and the web app on :5173
npm run check      # everything CI runs: format, lint, docs, types, tests
```

To run only the API in a container, use the image published with every release:

```bash
docker run -p 4000:4000 --env-file apps/api/.env ghcr.io/muhammadtaimoorajmal/sabaq-api:latest
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the web app together |
| `npm run dev:api` | Starts the API at `http://localhost:4000` with automatic restarts and a temporary demo database |
| `npm run dev:web` | Starts the web app at `http://localhost:5173` |
| `npm run check` | Runs every check below, exactly as continuous integration does |
| `npm run format` | Formats code and configuration with Prettier |
| `npm run lint` | Lints code with ESLint, including accessibility rules for interface files |
| `npm run lint:md` | Lints the documentation with markdownlint |
| `npm run lint:links` | Verifies that every link and heading anchor in the documentation resolves |
| `npm run lint:progress` | Checks that the roadmap badge, the checklist below and the roadmap agree on which milestones are done |
| `npm run lint:research` | Checks that every research insight cites at least two independent sources |
| `npm run lint:secrets` | Fails if any tracked file contains something that looks like a real secret (a database address with a password, or a known token or key format) |
| `npm run deps:outdated` | Lists dependencies with newer versions, to update on `main` |
| `npm run typecheck` | Type-checks with TypeScript in strict mode |
| `npm run test` | Runs all tests with coverage (domain logic must stay at 100%) |
| `npm run test:e2e` | Runs the end-to-end tests in a real browser: user journeys, keyboard access, accessibility scans with color contrast, small screens and Lighthouse |
| `npm run build` | Builds every workspace package |
| `npm run screenshots` | Captures the screenshots and the animated tour in this README from the real app |
| `npm run research:survey` | Validates the survey export and writes the analysis with charts and hypothesis verdicts |

### What works today

Everything below runs on your computer with `npm run dev`, using a temporary demo database and demo accounts; no database or e-mail setup is needed. See [`apps/web`](apps/web/README.md) for the screens and [`apps/api`](apps/api/README.md) for the API.

| Area | What you can do |
| --- | --- |
| Accounts | Sign up, confirm your e-mail, sign in (or use a demo account), recover a password, manage signed-in devices, a short welcome, profile and photo, download your data or delete your account |
| Classes | Create a class, invite with a code, link or QR code, join in seconds, manage members, roles, courses and timetables |
| Announcements | Six structured types (a deadline becomes a task for the whole class), an inbox with unread counts, edit history, live "seen by" receipts, and paste-to-structure for chat messages |
| Today and Timeline | The next deadline first, overdue work, today's classes with cancellations and room changes, list, week and month views, personal tasks, mark as done with undo, works offline after the first visit |
| Submission Checker | Checks a file's name, type, real content, size and timing against the task's rules in the browser, before submitting, with the exact fixes |
| Workload | A calendar and table of how heavy each day is, per person and per class, and lighter days suggested while choosing a due date |
| Planner | Drag tasks into study time, or plan entirely with the keyboard, with class clashes, undo and redo |
| Study groups | Groups per course ranked by how well they fit your timetable, join requests, and suggested free meeting times |
| Notifications | A notification center, reminders before deadlines, per-kind settings, digests, quiet hours, focus mode and an optional e-mail digest |
| Power features | A command palette (Ctrl+K) that finds any page, action, task, announcement, class or group; keyboard shortcuts that can be turned off; help for every page and a short tour; deadlines and classes in Google Calendar, Outlook or Apple Calendar; installable as an app; undo after deleting a personal task |
| Admin | Platform figures, people (make or remove admins, suspend accounts and lift suspensions) and classes (archive and restore), with search and filters |
| Personalization | Light, dark and high-contrast themes, text size, density, reduced motion, English and Urdu (right to left), settings that follow you to every device |

**Tested with nine people.** In a [benchmark](docs/testing/usability-benchmark/report.md) on their own phones and laptops, nine participants completed 98% of six everyday tasks in Sabaq against 92% in their usual chat groups, LMS and PDFs, and Sabaq was faster on all six (for example, finding the next deadline: a median of 9 seconds against 53). The SUS median was 77.5 of 100. Their [findings](docs/testing/heuristic-evaluation/results.md), the [research synthesis](docs/research/synthesis/README.md), [personas](docs/design/personas.md) and [usability targets](docs/design/usability-targets.md) are published; the whole design story is in the [case study](docs/case-study.md).

## Roadmap

Sabaq is built in 30 milestones, each verified before release. Details are in the [roadmap](docs/roadmap.md).

**Foundation**

- [x] M01 · Repository foundation
- [x] M02 · User research kit
- [x] M03 · Tooling and continuous integration
- [x] M04 · Shared domain package

**Backend core**

- [x] M05 · API scaffold
- [x] M06 · Database
- [x] M07 · Authentication API

**Research and design**

- [x] M08 · Research synthesis
- [x] M09 · Personas, goals, task analysis, usability targets
- [x] M10 · Ideation and concept selection
- [x] M11 · Information architecture and low-fidelity prototype
- [x] M12 · Formative usability testing

**Frontend foundation**

- [x] M13 · Design system
- [x] M14 · App shell
- [x] M15 · Authentication screens
- [x] M16 · Deployment

**Features**

- [x] M17 · Classes and membership
- [x] M18 · Onboarding, profile and personalization
- [x] M19 · Structured announcements and receipts
- [x] M20 · Paste-to-structure assistant
- [x] M21 · Today and Timeline
- [x] M22 · Submission Checker
- [x] M23 · Workload heatmap and clash warning
- [x] M24 · Planner
- [x] M25 · Study Group Finder
- [x] M26 · Notifications and focus mode
- [x] M27 · Power features and polish

**Quality and launch**

- [x] M28 · Hardening
- [x] M29 · Usability benchmark
- [x] M30 · Launch v1.0.0

## Contributing

Contributions are welcome; see [CONTRIBUTING.md](CONTRIBUTING.md). Usability problems count as bugs: report them with the **Usability finding** issue form.

## License

[MIT](LICENSE) © 2026 Muhammad Taimoor Ajmal - Mudssar Shoaib - 
