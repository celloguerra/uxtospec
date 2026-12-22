# Decisions of 2026-12-13: Universal UX Standard and artifact tiers

Dec 13, 2026 · Marcelo Guerra

Decisions taken while designing the Universal UX Standard. Tie-breaking criteria, in order: what the UX discipline has consolidated (ISO 9241-210, NN/g and the schools below), what SDD tools have standardized (BMAD, OpenSpec), and the goals of UXtoSpec (traceability, local sources, anonymization, open source).

## Universal UX Standard

| # | Topic | Decision |
| --- | --- | --- |
| 1 | Purpose | UXtoSpec defines a tool-neutral standard for UX knowledge. Output adapters read it and never define it. |
| 2 | Basis | Eleven schools: ISO 9241-210, Double Diamond, Design Thinking, Contextual Design, Goal-Directed Design, Elements of User Experience, Lean UX, GV Design Sprint, Service Design, Usability Engineering (NN/g), Jobs to Be Done. All share four activities (understand context, specify requirements, design, evaluate). |
| 3 | Structure | Six knowledge kinds: context, evidence, insight, framing, solution, validation. Forty-three artifact types, named by what they hold. School names are kept as aliases. |
| 4 | Item format | The format already enforced by `uxtospec check` stays: a heading with an immutable ID, then `Status:` and `Origin:` lines, several items per file. No YAML front matter in artifacts. |
| 5 | Types | A file's type comes from its path (folder contract). An item's type comes from its ID prefix. |
| 6 | Index | `uxtospec check` generates one index of every item (type, status, origin, file). Every adapter reads it and writes to `specify/exports/<target>/`. |
| 7 | New prefixes | Proposed: `JOB` (job to be done), `UF` (user flow), `SC` (scenario). Every other new type is a document identified by its path. |

## Artifact tiers

| # | Topic | Decision |
| --- | --- | --- |
| 8 | Tiers | Three tiers: Core (12 artifacts), Extended (27) and Complete (43). Each tier includes the one below. The installer recommends a tier; the designer can change it. |
| 9 | Core | The minimum for a quality result, one artifact per link of the evidence chain: project brief, business goals, interview records (at least 3 people), expert review, persona, problem statement, requirement, success metrics, user flow, prototype, content spec, test report. |
| 10 | Extended adds | Context of use, stakeholder map, research plan, support analysis or usage data, synthesis, current journey, discovery report, experience principles, prioritization, information architecture, behavior spec, process map, accessibility audit, test plan, test session. |
| 11 | Complete adds | System inventory, competitive analysis, the other of support analysis and usage data, document review, field observation, survey, content audit, job, current process, service blueprint, divergence map, How Might We, hypothesis, future journey, scenario, design system. |
| 12 | Accessibility | WCAG 2.2 AA is a baseline line in the requirements at every tier. The full accessibility audit is an Extended artifact. |
| 13 | Brownfield | Terrain (greenfield or brownfield) stays the first triage question. Brownfield is a modifier on any tier, never a forced jump to Complete. It can be switched on at any point in a cycle. It adds current journey, system inventory, document review, current process and divergence map. |

## Guidance, not gates

| # | Topic | Decision |
| --- | --- | --- |
| 14 | Principle | UXtoSpec recommends a path and never blocks it. This extends the rule already used for requirements (`Unvalidated:` is a warning, not an error). |
| 15 | Waiver | A skipped artifact is recorded in the cycle as `Skipped: <type> — <reason>`, with the risk accepted. It is never silent. |
| 16 | Coverage score | `uxtospec check` reports how much of the recommended path was followed, plus traceability health. It is printed on every generated spec. A waived item counts as a known gap, not as done. The score does not predict a loss of quality in percent. The report states in words which evidence is missing and what that risks. |
| 17 | Next cycle | Waived items become the backlog of the next cycle. |
| 18 | Hard rules | Two rules cannot be waived: anonymization of participants and valid ID references. They are the only rules with no waiver and no escape hatch (see #24). |

## Stages, chain and waivers

Added the same day, to resolve contradictions between the tiers and the method.

| # | Topic | Decision |
| --- | --- | --- |
| 21 | Method scaffolding | `definition.md`, `slicing-plan.md`, `slices/`, `changes.md`, `spec-delta/`, `decisions/` and open questions (Q) are method scaffolding, not artifact types. They exist at every tier, outside the 43 types and the coverage score. In Core they are short. |
| 22 | Stage completion | A stage is done when every artifact its tier recommends for it is present or waived, and the designer has validated it. In a tier without a discovery report, Discover and Define close together, with the `Validated:` line of `definition.md`. With a discovery report, the gates stay as they are. |
| 23 | Requirement in the chain | The requirement (R) is framing by nature, but it is written last, in `specify/`, and cites the validation (V). The chain: framing (P, M, XP, HMW, JOB) → solution (UF, FL, SC, prototype) → validation (V) → requirement (R). A solution item cites framing, never an R. |
| 24 | Waiver scope | A waiver (`Skipped:`) covers a whole artifact the tier recommends. The item rules of `uxtospec check` stay as they are: an error stays an error, with the escape hatches that exist (`Unvalidated:`). |
| 25 | Core artifacts | The three Core types without a place get one. `business-goals`: `discover/business-goals.md`, global, no IDs. `user-flow`: `define/user-flows/uf-NN-<slug>.md`, prefix `UF` confirmed, separate from the process map (FL). `content-spec`: `specify/<capability>/content-spec.md`, the single place for interface copy, one section per screen, so a spec delta replaces only the screens that change. Principle 6 (flow before screen) accepts a user flow or the process map. A solution item (UF, FL) that cites no framing, or cites an R, gets a warning. |

## Tiers in practice

Added the same day, before tying tiers to the CLI.

| # | Topic | Decision |
| --- | --- | --- |
| 26 | Where the tier lives | Both levels. `config.yaml` holds the project's default `tier:`, recommended by the installer. `cycle.yaml` holds the cycle's `tier:` and `brownfield:`. `uxtospec cycle new` fills them from the project (brownfield follows the terrain) and accepts `--tier` and `--brownfield`; it says when the table recommends another tier for the demand. |
| 27 | Tracks | Tiers and waivers replace tracks. Every cycle runs the five stages; skipping work is a waiver. `cycle.yaml` no longer has `track:` (older files keep it, and it is ignored). |
| 28 | Recommended tier | A draft table of project type × demand → tier, in `src/tiers.js`: adjustment → Core; new feature → Core, Extended, Extended; new product → Core, Extended, Complete; full redesign → Extended, Complete, Complete (website, e-commerce, application; e-commerce became Other in #45). Still a `TODO(decision)` of open item 3. |
| 29 | Waivers file | `cycles/<cycle>/waivers.md`, method scaffolding. One block per waiver: `Skipped: <type> — <reason>`, `Risk:`, `Accepted by: <role>`. `cycle new` lists the last closed cycle's waivers as the new cycle's backlog. |
| 30 | Coverage score | A type is present by the rule of its place: a filled file (not only its template), a folder with content, a source with active findings (interviews: at least 3 people), items with the type's ID. Cycle files count only in the current cycle. An absent artifact of a done stage is missing (a warning, never an error); of the current stage, to do; of a later stage, not yet. `check` prints the counts, a risk sentence for each gap, and how many requirements reach evidence. Types with no place in the method yet are listed apart. |
| 31 | Status | With a tier, a stage is done when its recommended artifacts are present or waived and the designer has validated it. Without a discovery report in the tier, Discover and Define close together with the `Validated:` line of `definition.md`. Prototype, Validate and Specify still follow the slices. |
| 32 | Projects without a tier | No coverage score, and the status works as before. Updating the method asks the tier once in a terminal, or takes `--tier`. |

## Outputs

| # | Topic | Decision |
| --- | --- | --- |
| 19 | Adapter priority | 1) development team handoff, 2) BMAD, 3) OpenSpec, 4) vibe coding tools. |
| 20 | Implementation order | 1) record these decisions; 2) unblock the first output: delta format for an existing capability and the generated index; 3) complete the Core (business goals, user flow and content spec as their own artifacts); 4) tie tiers to tracks, waivers and coverage score in `check`; 5) adapters in priority order; 6) Extended and Complete artifacts when a real project needs them. |
| 33 | Dev team adapter | `uxtospec export` (target from `spec_target`, or `--target`) writes `specify/exports/dev-team/`: the canonical files per capability with the active cycle's delta applied in memory, links outside the export turned into text with the project path, a generated `README.md` (capabilities, coverage, open questions, prototypes), a generated `traceability.md` (every cited ID down to the evidence) and the last round's prototype of each slice. Each `spec.md` starts with the coverage block. It refuses while `check` finds errors. The folder is regenerated whole and committed; `check` ignores it. |
| 34 | Generated text | The fixed text that the CLI writes inside a project (exports) follows the project's `language`: pt-BR, en and es, in `src/i18n.js`, with the Core risk sentences and the type labels. Other languages fall back to English. Only the export's `README.md` carries the date, so an export with no change in the spec leaves every other file as it was. |

## Before the next adapters

| # | Topic | Decision |
| --- | --- | --- |
| 35 | Requirement priority | An R may carry `Priority: must \| should \| could` (MoSCoW). Optional; `check` refuses any other value. The index and the export show it. |
| 36 | Persona confidence | A persona carries `Confidence: evidenced \| assumed`. `Status:` stays as it is. A persona marked `evidenced` that cites no F or D gets a warning. An assumed one is a proto-persona. |
| 37 | Demand type and the brief | The demand type belongs to each cycle (`cycle.yaml`). It leaves the minimum fields of `project-brief`. |
| 38 | Open questions register | No central register. Questions are born where the gap shows up; `check --index` and the export's README list the open ones. Closes open item 7. |
| 39 | A slice that is not specified | It can leave the cycle as `Status: deferred`, citing the decision (DEC) that defers it in `slices/<slice>.md`. `cycle close` accepts it; its requirements stay out of the delta. Deferred slices do not hold the cycle's stage back. The next `cycle new` lists them in the backlog, with the waivers. |
| 40 | Tier table | The draft of #28 stays until the first real project with tiers. |
| 41 | Scope in the project or in the cycle | Scope stays in the project: what the UXtoSpec project covers. Demand and tier, per cycle, say how much of it runs now. Closes open item 8. |
| 42 | Greenfield scope question | None. The tier already says how deep the work goes. |
| 43 | Merging the 43 types | The 43 types stay until the Extended and Complete artifacts are built (step 6 of #20). |
| 44 | Stage of each type | The stage column of the standard is confirmed: `status` already uses it. Places for the types without one come with step 6. |
| 45 | Project types | Application, Website and Other (decided 2026-12-14). An online store is a website, a marketplace an application; mobile is a delivery platform, not a type. Types are a context for the UX work, not separate processes. The value `ecommerce` becomes `other` in the installer; an older `ecommerce` is read as `website`, and no file is rewritten. In the draft table of #28, Other gets its own column: Core, Core, Core, Extended (adjustment, new feature, new product, full redesign). Definitions: [installer-flow.md](installer-flow.md#q3--project-type). |

## Slices

| # | Topic | Decision |
| --- | --- | --- |
| 46 | Where a slice's status lives | Decided 2026-12-22, after a field report where the two hand-written copies drifted apart. The source is the field lines of `slices/<slice>.md` (Status, Problem, Flows, Depends on, Deferred by), in English; the list and order, `slices:` in `cycle.yaml`. The table of `slicing-plan.md` is generated between markers, and no command reads it. Only `uxtospec slice status`, `uxtospec slice sync` and `uxtospec cycle close` write. Gates: `approved` needs a validated last round, `specified` needs `approved`, `deferred` needs an existing decision; going back is free. The generated headers are in English. Rules and migration: [folder-structure.md](folder-structure.md#migration-notes). |

## Effect on open items

| Open item ([method.md](method.md#open-items)) | Status |
| --- | --- |
| 3. Project size taxonomy and tracks | Partly decided: artifact tiers, brownfield modifier and waivers (#8–#18), scaffolding and stage completion per tier (#21–#22), tiers replace tracks (#26–#32). Still open: the final tier for each project type × demand (the draft of #28 stays until the first real project, #40). |
| 5. Format of each adapter | Priority decided (#19). Dev team format decided (#33). The others are still open. |
| 7. Central register of open questions | Decided (#38): no central register; the generated index and the export list them. |
| 8. Scope in the project or in the cycle | Decided (#41): scope stays in the project. |
| 2, 4, 6, 9, parallel cycles | Unchanged. |
