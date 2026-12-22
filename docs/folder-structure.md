# Folder structure

This tree is a **contract**. Findings, sources, decisions and specs reference each other by path and by ID. Renaming a folder breaks traceability in every project that already uses the method. Changes here only with a recorded decision and a migration note.

## Principles

- **One folder per stage**, with the Double Diamond verbs: `discover`, `define`, `prototype`, `validate`, `specify`. In the tree, validation lives inside each cycle (`cycles/<cycle>/validate/`), because each round belongs to a demand.
- **The method is kept apart from the project.** `.uxtospec/` holds the method, managed by the installer and replaced on update. `uxtospec/` holds the project's own work and configuration, and an update never touches it. Nothing else in the repository belongs to UXtoSpec, apart from the Claude Code adapter (`.claude/`, `CLAUDE.md`). The product's source code is never touched.
- **Paths inside project files are relative to `uxtospec/`.** An origin such as `discover/sources/interviews/raw/…` means `uxtospec/discover/sources/interviews/raw/…`. Moving the `uxtospec/` folder never breaks traceability.
- **What accumulates lives at the top of `uxtospec/`; what belongs to the demand lives in the cycle.** Sources, findings, problems, principles, prototype, spec and decisions grow over the life of the project. Scope, prioritization, slices, test rounds and spec delta belong to a cycle (`cycles/<cycle>/`).
- **Raw stays local, processed is committed.** Every source material has `raw/` (outside Git) and `processed/` (anonymized markdown, versioned).
- **The structure grows with the work.** Folders for sources, cycles, slices and rounds are created only when there is material for them.
- **Established UX vocabulary**, with the canonical English name: Double Diamond, HEART, How Might We, think-aloud.

## Tree (brownfield)

Items marked `(local)` are in `.gitignore` and never leave the machine of the person working on the project.

```
<project>/
├── .uxtospec/                         # the method, managed by the installer
│   ├── constitution.md                # method principles (replaced on update)
│   ├── AGENTS.md                      # general instructions for agents (replaced on update)
│   ├── manifest.json                  # method version and hash of each installed file
│   ├── templates/                     # document templates (replaced on update)
│   ├── agents/<stage>/                # agent procedures per stage (replaced on update)
│   ├── scripts/                       # method scripts (replaced on update)
│   └── local/                         (local)
│       └── participants.csv           # key U-NN/S-NN → person, consent, discard
├── .claude/                           # Claude Code adapter (created by the installer)
│   ├── settings.json                  # raw/ protection (deny + hook)
│   └── skills/
│       ├── uxtospec/                  # router: /uxtospec, entry point (replaced on update)
│       └── uxtospec-*/                # stage skills (replaced on update)
├── CLAUDE.md                          # uxtospec block that loads the method (the rest belongs to the project)
│
└── uxtospec/                          # the project's work (never touched by an update)
    ├── config.yaml                    # the installer's answers: terrain, scope, type, target, language
    │
    │   # ── accumulates across cycles ────────────────────────────
    ├── discover/
    │   ├── briefing.md
    │   ├── business-goals.md          # objectives, value proposition, business metrics
    │   ├── system-inventory.md        # modules, screens, flows, profiles × modules
    │   ├── sources/
    │   │   ├── code/
    │   │   │   ├── INSTRUCTIONS.md
    │   │   │   ├── source.yaml        # URL, branch and analyzed SHA of each repository
    │   │   │   ├── raw/<repository>/  (local, read-only) one clone per repository, pinned to the SHA
    │   │   │   └── processed/         # F-COD-NNN: stack, database, rules, module map
    │   │   ├── documentation/         # same contract: INSTRUCTIONS.md, raw/, processed/
    │   │   ├── interviews/            # users (U-NN) and stakeholders (S-NN)
    │   │   │   ├── INSTRUCTIONS.md
    │   │   │   ├── raw/               (local) 2026-11-03_interview_U-04.md, links.md, _converted/
    │   │   │   └── processed/         # F-INT-NNN
    │   │   ├── support-tickets/
    │   │   ├── heuristic-evaluation/
    │   │   └── usage-data/
    │   ├── divergence-map.md          # D-NNN: aligned | gap | conflict | hidden-rule
    │   ├── artifacts/
    │   │   ├── affinity-map.md
    │   │   ├── current-journey.md
    │   │   └── personas/PER-NN.md     # or jobs to be done
    │   └── discovery-report.md        # report, with gaps (Q-NN) and hypotheses (H-NN)
    ├── define/
    │   ├── problem-statements.md      # global P-NN register
    │   ├── experience-principles.md   # XP-NN
    │   ├── user-flows/                # UF-NN, one file per flow
    │   └── process-map/               # FL-NN, one file per process
    ├── prototype/
    │   └── app/                       # a single app, evolves across cycles
    │       └── src/
    │           ├── design-system/
    │           └── slices/<slice>/    # one folder and one route per slice, with seed.ts
    ├── specify/
    │   ├── <capability>/
    │   │   ├── spec.md                # canonical spec, R-NNN with origin
    │   │   ├── behavior-record.md     # behavior record
    │   │   └── content-spec.md        # interface copy, one section per screen
    │   └── exports/<target>/          # output of uxtospec export, never edited by hand (dev-team: README.md,
    │                                  #   <capability>/, traceability.md, prototypes/)
    ├── decisions/
    │   └── NNNN-<slug>.md             # DEC-NNNN, MADR format
    │
    │   # ── belongs to each cycle ────────────────────────────────
    └── cycles/
        └── <cycle>/                   # e.g. 2026-11-03-full-redesign
            ├── cycle.yaml             # demand, tier, brownfield, stages, slices, status
            ├── waivers.md             # recommended artifacts this cycle skips, with risk
            ├── discovery.md           # focused discovery, when there is one
            ├── prioritization.md      # prioritization: defines the demand's scope
            ├── how-might-we.md        # HMW-NN
            ├── future-journey.md
            ├── metrics.md             # M-NN, HEART model
            ├── definition.md          # backbone document + agreed scope
            ├── slicing-plan.md        # slicing unit, decision, why this order; the table is generated
            ├── slices/<slice>.md      # status and fields, goal, definition of done, capabilities, inherited findings
            ├── validate/<slice>/round-NN/
            │   ├── round.yaml         # tested file, commit and tag, dates, participants
            │   ├── prototype.html     # the tested prototype, single file
            │   ├── research-questions.md
            │   ├── test-protocol.md   # tasks, think-aloud, questionnaire
            │   ├── sessions/
            │   │   ├── raw/           (local) recordings and notes
            │   │   └── processed/     # one anonymized summary per session
            │   ├── findings.md        # V-NNN with severity 0–4 and the decision
            │   └── changes.md         # what changes in the prototype and why (V → DEC)
            └── spec-delta/<capability>/   # requirements added, changed and removed
```

### Sources in greenfield

Sources keep the same internal contract (`INSTRUCTIONS.md`, `raw/`, `processed/`). Setup turns sources on according to the terrain.

| Brownfield | Greenfield | What it answers |
| --- | --- | --- |
| `interviews/` | `interviews/` | Behavior, pain, business goal |
| `documentation/` | `documentation/`: business documents, standards, regulation, current spreadsheets | Rules and constraints |
| `code/` | `constraints/`: stack already decided, mandatory integrations (optional) | What limits the solution |
| `support-tickets/` | `reviews/`: competitor reviews, forums, public complaints | Market pains |
| `heuristic-evaluation/` | `competitors/`: competitive evaluation of 2 to 4 competitors | How others solve the problem |
| `usage-data/` | `current-solution/`: observation of the current solution (spreadsheet, paper, manual process) | Real use before the product |

## What accumulates and what belongs to the cycle

| Accumulates across cycles (`uxtospec/`) | Belongs to the cycle (`uxtospec/cycles/<cycle>/`) |
| --- | --- |
| Sources and F findings (`discover/sources/`) | `cycle.yaml`: demand, tier, brownfield, stages, status; `waivers.md` |
| Business goals, inventory, divergences, artifacts, discovery report | `discovery.md`: focused discovery, when there is one |
| P problems, XP principles, UF user flows, FL process map | `prioritization.md`, `how-might-we.md`, `future-journey.md`, `metrics.md`, `definition.md` |
| Prototype app and design system | `slicing-plan.md` and `slices/<slice>.md` |
| Canonical spec (`specify/<capability>/`) | `validate/<slice>/round-NN/`: test rounds |
| Decisions (`decisions/`) | `spec-delta/<capability>/`: what the cycle changes in the spec |

**Cycles.** The installer does not create cycles. The `/uxtospec` router opens one inside Claude Code, in conversation, with `uxtospec cycle new`. Only one cycle is `active` at a time: a new cycle opens after the active one closes. TODO(decision): parallel cycles.

**Where the project stands** is read from the files, never kept in a separate state file. `uxtospec status` applies these rules and prints the card the `/uxtospec` router shows:

| Question | Answer, from the files |
| --- | --- |
| Active cycle | The `cycles/<cycle>/cycle.yaml` with `status: active` |
| Discover done | `discover/discovery-report.md` has a filled `Validated:` line (and the cycle's `discovery.md`, when there is one). With a tier, the stage's recommended artifacts are also present or waived. In a tier without a discovery report (Core), Discover closes with Define |
| Define done | The cycle's `definition.md` has a filled `Validated:` line. With a tier, the stage's recommended artifacts are also present or waived |
| Prototype, Validate, Specify | Each slice's `Status:` line in `slices/<slice>.md`: `planned`, `prototyping`, `validating`, `approved`, `specified`, or `deferred` to a later cycle. The slices are the ones listed in `slices:` of `cycle.yaml`, in that order. The cycle is in the stage of its least advanced slice; deferred slices do not count. A listed slice without a file, or without a valid status, counts as `planned` |
| Ready to close | Every slice is `specified` or `deferred` |

**Slices: one source, one generated view** (decision #46). Each `slices/<slice>.md` starts with field lines right after its title. Field names and values stay in English, whatever the project language:

```markdown
# Slice: orders

Status: validating
Problem: P-01
Flows: FL-01
Depends on: —
Deferred by: —
```

- `slices:` in `cycle.yaml` lists the slices in the order of attack.
- `uxtospec slice status <slice> <status>` is the only way a status changes. It refuses `approved` while the last round's `findings.md` has no filled `Validated:` line, `specified` for a slice that is not approved, and `deferred` without `--decision DEC-NNNN` (it writes `Deferred by:`). Going back is free.
- The table of `slicing-plan.md` sits between two markers and is generated by `uxtospec slice status`, `uxtospec slice sync` and `uxtospec cycle close`. People write only the text above it. No command reads the table: an outdated table never changes an answer.
- `uxtospec check` reports, for the active cycle: as errors, a missing or invalid status, a list that does not match the slice files, and a deferral without an existing decision; as warnings, a plan that is missing, out of date, in the old format, or with its markers out of place.

**Closing the cycle** (`uxtospec cycle close`): the `spec-delta/` is merged into the canonical spec in `specify/`, the `status` in `cycle.yaml` becomes `closed`, and the cycle folder is frozen as an audit trail. A closed cycle folder is never edited.

The command refuses while a slice is not `specified` or `deferred`, while a deferred slice has no `Deferred by: DEC-NNNN` in its `slices/<slice>.md`, or while `uxtospec check` finds errors. Before the folder freezes, it regenerates the table of `slicing-plan.md`, so the audit trail shows the final statuses. For a new capability, it copies the delta to `specify/<capability>/`, rewrites the relative links for the new depth and adds a History table to the spec. For an existing capability, it applies the delta's added, modified and removed requirements and its replaced sections ([05-specify.md](05-specify.md#delta-for-an-existing-capability)), rewrites the links the same way, and adds a row to the History table with what changed (for example "2 added, 1 modified, 1 removed; replaced: States and exceptions"). The delta stays in the cycle: `check` accepts an ID defined both there and in `specify/`.

A slice that is not specified leaves the cycle as `deferred`, with a decision that says why. Its requirements stay out of the delta. The next `uxtospec cycle new` lists it in the backlog, with the waivers ([decisions-2026-12-13.md](decisions-2026-12-13.md), #39).

## `.uxtospec/` and `uxtospec/`

| Path | Owner | On method update |
| --- | --- | --- |
| `uxtospec/` (everything in it, `config.yaml` included) | Project | Never touched |
| `.uxtospec/local/` | Person working on the project | Never touched (and never versioned) |
| `.uxtospec/constitution.md`, `AGENTS.md`, `templates/`, `agents/`, `scripts/` | Method | Replaced by the new version, except files edited locally (detected by `manifest.json`), which are kept with a warning |
| `.claude/skills/uxtospec/`, `.claude/skills/uxtospec-*/` | Method | Replaced, like the method files |
| `.uxtospec/manifest.json` | Installer | Rewritten on every install |

The method files call the CLI pinned to the version that installed them (`npx -y uxtospec@<version> <command>`), so the method and the CLI the agent runs always match, whatever else is installed on the machine. An update moves the pin.

`uxtospec/config.yaml`, written by the installer:

```yaml
version: 1                 # schema of this file
terrain: brownfield        # brownfield | greenfield
scope: whole               # whole | part
scope_focus: null          # free text when scope = part
project_type: application  # application | website | other (ecommerce, before this change, reads as website)
tier: complete             # core | extended | complete: the default for new cycles (absent in projects set up before tiers)
spec_target: dev-team      # dev-team | lovable | openspec | spec-kit | bmad
language: pt-BR            # BCP 47
```

The sources turned on follow from `terrain` (see the table above). The installed UXtoSpec version is in `manifest.json`.

`uxtospec/cycles/<cycle>/cycle.yaml`, written by `uxtospec cycle new`:

```yaml
id: 2026-11-03-full-redesign
opened: 2026-11-03
demand: full-redesign        # adjustment | new-feature | new-product | full-redesign
tier: complete               # core | extended | complete
brownfield: true             # adds the brownfield artifacts; it can be switched on at any point
stages: [discover, define, prototype, validate, specify]
slices: [orders, approval, billing]
status: active               # active | closed
```

## Naming conventions

| Element | Rule | Example |
| --- | --- | --- |
| Stage folders | Base-form verb, in English | `discover/`, `specify/` |
| Folders and files | Lowercase, kebab-case, in English | `interviews/`, `how-might-we.md` |
| Automation instructions | Uppercase, like README | `INSTRUCTIONS.md` |
| UX terms | Canonical English name | `heuristic-evaluation/`, `metrics.md` (HEART) |
| Cycles | Opening date + short English slug | `cycles/2026-11-03-full-redesign/` |
| Slices | Short slug of the module or process, in English | `slices/order-approval.md` |
| Capabilities | Short slug of the system capability, in English | `specify/orders/` |
| Decisions | 4-digit number + English slug | `decisions/0007-orders-slice-scope.md` |
| Raw files about people | `YYYY-MM-DD_<type>_<code>.<ext>`, with no person's name (documented exception to kebab-case: the underscore separates fields, and the code repeats the ID). The CLI renames on import | `raw/2026-11-03_interview_U-04.md` |
| Other raw files | Original name preserved. `uxtospec check` flags it if the name contains someone from the participant key | `raw/user-manual-v3.pdf` |
| Processed files | Raw file name in kebab-case and lowercase | `processed/2026-11-03-interview-u-04.md` |
| Prototype tags | `proto/<cycle>/<slice>/rNN` | `proto/2026-11-03-full-redesign/orders/r01` |

The same slice slug is used in `cycles/<cycle>/slices/`, in `prototype/app/src/slices/` and in `cycles/<cycle>/validate/`. It ties together the plan, the prototype and the tests for the same part of the system. File content is in the project's language.

## Raw vs processed

|  | `raw/` | `processed/` |
| --- | --- | --- |
| Format | Anything: .md, PDF, .docx, spreadsheets, links, recordings, repository clone | Markdown |
| People | Codes in the file name; real names in the content | Anonymized: people become roles and codes |
| Git | Ignored | Versioned |
| Who writes | Only the CLI (`uxtospec import`, `uxtospec source update`) | The agent, following the source's `INSTRUCTIONS.md`, with human review |

- **Links** go in `raw/links.md`, one per line, with the access date. Important pages get a `.md` copy in `raw/`, because the web changes.
- **Conversions** of PDF, .docx and spreadsheets go to `raw/_converted/<same-name>.md`. A conversion is still raw: it is neither analysis nor anonymization. The header points to the original and the tool used.

The installer adds a marked block to `.gitignore` (`# uxtospec:start` … `# uxtospec:end`), without touching the rest of the file:

```
# UXtoSpec — raw research material and the participant key never leave this machine
uxtospec/**/raw/
.uxtospec/local/
```

`raw/` is entirely out of Git, with no `.gitkeep`: a locked folder holding a tracked file would stop Git from switching branches. The CLI creates `raw/` on the first import. Since 0.3.0, `uxtospec install` removes the `raw/.gitkeep` files left by earlier versions; commit the removal.

### Protecting `raw/` from writes

The agent only reads `raw/`. Three layers enforce this:

1. **Agent permission.** In Claude Code, `deny` rules in `.claude/settings.json`: `Edit(uxtospec/**/raw/**)`, plus `Read` and `Edit` of `.uxtospec/local/**` (the participant key). Each tool's adapter translates this layer.
2. **Hook.** A `PreToolUse` hook (`.uxtospec/scripts/guard-raw.mjs`) that refuses writes to `raw/` and `.uxtospec/local/`, including through shell commands (`sed -i`, `mv`, `cp`, redirection), which the permission rule does not cover.
3. **Operating system.** The CLI removes write permission from `raw/` after importing (`chmod -R a-w`) and restores it only during `uxtospec import` and `uxtospec source update`. On Windows, the CLI does not lock yet: only layers 1 and 2 apply. TODO(decision): `attrib +R` on Windows.

Because `raw/` is locked, deleting a project folder with `rm -rf` fails. To discard raw material (for example, on the discard date recorded in the participant key), restore write access first: `chmod -R u+w uxtospec/discover/sources/*/raw`.

## Traceability

Every claim in a processed file points to its origin, and every decision in the spec points to the findings that justify it. The ID and origin rules are in [traceability.md](traceability.md).

Since raw material is not committed, someone who only has the Git repo sees the origin by its path, but not its content. That is intended: the proof exists, but stays protected.

## Language

| Element | Language |
| --- | --- |
| Folder and file names, slugs, parameters, IDs | English |
| Agent identifiers and commands | English |
| Content of templates and `INSTRUCTIONS.md` | English |
| Method documentation | English (`docs/`) |
| Project material | The project's language (`language` in `config.yaml`) |

Paths never depend on language, so no traceability reference breaks when content language changes.

## Migration notes

### UXtoSpec 0.7: a slice's status lives in its file

Decided by the author on 2026-12-22 (decision #46). Before, the status was written by hand in two places, the plan's table and the slice file, and `status` read one while `cycle close` read the other. Now the slice file is the source, and the plan's table is generated.

Run `uxtospec slice sync` once in the active cycle. It reads the hand-written table and compares it with the slice files:

- When they agree, it copies to each slice file the fields it lacks (Status, Problem, Flows, Depends on), fills `slices:` in `cycle.yaml` when it is empty, and replaces the table with the generated one. The text around the table stays.
- When anything disagrees (a status, a field, the order, a row that cannot be read, a column it does not know, a slice without a file), it changes nothing and lists every item. Fix each one by hand, then run it again. No side wins silently.

A deferred slice now needs a `Deferred by: DEC-NNNN` line: a DEC cited anywhere else in the file no longer counts. Closed cycles are frozen: they are not converted, and `check` does not report them.

Until the plan is converted, `status` already reads the slice files, so the stage shown can change after the update. The card and `check` say "old format: run uxtospec slice sync".

### UXtoSpec 0.5: the project's work moves into `uxtospec/`

Decided by the author on 2026-12-11. A change of paths, not of the method: the model (what accumulates, what belongs to the cycle) and every ID stay the same.

| Before (0.4) | After (0.5) |
| --- | --- |
| `.uxtospec/config.yaml` | `uxtospec/config.yaml`, new schema (below) |
| `discover/`, `define/`, `prototype/`, `specify/`, `decisions/`, `cycles/` at the project root | The same folders inside `uxtospec/` |
| `.gitignore`: `**/raw/` | `uxtospec/**/raw/` |
| The installer opens the first cycle | `/uxtospec` opens cycles in Claude Code (`uxtospec cycle new`) |

`config.yaml` values: `scope` `system` → `whole`, `feature` → `part`; `project_type` `system` → `application`, `site` → `website`, `e-commerce` → `website`; `target` → `spec_target`, `vibe-coding` → `lovable`. `created_with`, `agents` and `sources` are dropped.

`uxtospec` run in a 0.4 project offers to migrate: it moves the folders with Git, so history follows the files, and rewrites `config.yaml`. File contents do not change: their paths were already relative to the project's work, and now they are relative to `uxtospec/`. Prototype tags (`proto/<cycle>/<slice>/rNN`) and cycle ids keep their names.
