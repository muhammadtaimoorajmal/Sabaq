# Hypothesis verdicts

Each hypothesis from the [research plan](../research-plan.md#3-hypotheses) is decided from at least two methods: the survey, which applies its pre-registered thresholds automatically in the [survey analysis](../findings/README.md), and interviews or observations, through the insights in the [affinity map](affinity-map.md).

**Status:** decided from qualitative evidence, December 2026. The interviews-and-observations
column is complete: routine notes and session comments from nine participants (eight students and
one class representative), synthesised in the [affinity map](affinity-map.md). **The optional
30-response survey was not run**, so the survey column is "insufficient data" for every
hypothesis and, by the rule below, each verdict is **Open: decided by qualitative evidence alone,
marked as weaker**. The strength of the qualitative evidence is stated for each.

Product requirements, the design-team review (E0) and the
[nine-perspective inspection](../../testing/heuristic-evaluation/nine-perspective-inspection.md)
are not participant evidence and cannot decide a hypothesis. What is and is not known is summarised in
the [evidence summary](evidence-summary.md).

| Hypothesis                                                                                       | Survey  | Interviews and observations                                                                   | Verdict                                              |
| ------------------------------------------------------------------------------------------------ | ------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **H1** Students learn about deadlines late because announcements are buried in chat groups       | Not run | Supports: 4 of 9 missed or nearly missed something; 1 disconfirms                             | **Open, qualitatively supported** (strong)           |
| **H2** Students lose marks to avoidable submission mistakes                                      | Not run | Supports: 3 of 9 report a real submission mistake (one lost mark); 1 avoids it by re-checking | **Open, qualitatively supported** (moderate)         |
| **H3** Students cannot anticipate weeks where deadlines cluster                                  | Not run | Supports: 2 students and the class representative                                             | **Open, qualitatively supported** (moderate)         |
| **H4** Senders cannot tell whether announcements reached everyone, and answer repeated questions | Not run | Supports: one sender, corroborated by two receivers                                           | **Open, qualitatively supported** (weak: one sender) |
| **H5** Tracking tools are abandoned mainly because of manual effort                              | Not run | Partly supports: effort is the main reason for abandoning, but most never adopt a tool        | **Open, partly supported**                           |

## How verdicts are reached

| Survey verdict    | Qualitative evidence  | Overall verdict                                                   |
| ----------------- | --------------------- | ----------------------------------------------------------------- |
| Supported         | Supports              | **Supported**                                                     |
| Supported         | Contradicts or absent | **Partly supported:** explain the difference                      |
| Not supported     | Supports              | **Partly supported:** explain the difference                      |
| Not supported     | Contradicts or absent | **Rejected**                                                      |
| Insufficient data | Any                   | **Open:** decided by qualitative evidence alone, marked as weaker |

A rejected hypothesis is a result, not a failure: the matching feature is redesigned or dropped, and the change is recorded in the [design rationale](../../decisions/README.md).

## Evidence per hypothesis

### H1

- **Predicts:** Announcements buried in chat groups make students learn about deadlines late.
- **Supporting:** all nine rely on WhatsApp groups (P1-01, P2-01, P3-01, P4-01, P5-01, P6-01,
  P7-04, P8-01, S1-01). Four describe a concrete miss or near miss caused by the stream: a quiz
  buried under 80+ messages (P1-02), a lab reminder nobody pinned (P2-02), a makeup class found by
  scrolling back (P3-02), a lab deadline lost to chatter (P4-02). Insight I1.
- **Disconfirming:** P7-03 has "never missed a major assignment", because they check the LMS every
  few days and keep a calendar (P7-01); the problem is weaker for students who already consolidate.
- **Verdict:** open, qualitatively supported (strong). Survey not run.

### H2

- **Predicts:** Students lose marks to avoidable submission mistakes (name, type, size, timing).
- **Supporting:** one lost mark for a wrong name and type (P2-03); a wrong type that needed the
  portal reopened (P6-04); a wrongly renamed upload at 11:59 PM (P8-02); missed rules in long
  English PDFs (P5-02); conventions that differ per teacher (P3-03, P4-03); 10–15 students asking
  the class representative for the file name (S1-02). In the session, the checker caught a real
  wrong file name (O3-01). Insight I2.
- **Disconfirming:** P1-03 never lost marks, because they re-check every handout by hand. The cost
  there is effort, not marks.
- **Verdict:** open, qualitatively supported (moderate): the mistakes are frequent, but only one
  participant reported a measured mark loss.

### H3

- **Predicts:** Students cannot anticipate weeks where deadlines cluster.
- **Supporting:** labs and quizzes pile up on one Thursday unnoticed until Tuesday night (P6-02);
  three assignments at once mix up a notebook plan (P5-03); teachers set two deadlines on one day
  because they cannot see other courses (S1-04). The workload view was liked for exactly this
  (O6-02). Insight I3.
- **Disconfirming:** none; six participants did not mention clusters either way.
- **Verdict:** open, qualitatively supported (moderate).

### H4

- **Predicts:** Senders cannot tell who saw an announcement and answer repeated questions.
- **Supporting:** the class representative receives 10–15 direct questions two hours after
  forwarding a deadline (S1-02) and cannot see who saw a post (S1-03); receivers confirm the
  pattern: they ask the group and friends (P5-01) and miss posts sent earlier in the day (P4-02).
  Receipts and paste-to-structure were valued for this (O9-01). Insight I5.
- **Disconfirming:** none, but only one sender took part and no instructor.
- **Verdict:** open, qualitatively supported (weak: one sender).

### H5

- **Predicts:** Tracking tools are abandoned mainly because keeping them up to date is manual work.
- **Supporting:** Notion and Excel dropped after week 4 because "manual entry took too long"
  (P1-04); Notion dropped because "copying every assignment manually got tedious" (P7-02). Insight
  I4.
- **Disconfirming or different:** a paper diary was dropped because it was not carried (P3-04);
  planning apps are not tried because they seem difficult (P4-04); two plan reactively and never
  adopted a tool (P2-04, P8-03). Calendars are kept, for a few major dates only (P6-03, P7-01).
- **Verdict:** open, partly supported. Manual effort is the main reason among those who abandoned a
  digital tool (2 of 3 abandoners), but most participants never adopted one, for reasons of habit
  and perceived difficulty. The design response is the same: deadlines must arrive already entered.
