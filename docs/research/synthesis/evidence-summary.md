# Evidence summary

What Sabaq's research and evaluation can and cannot claim today, with every source kept in its own
category so that requirements and inspections are never mistaken for participant evidence.

## Sources, by kind

| Kind | What exists | Can it decide a hypothesis? |
| --- | --- | --- |
| Project requirements | [Vision](../../vision.md), [research plan](../research-plan.md) with RQ1–RQ6 and H1–H5, [roadmap](../../roadmap.md) | No: they state assumptions |
| Design-team review (E0) | Ten problems on the live app, nine fixed, one kept ([review](../../testing/heuristic-evaluation/design-team-review.md)) | No: it inspects the product |
| Nine-perspective inspection | Ratings and concerns from nine reviewer profiles ([inspection](../../testing/heuristic-evaluation/nine-perspective-inspection.md)) | No: it is a design-team inspection |
| Automated measurements | Tests, accessibility scans, Lighthouse, parser and checker accuracy on labelled cases | No: they measure the software |
| Participant research | Routine notes and session comments from nine participants (eight students, one class representative), in the [affinity map](affinity-map.md); timed tasks and SUS in the [benchmark](../../testing/usability-benchmark/report.md). No survey, no collected artifacts | Yes; without the survey, only as "open" verdicts |

## Research questions

| Question | Known from participants | Still not known |
| --- | --- | --- |
| RQ1 | All nine rely on WhatsApp groups; four missed or nearly missed something buried there (I1) | How common this is across a whole cohort |
| RQ2 | Naming rules differ per teacher; three report a real cost; one avoids it by re-checking (I2) | How often marks are lost, in numbers |
| RQ3 | Clusters are noticed days late; teachers cannot see other courses (I3) | Whether the workload view changes behaviour over a semester |
| RQ4 | One class representative answers 10–15 repeat questions and cannot see who saw a post (I5) | Instructors' view; more than one sender |
| RQ5 | Digital trackers are dropped for manual entry; calendars kept only for major dates (I4) | Long-term adoption of Sabaq itself |
| RQ6 | Five of nine used phones; connections drop; one prefers Urdu and finds formal Urdu slow (I6, I8) | The device, network and language mix of a whole cohort |

## Hypotheses

All five are decided in [hypotheses](hypotheses.md) as **open**, because the survey was not run:
H1 is qualitatively supported (strong), H2 and H3 (moderate), H4 (weak, one sender) and H5 partly
supported.

## What was done, and what was not

| Planned for M08 | Done |
| --- | --- |
| Five to seven student and two to three staff or class-representative interviews | Eight students and one class representative, as short written routine notes |
| Two to three contextual inquiries | Nine self-run sessions with comments (`O1`–`O9`), not observed in person |
| Thirty or more survey responses | **Not run** (optional; the instrument and `npm run research:survey` are ready) |
| Twenty or more redacted announcement and handout examples | Not collected |
| An affinity map whose every insight cites two independent sources | Done: eight insights, each from at least two people (`npm run lint:research`) |
