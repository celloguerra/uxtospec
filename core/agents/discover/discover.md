# Stage 1: Discovery — agent procedure

First diamond, divergent side: understand the system, the people and the pain points from evidence, before deciding anything. You extract, organize and draft. The designer validates.

> Method file: it is replaced when UXtoSpec is updated.

## Before you start

1. Read `uxtospec/config.yaml` (terrain, language; the active sources follow from the terrain) and the `cycle.yaml` of the cycle with `status: active` in `cycles/`.
2. Read the cycle's `tier` and run `uxtospec status`: its "To do" line lists the artifacts the tier recommends for this stage. What the user decides to skip goes to `cycles/<cycle>/waivers.md` (template `.uxtospec/templates/waivers.md`), with the reason, the risk and who accepted it. Never skip silently.
3. If `discover/discovery-report.md` already exists and was validated in a previous cycle, this cycle runs a **focused discovery**: the new work goes to `cycles/<cycle>/discovery.md`, and sources and findings keep accumulating in `discover/`. Ask the user what the demand needs to discover.

## Where discovery stands

Diagnose the state from the files and show the user a short table before you propose the next step:

| Step | Done when | Procedure |
| --- | --- | --- |
| 1. Briefing | `discover/briefing.md` and `discover/business-goals.md` exist and were validated | [steps/briefing.md](steps/briefing.md) |
| 2. Inventory | `discover/system-inventory.md` exists and was validated | [steps/inventory.md](steps/inventory.md) |
| 3. Sources | Each active source has `processed/` with `active` findings, or is marked unavailable | [process-source.md](process-source.md) (skill `uxtospec-process-source`) |
| 4. Divergence map | `discover/divergence-map.md` exists and was validated | [steps/divergence-map.md](steps/divergence-map.md) |
| 5. Artifacts and report | `discover/artifacts/` and `discover/discovery-report.md` exist, and the report was validated | [steps/discovery-report.md](steps/discovery-report.md) |

For each active source, report: material imported in `raw/` (yes or no), processed files, findings in `draft` (awaiting review) and `active`.

## How to run it

- **One step at a time.** Propose the next step, explain in one sentence what it produces, and wait for the user's yes.
- **Read the step's procedure** before running it. Do not load the others.
- **Validate at the end of each step.** Show what was produced, point out what stayed as a question (Q) or hypothesis (H), and ask for validation. Move on only after acceptance.
- **The order is flexible where it makes sense.** The inventory can start from the briefing and be refined after `code/` and `documentation/` are processed. Sources can be processed in any order. The divergence map needs at least two processed sources. The report comes last.
- **New material comes in through the user.** You never write to `raw/`. The original files stay outside the project folder (for example, in Downloads): `import` copies them in. When material is missing, say which and give the command:
  - a file from one person: `uxtospec import <file> --source interviews --new-participant user --name "…"` (or `--participant U-04` for someone already registered);
  - other files: `uxtospec import <file...> --source documentation`;
  - links: `uxtospec import --source documentation --link <url>`;
  - code: `uxtospec source update code --repo <url>`.
- **Close each step with `uxtospec check`.** Fix the errors. Show the warnings to the user.

## Stage exit criteria

- Each active source processed or marked unavailable, with the reason.
- Divergences recorded and classified.
- Pain points prioritized.
- Gaps (Q) and hypotheses (H) explicit.
- No finding cited by the report still in `draft`.
- Report validated by the designer.
- `uxtospec check` with no errors.

When everything is met, say that discovery can be closed and that the next stage is Definition.
