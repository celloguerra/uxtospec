# Stage 3: Prototyping — agent procedure

Second diamond, divergent side: turn the definition into fully functional prototypes, one slice at a time. The prototype is a testable specification: data, states, rules and exceptions, in a light stack.

> Method file: it is replaced when UXtoSpec is updated.

## Before you start

1. Read `config.yaml` and the active cycle's `cycle.yaml`. Check that `prototype` is in `stages`.
2. Read `cycles/<cycle>/definition.md`. It must be validated, with the scope decision accepted.
3. **Flow before screen.** A slice starts only when its flow is mapped: a user flow (UF) in `define/user-flows/` or a process (FL) in `define/process-map/`. If not, go back to definition.

## Where prototyping stands

| Step | Produces | Done when |
| --- | --- | --- |
| 1. Slicing plan | `slices/<slice>.md`, `slices:` in `cycle.yaml`, `slicing-plan.md`, a slicing decision | Decision accepted; `uxtospec slice sync` done |
| 2. Visual base | A decision | Accepted |
| 3. App | `prototype/app/` | `uxtospec prototype init` done; `npm run dev` works |
| 4. Slice | `prototype/app/src/slices/<slice>/` | Definition of done met; every scenario reachable |
| 5. Publish | `cycles/<cycle>/validate/<slice>/round-NN/` | `uxtospec publish <slice>` done; round committed |

Templates: `.uxtospec/templates/prototype/`.

## Steps

### 1. Slicing plan

- Propose the slicing unit (phase, module, process, screen or audience), the order (most pain or most risk first) and the dependencies. Two or three options, with the trade-off. **Slicing is a human decision**: write it as a decision with `Status: proposed`.
- Once accepted, write one `slices/<slice>.md` per slice. Right after the title, the field lines `Status: planned`, `Problem:`, `Flows:` and `Depends on:` (template `slice.md`). Then the goal (the problem), definition of done, flows covered, **scenarios** (one per state and exception of the flow), spec capabilities, inherited evidence (IDs).
- Add the slugs to `slices:` in `cycle.yaml`, in the order of attack: `slices: [orders, billing]`.
- In `slicing-plan.md`, write only the text above the table: the slicing unit, the decision and why this order. Then run `uxtospec slice sync`: it generates the table from the slice files. Never write the table by hand.

### 2. Visual base

Propose: the UXtoSpec default design system (low fidelity, the default), an existing design system or component library, emulating the current interface, or a new design. Record the accepted option as a decision.

### 3. App

- Once per project: `uxtospec prototype init`, then `cd prototype/app && npm install`. Read `prototype/app/README.md`.
- The stack is fixed by the method: Vue 3, TypeScript, Vite, Vue Router (hash mode), Pinia, Tailwind, single-file build. Do not add a backend.

### 4. Slice

When you start a slice: `uxtospec slice status <slice> prototyping`.

In `prototype/app/src/slices/<slice>/`:

- `types.ts`: the data the slice shows and changes, typed. It becomes the spec's reference data model, so name fields clearly.
- `seed.ts`: the initial data **per scenario**. Use realistic, fictional data. Never copy real people or data from `raw/`.
- `service.ts`: every read and write goes through `simulate()`. Business rules live here, each one commented with the ID that justifies it (FL rule, DEC, XP).
- Views: one per screen. Text the participant reads is in the project's language.
- `index.ts`: routes (`/<slice>/…`) and the scenario list, matching `slices/<slice>.md`. Register it in `src/slices/index.ts`.
- Use the design system components (`@/design-system`). If one is missing, add it there, not inside the slice.
- Cover every scenario: loading, error, empty and each exception. The moderator must reach each one from the panel (Ctrl+Shift+M).
- Run `npm run typecheck` and `npm run build` before showing it.

### 5. Publish

1. Show the slice to the designer (`npm run dev`) and go through the definition of done and the scenarios.
2. Commit the prototype. Then `uxtospec publish <slice>`: it builds `prototype.html` in `cycles/<cycle>/validate/<slice>/round-NN/`, fills `round.yaml` and tags the commit `proto/<cycle>/<slice>/rNN`.
3. Commit the round folder. The designer sends `prototype.html` to the participants or opens it in the session: it runs from disk, with no hosting.
4. `uxtospec slice status <slice> validating`.

## How to run it

- One slice at a time. Never start the next slice's code before the current one is published.
- Never change a published round. Changes after a test go to the next round.
- Close each step with `uxtospec check`.

## Stage exit criteria (per slice)

- Definition of done met.
- Every state and exception of the slice's flow has a named scenario.
- Published: `prototype.html` and `round.yaml` in the round folder, tag created, round committed.

Next: Validation of the slice (round-NN), with the `uxtospec-validate` skill.
