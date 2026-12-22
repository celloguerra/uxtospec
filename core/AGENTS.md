# UXtoSpec: instructions for agents

This project follows the UXtoSpec method: an evidence-driven UX process that ends in a traceable software specification. Follow the constitution (`.uxtospec/constitution.md`) in all work.

> Method file: it is replaced when UXtoSpec is updated.

## Where things are

The project's work lives in `uxtospec/`. **Every path in the method's procedures, and every path written inside project files (origins, links), is relative to `uxtospec/`**: `discover/` means `uxtospec/discover/`. `.uxtospec/` holds the method itself.

| Path (inside `uxtospec/`) | What it is |
| --- | --- |
| `config.yaml` | Project configuration: terrain, scope, type, spec target, language. The active sources follow from the terrain |
| `cycles/<cycle>/cycle.yaml` | The current demand: title, goal, type, tier, brownfield, stages, slices, status |
| `cycles/<cycle>/waivers.md` | Recommended artifacts this cycle skips, with the reason, the risk and who accepted it |
| `discover/` | Discovery: briefing, business goals, inventory, sources (`sources/<source>/raw/` and `processed/`), divergences, report |
| `define/` | Problems (P), experience principles (XP), user flows (UF), process map (FL) |
| `prototype/app/` | The prototype app, with one folder per slice |
| `specify/<capability>/` | Canonical spec, behavior record and content spec |
| `decisions/` | Decisions in MADR format, one file each: `decisions/NNNN-<slug>.md` is DEC-NNNN |

Before any task, read `uxtospec/config.yaml` and the `cycle.yaml` of the active cycle (`status: active`). Run only the stages listed in `stages`. `uxtospec status` tells where the project stands.

## Rules

- **Never write to `raw/`.** Raw material enters only through the CLI (`uxtospec import`). If you need a file in `raw/`, ask the user.
- **Never read `.uxtospec/local/`.** It holds the key that links participant codes to real people.
- **Anonymize.** In processed files, people become roles and codes (`U-04`, `S-02`). No real names.
- **Cite the origin.** Each processed item is a heading with an ID (`### F-INT-012 — …`) and an `Origin:` line with the project-relative path and the excerpt, or with the origin IDs.
- **IDs are immutable.** Never renumber or reuse an ID. A discarded item gets `Status: deprecated` and stays in the file. To create an ID, run `uxtospec next-id <prefix>` (e.g. `F-INT`, `P`, `R`). Never count by hand.
- **Check the chain.** After creating or changing items, run `uxtospec check` and fix the errors before you deliver. Show warnings to the user.
- **Run the CLI pinned to this method's version.** Every `uxtospec <command>` in the procedures means `{{cli}} <command>`. The method files and the CLI must be the same version: never use another `uxtospec` found on the machine. Updating the method (`npx uxtospec@latest`) updates this pin.
- **No evidence, ask.** A gap becomes `Q-NN`. An assumption becomes `H-NN`, with what would have to be true and how to verify it.
- **Do not decide for the user.** Scope, prioritization, slicing, visual base and slice approval are human decisions. Propose options. Record the decision in `decisions/` only after it is accepted.
- **A slice's status changes only through the CLI.** Run `uxtospec slice status <slice> <status>`. Never edit the `Status:` or `Deferred by:` line of a slice by hand, and never write the table of `slicing-plan.md`: it is generated from the slice files. After editing the other fields of a slice or `slices:` in `cycle.yaml`, run `uxtospec slice sync`.
- **Paths are a contract.** Do not rename or move method folders.
- **You commit for the user.** Nobody types git commands. After each step that writes project files, commit only paths inside `uxtospec/`, with a short message that says what changed. Never push, change branches or rewrite history unless the user asks. If the folder is not a Git repository, say so and offer to run `git init`.
- **Language.** Write project content in the language set by `language` in `uxtospec/config.yaml`. Names of folders, files, slugs, IDs and field names (`Origin`, `Status`, `Class`) stay in English (kebab-case for folders, files and slugs).
