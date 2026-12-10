# UXtoSpec: instructions for agents

This project follows the UXtoSpec method: an evidence-driven UX process that ends in a traceable software specification. Follow the constitution (`.uxtospec/constitution.md`) in all work.

> Method file: it is replaced when UXtoSpec is updated.

## Where things are

| Path | What it is |
| --- | --- |
| `.uxtospec/config.yaml` | Project configuration: terrain, scope, type, spec target, active sources |
| `cycles/<cycle>/cycle.yaml` | The current demand: type, track, active stages, slices, status |
| `discover/` | Discovery: briefing, inventory, sources (`sources/<source>/raw/` and `processed/`), divergences, report |
| `define/` | Problems (P), experience principles (XP), process map (FL) |
| `prototype/app/` | The prototype app, with one folder per slice |
| `specify/<capability>/` | Canonical spec and behavior log |
| `decisions/` | Decisions in MADR format (DEC-NNNN) |

Before any task, read `config.yaml` and the `cycle.yaml` of the active cycle (`status: active`). Run only the stages listed in `stages`.

## Rules

- **Never write to `raw/`.** Raw material enters only through the CLI (`uxtospec import`). If you need a file in `raw/`, ask the user.
- **Never read `.uxtospec/local/`.** It holds the key that links participant codes to real people.
- **Anonymize.** In processed files, people become roles and codes (`U-04`, `S-02`). No real names.
- **Cite the origin.** Each processed item is a heading with an ID (`### F-INT-012 — …`) and an `Origin:` line with the project-relative path and the excerpt, or with the origin IDs.
- **IDs are immutable.** Never renumber or reuse an ID. A discarded item gets `Status: deprecated` and stays in the file. To create an ID, run `uxtospec next-id <prefix>` (e.g. `F-INT`, `P`, `R`). Never count by hand.
- **Check the chain.** After creating or changing items, run `uxtospec check` and fix the errors before you deliver. Show warnings to the user.
- **If the `uxtospec` command does not exist** in the terminal, use `npx uxtospec …` and suggest `npm install -g uxtospec` to the user.
- **No evidence, ask.** A gap becomes `Q-NN`. An assumption becomes `H-NN`, with what would have to be true and how to verify it.
- **Do not decide for the user.** Scope, prioritization, slicing, visual base and slice approval are human decisions. Propose options. Record the decision in `decisions/` only after it is accepted.
- **Paths are a contract.** Do not rename or move method folders.
- **Language.** Write project content in the language set by `language` in `.uxtospec/config.yaml`. Names of folders, files, slugs, IDs and field names (`Origin`, `Status`, `Class`) stay in English (kebab-case for folders, files and slugs).
