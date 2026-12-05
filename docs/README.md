# Documentation

Sabaq is designed with its users, and the design process is documented here alongside the code.

| Document or folder | Contents |
| --- | --- |
| [case-study.md](case-study.md) | The design story of version 1.0 and the evaluation that led to 1.1: problem, process, decisions, evidence, what changed and what is open |
| [vision.md](vision.md) | The problem, the product, what is new, users, architecture and technology |
| [roadmap.md](roadmap.md) | The 30 milestones, each with its deliverables, completion criteria and status |
| [data-model.md](data-model.md) | Collections, relationships, indexes and the demo data |
| [guides/](guides/mongodb-atlas.md) | Setup guides: [MongoDB Atlas](guides/mongodb-atlas.md), [e-mail with Brevo](guides/email-brevo.md), [deployment](guides/deployment.md) |
| [research/](research/README.md) | User research: plan, instruments, anonymized data and synthesis |
| [design/](design/README.md) | Personas, task analysis, concepts, information architecture and wireframes |
| [decisions/](decisions/README.md) | Records explaining every significant design decision |
| [testing/](testing/README.md) | Heuristic evaluation, the usability benchmark against everyday tools, and the accessibility, security and performance reviews |
| [design-system/](design-system/README.md) | Tokens, themes, personalization, components and their accessibility evidence |

## Design process

```mermaid
flowchart LR
    P1["Research"] --> P2["Ideation"]
    P2 --> P3["Low-fidelity prototype"]
    P3 --> P4["Usability testing"]
    P4 --> P5["High-fidelity iteration"]
    P5 --> P4
    P5 --> P6["Benchmark"]
```
