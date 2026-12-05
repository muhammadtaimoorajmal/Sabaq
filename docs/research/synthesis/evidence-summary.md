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
| Participant research | **None committed yet**: no interviews, observations, survey responses or artifacts | Yes, once it exists |

## Research questions

| Question | Known today | Not yet known |
| --- | --- | --- |
| RQ1 | Sabaq can show every deadline in one place, first on Today | How students learn about deadlines now, and what they trust |
| RQ2 | The checker catches every seeded mistake in its test set | How often students make submission mistakes, and their cost |
| RQ3 | Workload is shown as a calendar and a table | Whether deadline clusters surprise students |
| RQ4 | Receipts and structured posts exist | How senders work today and what feedback they get |
| RQ5 | The evaluation page records which tools people use | Why people keep or abandon tools |
| RQ6 | The app works on phones, offline, in Urdu, with no axe violations | The real device, network, language and access mix |

## Hypotheses

All five ([verdicts](hypotheses.md)) are **pending**. None is supported, challenged or rejected,
because no participant data exists.

## What closes M08

1. Five to seven student and two to three staff or class-representative interviews.
2. Two to three contextual inquiries.
3. Thirty or more survey responses, analysed with `npm run research:survey`.
4. Twenty or more redacted announcement and handout examples.
5. An affinity map whose every insight cites two independent sources (`npm run lint:research`).
