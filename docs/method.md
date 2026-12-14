# UXtoSpec: the method

UXtoSpec is an evidence-driven UX process method that ends in a software development specification. This is the master document: the index of the method and the source of truth. The working documents it was designed in live in [`docs/reference/`](reference/README.md), as history.

## Positioning

UXtoSpec **does not replace** Spec-Driven Development (SDD): it is the stage before it. Tools like Spec Kit, OpenSpec and BMAD start from the requirement or the PRD and assume you already know what to build. UXtoSpec starts from UX research and process. It hands those tools, or a dev team with no method at all, a spec in which every requirement points to the problem and the evidence that justify it.

It puts people back at the center, against "AI slop": **AI extracts, organizes and drafts; people make the decisions and give the sign-off.** The method rests on the established UX toolkit: Double Diamond, Nielsen's heuristics, HEART, How Might We, moderated testing with think-aloud, problem severity.

| UXtoSpec **is** | UXtoSpec **is not** |
| --- | --- |
| A design process centered on the user and the process | A replacement for SDD |
| The stage that precedes and feeds the specification | A code generation tool |
| Applicable to new (greenfield) and existing (brownfield) systems | A fixed, many-phase process for every demand |
| Run by people with support from AI agents | A flow where AI decides alone |

## Constitution

Non-negotiable principles, checked by the agents at every stage and, when possible, by `uxtospec check`. In a project, they live in `.uxtospec/constitution.md`.

1. **Every claim cites the evidence.** No origin, no finding.
2. **What has no evidence becomes a question or a hypothesis, never a fact.**
3. **Everything traceable by ID down to the evidence.** See [traceability.md](traceability.md).
4. **People become roles.** Anonymize before any processed file exists.
5. **Sources are read-only.** The agent reads `raw/` and never writes to it.
6. **Flow before screen.** No prototype before the slice's flow is mapped, in a user flow or in the process map.
7. **Fidelity of behavior, not of stack.** The prototype respects data, permissions, states and rules, in any lightweight stack.
8. **Knowledge outside the chat.** Everything becomes a versioned artifact, reviewed in a pull request.
9. **The human approves.** AI speeds things up; people make the decisions and give the sign-off.

Do not confuse these with each project's experience principles (XP-NN, in Definition).

## Triage: project and cycle

The method works on two levels. **The project says what exists in the method. The demand says how much of the method runs now.**

- **Project**, asked once by the installer (`npx uxtospec`) and saved in `uxtospec/config.yaml`: terrain (greenfield or brownfield), scope (whole system or one part), project type, spec target and content language. It defines which sources, artifacts and output formats exist.
- **Demand**, asked at every cycle by `/uxtospec` in Claude Code and saved in `uxtospec/cycles/<cycle>/cycle.yaml`: adjustment, new feature, new product or module, full redesign. It defines which stages run, how deep, and how many validation rounds.

Each cycle has a **tier** ([standard.md](standard.md#tiers)): Core, Extended or Complete, plus the brownfield modifier. The tier says which artifacts the cycle recommends. Every cycle runs the five stages; what it skips is recorded as a waiver in `cycles/<cycle>/waivers.md`, with the reason, the risk and who accepted it. The project has a default tier in `config.yaml`; each cycle confirms or changes it in `cycle.yaml`. In greenfield, the first cycle is always "new product". Decisions: [decisions-2026-12-13.md](decisions-2026-12-13.md), #26–#32.

Project types: Application, Website, Other ([installer-flow.md](installer-flow.md#q3--project-type)). They are a context, not separate processes.

TODO(decision): the recommended tier per project × demand. Draft, in `src/tiers.js`:

| Demand \ Project | Website | Other | Application |
| --- | --- | --- | --- |
| Adjustment | Core | Core | Core |
| New feature | Core | Extended | Extended |
| New product or module | Core | Extended | Complete |
| Full redesign | Extended | Complete | Complete |

The project scope (whole system or one part) stays in the project: it says what the UXtoSpec project covers. The demand and the tier, per cycle, say how much of it runs now ([decisions-2026-12-13.md](decisions-2026-12-13.md), #41).

Knowledge about the system does not restart with each demand: sources, findings, problems, prototype, spec and decisions accumulate. An adjustment requested six months later already finds all of that.

## The five stages

```mermaid
flowchart LR
  subgraph D1["First diamond: the right problem"]
    direction LR
    A["1. discover<br/>diverge"] --> B["2. define<br/>converge"]
  end
  subgraph D2["Second diamond: the right solution"]
    direction LR
    C["3. prototype<br/>diverge"] --> V["4. validate"] --> E["5. specify<br/>converge"]
    V -- "problem 3–4" --> C
  end
  B --> C
```

| Stage | In | Out | Document |
| --- | --- | --- | --- |
| **1. Discovery** | Triage and raw material | `discover/discovery-report.md` | [01-discover.md](01-discover.md) |
| **2. Definition** | Validated report | `cycles/<cycle>/definition.md`, with agreed scope | [02-define.md](02-define.md) |
| **3. Prototyping** | Definition and process map | Prototype of each slice, published | [03-prototype.md](03-prototype.md) |
| **4. Validation** | Published prototype | `findings.md` for each round: approve or redo | [04-validate.md](04-validate.md) |
| **5. Specification** | Approved slice | `specify/<capability>/spec.md` + published prototype | [05-specify.md](05-specify.md) |

Validation with users is the most important stage of the method.

## Decisions

Decisions that cut across stages live in `decisions/NNNN-<slug>.md`, in MADR format: status, context and problem, options considered, chosen option with the reason, consequences, and links to the IDs. Always record: agreed scope, slicing, visual base, every post-test adjustment that changes behavior, every exception to an experience principle, and every change of a cycle's tier.

## Documents

| Document | Content |
| --- | --- |
| [folder-structure.md](folder-structure.md) | The folder tree (contract), naming conventions, raw vs processed, language |
| [traceability.md](traceability.md) | IDs, origin line, anonymization and `uxtospec check` |
| [01-discover.md](01-discover.md) to [05-specify.md](05-specify.md) | One stage per file |
| [manifesto-notes.md](manifesto-notes.md) | Notes for the manifesto, as they come up in practice |
| [standard.md](standard.md) | Universal UX Standard: 43 artifact types, minimum fields, tiers and where each type lives |
| [decisions-2026-12-13.md](decisions-2026-12-13.md) | Universal UX Standard, artifact tiers, waivers and coverage score, adapter priority |

## Open items

Marked in the text as `TODO(decision)`:

1. Base stack for prototypes: decided ([03-prototype.md](03-prototype.md#base-stack)).
2. Default UXtoSpec design system ([03-prototype.md](03-prototype.md#uxtospec-default-design-system)).
3. Project size taxonomy and tiers (above). Partly decided: artifact tiers, brownfield modifier, waivers, and tiers in place of tracks ([decisions-2026-12-13.md](decisions-2026-12-13.md)). Project types decided (#45). Still open: the recommended tier for each project × demand (the draft above stays until the first real project with tiers).
4. Usage data collection ([01-discover.md](01-discover.md#3-sources)).
5. Format of each target adapter ([05-specify.md](05-specify.md#output-by-target)). Priority decided: development team, BMAD, OpenSpec, vibe coding tools ([decisions-2026-12-13.md](decisions-2026-12-13.md)). Dev team decided and built (`uxtospec export`). The others are still open.
6. Templates for `spec.md`, `behavior-record.md` and `spec-delta/` ([05-specify.md](05-specify.md#spec-content)). Delta format for an existing capability decided, with its template `spec-delta.md` ([05-specify.md](05-specify.md#delta-for-an-existing-capability)).
7. Central register of open questions: decided, none; the index and the export list them ([traceability.md](traceability.md#ids)).
8. Scope in the project or in the cycle: decided, in the project (above).
9. Protecting `raw/` on Windows ([folder-structure.md](folder-structure.md#protecting-raw-from-writes)).
10. Canonical name of item fields: decided, English (`Origin:`, `Status:`, `Class:`). The old `Origem:` and `Classe:` are still accepted ([traceability.md](traceability.md#item-format)).
11. Section titles of a spec delta in other languages. For now they stay in English (`Added`, `Modified`, `Removed requirements`). Still open: accepting translated aliases per language, as with `Origem:` ([05-specify.md](05-specify.md#delta-for-an-existing-capability)).
