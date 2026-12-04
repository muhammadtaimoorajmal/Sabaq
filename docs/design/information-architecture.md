# Information architecture

The structure of Sabaq, independent of its visual design: what is in it, how it is organised, and
how each core task flows. A clickable grayscale [wireframe](wireframes/index.html) of every core
screen runs in any browser, on a phone or a laptop.

## Site map

```mermaid
flowchart TD
    S["Sign in · Sign up · Forgot password"] --> W["Welcome (first sign-in)"]
    W --> T["Today"]
    T --- TL["Timeline<br/>list · week · month"]
    T --- P["Planner"]
    T --- I["Inbox<br/>announcements"]
    T --- C["Classes"]
    T --- G["Study groups"]
    T --- ST["Settings"]
    T --> K["Task<br/>rules · Submission Checker"]
    TL --> K
    I --> A["Announcement<br/>receipts · history"]
    A --> K
    C --> CL["Class<br/>announcements · tasks · members · courses · timetable · workload · groups"]
    C --> J["Join with a code"]
    C --> N["New class"]
    CL --> WL["Workload<br/>heatmap · table"]
    G --> GR["Group"]
    T --- NC["Notifications"]
    T --- AD["Admin (admins only)"]
```

Primary navigation (sidebar on wide screens, bottom bar on phones): **Today, Timeline, Planner,
Inbox, Classes, Study groups, Settings**. Notifications, search (Ctrl+K) and the account menu sit in
the header on every page.

## Conceptual model

| Object | Main attributes | Actions | Related to |
| --- | --- | --- | --- |
| Person | Name, role, language, preferences | Sign in, join a class, set preferences | Memberships, completions, slots |
| Class | Name, program, section, join code | Create, invite, archive | Members, courses, announcements |
| Membership | Role in the class (student, class representative, instructor) | Join, change role, leave | Person, class |
| Course | Code, title, timetable | Add, edit | Class, tasks, groups |
| Announcement | Type (deadline, assessment, venue change, cancellation, material, general), text, pinned | Post, paste-to-structure, edit, see receipts | Class, task, receipts |
| Task | Title, due time, effort, submission rules | Open, check a file, mark done, plan | Course, announcement, completions, slots |
| Submission rules | File-name pattern, types, maximum size, late policy | Check a file against them | Task |
| Study slot | Start, end | Plan, move, resize, undo | Person, task |
| Study group | Topic, size, meeting times, place | Create, join, ask to join, accept | Course, members |
| Notification | Kind, source, read | Open, mark read | Person, source object |

## Core user flows

### Find the next deadline and submit it correctly

```mermaid
flowchart LR
    A["Open Sabaq"] --> B["Today: next deadline card"] --> C["Task: rules and the exact file name"]
    C --> D["Choose the file"] --> E{"All rules pass?"}
    E -- yes --> F["Ready: submit where the teacher asked"]
    E -- no --> G["See what to fix and the right name"] --> D
```

### Post an announcement from a chat message (class representative)

```mermaid
flowchart LR
    A["Inbox: New announcement"] --> B["Paste the chat message"] --> C["Form filled in, details highlighted"]
    C --> D["Check and correct"] --> E{"Busy day?"}
    E -- yes --> F["Clash warning with lighter days"] --> D
    E -- no --> G["Post"] --> H["Task in every member's timeline; receipts start"]
```

### Plan study time

```mermaid
flowchart LR
    A["Planner"] --> B["Pick a task"] --> C["Drag to a time, or use the keyboard"]
    C --> D{"Clashes with a class?"}
    D -- yes --> E["Warned; move it"] --> C
    D -- no --> F["Planned; undo available"]
```

### Join a class and a study group

```mermaid
flowchart LR
    A["Classes: Join"] --> B["Enter the code"] --> C["Class content appears in Today"]
    C --> D["Study groups"] --> E["Groups ranked by timetable fit"] --> F{"Open group?"}
    F -- yes --> G["Joined"]
    F -- no --> H["Ask to join; organiser decides"]
```

### Check the week's workload (instructor)

```mermaid
flowchart LR
    A["Class: Workload"] --> B["Heatmap and table of each day"] --> C["Choose a lighter day for the new deadline"]
```

## Wireframe

The [wireframe](wireframes/index.html) is a single HTML file in grayscale, without styling
decisions, so tests judge the structure rather than the looks. Every core task above can be
completed end to end in it by following its links.
