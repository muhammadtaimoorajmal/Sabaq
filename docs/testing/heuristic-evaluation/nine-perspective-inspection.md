# Nine-perspective inspection

A structured inspection of Sabaq 1.0 from nine reviewer perspectives (E1–E9), each with its own
background, device and focus. It supplements the [design-team review](design-team-review.md) (E0)
and the [merged results](results.md).

> [!IMPORTANT]
> This is a **reviewer-profile assessment**, prepared by the design team from the nine profiles,
> the project requirements, the code and the existing E0 findings. It is not a record of what any
> person said or did. It contains no participant quotations, task times, SUS answers or interview
> data, and it is not entered into the participant research dataset. The ratings are preliminary
> judgement ratings supplied for each perspective, not measured satisfaction. Human think-aloud
> sessions and the comparative benchmark are still required (see [Limitations](#limitations)).

## Objectives

1. Inspect every core workflow from the point of view of the people Sabaq is for: technical and
   non-technical, on laptops and phones.
2. Find usability concerns before the human studies, so those studies test a better product.
3. Check that the E0 fixes still hold in the current code.
4. Give the human studies (M12 think-aloud, M29 benchmark) a focused list of what to watch.

## Profiles and scopes

| Profile | Background | Device | Focus |
| --- | --- | --- | --- |
| E1 | Technical | Laptop | Technical usability, consistency, navigation and workflows |
| E2 | Technical | Laptop | Authentication, validation, permissions, session handling and privacy |
| E3 | Technical | Laptop | Submission Checker, file naming, extensions, sizes, deadline clarity |
| E4 | Non-technical | Phone | First-time student experience, simplicity and navigation |
| E5 | Non-technical | Phone | Urdu, right-to-left layout, plain language and visual clarity |
| E6 | Non-technical | Phone | Workload, planner, scheduling and touch interaction |
| E7 | Technical | Laptop | Information architecture, workflow connections, search, discovery |
| E8 | Technical | Phone | Responsive layout, mobile performance, connectivity, offline use |
| E9 | Technical | Phone | Announcements, "seen by" receipts, study groups and updates |

## Method

Each perspective was applied to the live app and the source code, screen by screen, against
[Nielsen's ten heuristics](README.md#the-ten-heuristics). Every statement below is labelled with
its evidence:

| Label | Meaning |
| --- | --- |
| **Verified** | Confirmed in the current code, its interface text, or an automated test |
| **E0** | Already documented in the design-team review |
| **Inferred** | A design-review concern that needs a human session to confirm or reject |

Confidence is **high** for verified statements, **medium** for E0 statements re-checked in code,
and **low** for inferred concerns.

### Five-point rating

| Rating | Meaning |
| --- | --- |
| 1.0–1.9 | Poor; major usability concerns |
| 2.0–2.9 | Below expectations; substantial improvements needed |
| 3.0–3.4 | Fair; usable in important areas but improvements remain |
| 3.5–3.9 | Good; generally reasonable with some weaknesses |
| 4.0–4.4 | Very good; limited weaknesses |
| 4.5–5.0 | Excellent; consistently strong |

### Severity (0–4)

| Severity | Meaning |
| --- | --- |
| 0 | Not a usability problem |
| 1 | Cosmetic |
| 2 | Minor |
| 3 | Major |
| 4 | Critical |

## Ratings

| Profile | Rating | Band |
| --- | --- | --- |
| E1 | 3.6/5 | Good |
| E2 | 3.4/5 | Fair |
| E3 | 3.7/5 | Good |
| E4 | 3.3/5 | Fair |
| E5 | 3.0/5 | Fair |
| E6 | 3.2/5 | Fair |
| E7 | 3.5/5 | Good |
| E8 | 3.1/5 | Fair |
| E9 | 3.4/5 | Fair |
| **Overall** | **3.4/5** | Fair |

The overall rating is the mean of the nine (30.2 ÷ 9 = 3.36, rounded to 3.4). The pattern is
consistent: the technical laptop perspectives, which lean on structure and rules, rate highest;
the non-technical phone perspectives, which depend on first impressions, language and touch, rate
lowest. That is where the human studies should look hardest.

## Profile records

### E1 · Technical, laptop · 3.6/5

- **Focus:** technical usability, consistency, navigation and workflows.
- **Considered:** the app shell and navigation, Today, Timeline, task pages, Planner, settings.
- **Positive:** one navigation model on every page (sidebar on laptops, tab bar on phones);
  consistent buttons, dialogs and toasts from one design system; undo after marking a task done
  and in the planner; help for every page (verified).
- **To improve:** the next deadline appears both in the summary and in "Due today" (P7, E0,
  kept with a reason); the number of features can make the first visit feel busy (inferred).
- **Concerns and impact:** a repeated item may make a list look longer than it is (severity 1).
- **Recommendations:** re-test P7 with human participants before changing it.
- **Why 3.6:** strong consistency and recovery; remaining issues are low severity, but no human
  session has yet confirmed the workflows feel as consistent as they are built.
- **Evidence and confidence:** verified in code and tests (high); P7 from E0 (medium).

### E2 · Technical, laptop · 3.4/5

- **Focus:** authentication, validation, permissions, session handling and privacy.
- **Considered:** sign-up, e-mail confirmation, sign-in, password recovery, signed-in devices,
  data download and account deletion, class roles, receipts.
- **Positive:** sign-up no longer waits for e-mail (P8, fixed); confirmation e-mail delivered
  through an HTTPS API (P9, fixed and confirmed on the live site); a list of signed-in devices with
  sign-out; download your data; delete your account; argon2 passwords, rotating sessions and rate
  limits ([security review](../security-review.md)) (verified).
- **To improve:** a student is not told in one place what each role (student, class
  representative, instructor) may do (inferred); the free API host can still be slow on the first
  request after a quiet spell, which can look like a failed sign-in (inferred; mitigated by the
  waking notice and keep-alive).
- **Concerns and impact:** unclear permissions may make a student wonder why they cannot post
  (severity 2, provisional).
- **Recommendations:** add a short "who can do what" note to class help; watch sign-in on a cold
  server in the think-aloud sessions.
- **Why 3.4:** security and privacy controls are thorough, but permissions are explained only
  where an action is available, and the cold-start delay is outside the app's control.
- **Evidence and confidence:** security controls verified (high); permission clarity inferred
  (low).

### E3 · Technical, laptop · 3.7/5

- **Focus:** Submission Checker, file naming, extensions, sizes and deadline clarity.
- **Considered:** task pages, "How to submit", the Submission Checker and its results.
- **Positive:** the file-name rule is written in words with the student's own exact file name
  (P1, fixed); checks of name, type, real content, size and timing with an exact fix for each; the
  file never leaves the device, and the panel says so (verified).
- **To improve:** the "Ready to submit" result said only that the file follows every rule, which
  a student could read as "submitted" (verified in code).
- **Concerns and impact:** a student may believe the work is handed in and miss the real
  deadline (severity 3: rare, but costly).
- **Recommendations:** say in the result itself that the file is not submitted yet.
  **Implemented** (N1 below).
- **Why 3.7:** the strongest feature for the core problem; one wording gap with a costly failure
  mode, now fixed.
- **Evidence and confidence:** verified in code and tests (high).

### E4 · Non-technical, phone · 3.3/5

- **Focus:** first-time student experience, simplicity and navigation.
- **Considered:** sign-up on a phone, joining the demo class, the welcome, Today, a task page.
- **Positive:** the next deadline comes first on Today (P3, fixed); joining a class needs only a
  code; plain, short labels; a short optional tour (verified).
- **To improve:** the steps before seeing anything useful (create account, confirm e-mail, join a
  class) are several for a first visit (inferred); terms such as "workload" and "receipts" may
  need explaining (inferred).
- **Concerns and impact:** a first-time user may give up before joining a class (severity 2,
  provisional).
- **Recommendations:** measure time to first useful screen in the think-aloud sessions; keep the
  join code prominent on the empty Today screen.
- **Why 3.3:** clear once inside, but the first minutes carry the most risk and have not been
  observed with a first-time student.
- **Evidence and confidence:** layout verified (high); first-visit difficulty inferred (low).

### E5 · Non-technical, phone · 3.0/5

- **Focus:** Urdu, right-to-left layout, plain language and visual clarity.
- **Considered:** the language switch, every main screen in Urdu, themes and text size.
- **Positive:** a complete Urdu interface (every English string has an Urdu one), right-to-left
  layout, light, dark and high-contrast themes, adjustable text size, axe scans with no violations
  in Urdu (verified).
- **To improve:** the Urdu wording has not been reviewed by fluent readers outside the team
  (inferred); mixed English course codes and dates inside Urdu sentences may read awkwardly
  (inferred); the self-run evaluation page is in English only (verified).
- **Concerns and impact:** unnatural wording reduces trust and comprehension for Urdu-first users
  (severity 2, provisional).
- **Recommendations:** have two fluent readers review the Urdu screens; record language in every
  human session.
- **Why 3.0:** technically complete, but language quality is exactly what automated checks cannot
  judge.
- **Evidence and confidence:** coverage verified (high); wording quality inferred (low).

### E6 · Non-technical, phone · 3.2/5

- **Focus:** workload, planner, scheduling and touch interaction.
- **Considered:** Workload, the Planner on a phone, moving study slots, clash warnings.
- **Positive:** workload shown as a calendar and a table, so colour never carries meaning alone;
  the planner works without dragging, through buttons and the keyboard; phones show two tasks
  first (P4, fixed); undo and redo (verified).
- **To improve:** dragging on a small touch screen can be imprecise (inferred); what a workload
  level means (effort-weighted, not hours) may not be obvious (inferred).
- **Concerns and impact:** a slot moved to the wrong time by accident (severity 2, provisional).
- **Recommendations:** observe the "plan two hours, then move it" task on phones in the
  think-aloud sessions.
- **Why 3.2:** alternatives to dragging exist, but touch scheduling is the hardest interaction in
  the app and is unobserved.
- **Evidence and confidence:** alternatives verified (high); touch difficulty inferred (low).

### E7 · Technical, laptop · 3.5/5

- **Focus:** information architecture, workflow connections, search and discoverability.
- **Considered:** the site map, announcement-to-task links, the command palette, help.
- **Positive:** a deadline announcement creates the task for the whole class; the command palette
  (Ctrl+K) finds pages, actions, tasks, announcements, classes and groups; a search button on
  phones; shortcuts can be turned off (verified).
- **To improve:** the palette is powerful but may be found only through the tour or help
  (inferred).
- **Concerns and impact:** users who never find search scroll instead (severity 1, provisional).
- **Recommendations:** include a search task in every human session (T8 and B6 on the evaluation
  page already do).
- **Why 3.5:** a clear structure with strong links between features; discoverability of the
  power features is unproven.
- **Evidence and confidence:** structure verified (high); discoverability inferred (low).

### E8 · Technical, phone · 3.1/5

- **Focus:** responsive layout, mobile performance, connectivity and offline use.
- **Considered:** every page at phone width, the first visit, offline use, the waking notice.
- **Positive:** no sideways scrolling on any page, checked on a phone viewport by the end-to-end
  tests; Lighthouse on a simulated phone on slow 4G, live site: performance median 91; works
  offline after the first visit and says how old the saved data is; the waking notice floats
  without moving the page (verified).
- **To improve:** on the free hosting plan, the first request after a long quiet spell can still
  take up to a minute (verified, hosting limit); signed-in pages score lower than the landing page
  on a local build ([performance](../performance.md)) (verified).
- **Concerns and impact:** a slow first visit on mobile data looks broken (severity 2).
- **Recommendations:** keep the keep-alive job; move the API to an always-on plan when the
  project has users; continue the open performance work.
- **Why 3.1:** good engineering, but phone users on slow networks feel every second, and part of
  the delay is outside the code.
- **Evidence and confidence:** measurements verified (high).

### E9 · Technical, phone · 3.4/5

- **Focus:** announcements, "seen by" receipts, study groups and updates.
- **Considered:** the inbox, announcement edits and history, receipts, study groups.
- **Positive:** six structured announcement types; edit history; receipts explain that "seen"
  means it appeared on screen, not that it was read closely; groups ranked by timetable fit, with
  join requests that can be withdrawn (verified).
- **To improve:** when an announcement is edited, how its task changes may not be obvious to a
  student (inferred); receipts could feel like monitoring to some students (inferred).
- **Concerns and impact:** a student may miss a changed deadline (severity 2, provisional).
- **Recommendations:** observe a "deadline changed" scenario in the think-aloud sessions; ask
  about receipts in the debrief.
- **Why 3.4:** the features work and explain themselves, but update awareness and receipt privacy
  are perceptions only people can report.
- **Evidence and confidence:** features verified (high); perceptions inferred (low).

## Consolidated findings

N-issues are new from this inspection; P-issues are E0 problems re-checked here.

| Issue ID | Profile | Feature | Problem | Severity | Priority | Recommendation | Implementation status | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| N1 | E3 | Submission Checker | "Ready to submit" did not say the file is not submitted yet | 3 | High | Say so in the result | Fixed (English and Urdu, tests) | Verified |
| N2 | E2 | Classes | What each role may do is not explained in one place | 2 | Medium | A "who can do what" note in class help | Planned; confirm need in think-aloud | Inferred |
| N3 | E4 | Onboarding | Several steps before the first useful screen | 2 | Medium | Measure time to first useful screen | To test in M12 | Inferred |
| N4 | E5 | Urdu | Urdu wording not reviewed by fluent readers | 2 | Medium | Review by two fluent readers | Planned | Inferred |
| N5 | E5 | Evaluation page | The self-run evaluation page is English only | 2 | Medium | Offer it in Urdu | Planned | Verified |
| N6 | E6 | Planner | Dragging on a small touch screen can be imprecise | 2 | Medium | Explain the tap-to-move form; observe on phones | Explained in the planner; still to observe in M12 | Inferred |
| N12 | E4 | Navigation | On phones, Settings is only in the account menu | 2 | Medium | A Settings button in the phone header | Fixed (interface tests) | Verified |
| N7 | E6 | Workload | Meaning of a workload level may be unclear | 2 | Low | Check the page help in think-aloud | To test in M12 | Inferred |
| N8 | E7 | Search | The command palette may not be discovered | 1 | Low | Include a search task in every session | In the evaluation page (T8, B6) | Inferred |
| N9 | E8 | Hosting | First request after a quiet spell can take up to a minute | 2 | Medium | Keep-alive; always-on plan when there are users | Mitigated (keep-alive, waking notice) | Verified |
| N10 | E9 | Announcements | How an edited announcement changes its task may be missed | 2 | Medium | Observe a "deadline changed" scenario | To test in M12 | Inferred |
| N11 | E9 | Receipts | Receipts could feel like monitoring | 2 | Low | Ask in the debrief; wording already explains | To test in M12 | Inferred |
| P7 | E1 (E0) | Today | Next deadline repeated in "Due today" | 1 | Low | Re-test with people before changing | Not changed, with reason | E0 |

No severity 4 issues were found. The one severity 3 issue (N1) is fixed.

## E0 traceability

Every E0 fix was re-checked in the current code and its tests.

| E0 issue | Status now | Matching perspective | Further action |
| --- | --- | --- | --- |
| P1 | Fixed: rule in words, exact file name (unit test) | E3 | None |
| P2 | Fixed: banner on Today and Settings, deferrable | E2, E4 | None |
| P3 | Fixed: next deadline before offers | E4 | None |
| P4 | Fixed: two tasks first on phones | E6 | Observe on phones (N6) |
| P5 | Fixed: Close button in the palette | E7, E8 | None |
| P6 | Fixed: invite folded for students | E4 | None |
| P7 | Not changed, with reason | E1 | Re-test with people |
| P8 | Fixed: sign-up does not wait for e-mail (API test) | E2 | None |
| P9 | Fixed: confirmation e-mail delivered on the live site | E2 | None |
| P10 | Fixed: keep-alive, no session check on a new device | E8 | Hosting limit remains (N9) |

## Changes made

| Issue | Change | Checked by |
| --- | --- | --- |
| N1 | The "Ready to submit" result now ends "It is not submitted yet: submit it where your teacher asked.", in English and Urdu | Interface test and the Submission Checker end-to-end test |
| N8 | The self-run evaluation page times a search task in Sabaq (T8) and in the usual tools (B6) | End-to-end test of the evaluation page |

## Limitations

- **Not a human study.** This inspection does not satisfy M12's five think-aloud sessions or
  M29's six benchmark participants. Inferred concerns are hypotheses for those sessions, not
  findings.
- **Ratings are judgements.** The ratings are preliminary, supplied per perspective; they are not
  SUS scores and are not averaged with any participant data.
- **One team.** All nine perspectives were applied by the design team, so they share its blind
  spots. Independent evaluators may find problems none of these perspectives did.
- **Still needed:** five think-aloud sessions on laptops and phones; independent heuristic forms
  from three to five evaluators; the comparative benchmark ([protocol](../usability-benchmark/README.md)).
