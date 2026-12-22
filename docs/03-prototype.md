# Stage 3: Prototyping (`prototype/` and `cycles/<cycle>/`)

Second diamond, divergent side: turn the Definition into fully functional prototypes that serve as a testable specification before development.

- **Input:** `cycles/<cycle>/definition.md`, the user flows and, when there is one, the process map.
- **Output:** the prototype of each slice, published at a link the user opens and uses.

## Prototype principles

- **Fully functional:** they keep state, handle exceptions and reach the micro-details of the interaction.
- **Selectable scope:** the whole system, modules, processes, screens or parts of a process.
- **Behavior fidelity, not stack fidelity.** The prototype respects the data, permissions, states and rules gathered from the code and the flows (user flows and process map), but it does not need to use the dev team's technology: the spec is the bridge. It must be light and run with a minimal environment (Node).
- **The prototype is the source of truth.** Figma is optional. If it exists, it comes in as evidence, but it does not come before the prototype and is not required.

## 1. Slicing plan

Prototyping everything at once is expensive and breaks focus. The stage opens with the plan.

- `cycles/<cycle>/slices/<slice>.md`, one per slice: its status, problem, flows and dependencies as field lines, then the goal (the problem the slice solves), definition of done, flows (FL) covered, spec capabilities it touches and the findings that justify it (inherited from the Definition, to keep traceability).
- `slices:` in `cycle.yaml`: the order of attack (most pain or most risk first).
- `cycles/<cycle>/slicing-plan.md`: the slicing unit (phase, module, process, screen or audience) and why this order, written by people, then a table of the slices generated from their files (`uxtospec slice sync`).
- A slice's status changes only through `uxtospec slice status <slice> <status>` ([folder-structure.md](folder-structure.md#what-accumulates-and-what-belongs-to-the-cycle), decision #46).
- Slicing is a decision recorded in `decisions/`.

The cycle of each slice: **prototype → user test → adjustment → handoff to the spec.**

## 2. Visual base

At the start of the stage, decide the visual base and record it as a decision:

- use the UXtoSpec default design system;
- use a design system or component library that already exists;
- emulate the current interface from evidence (screenshots, code, components and Figma, if any);
- redo the design.

### UXtoSpec default design system

- The method comes with its own design system, so you can start prototyping right away.
- **Low fidelity** is the prototype made with the default design system. The focus is behavior, not visuals.
- Neutral look, close to a wireframe, so it is not mistaken for the final design.
- Swappable tokens and libraries: moving to high fidelity means changing the skin, without redoing the logic.

TODO(decision): content of the default design system. First the technical structure, then the design system.

## 3. The prototype app

A single app, in `prototype/app/`, that evolves across cycles. `uxtospec prototype init` creates it from the method's template, once; from then on it belongs to the project.


- one folder per slice in `src/slices/<slice>/` and one route per slice (`/<slice>/…`);
- a shared design system in `src/design-system/`;
- isolation between slices comes from the file published for each validation round (stage 4), which stays frozen even as the app evolves.

### Data simulation

- **Service layer:** screens ask a service layer for data, never a file directly. In the prototype, this layer answers with simulated data, with the same signature a real service would have.
- **Typed data:** simulated data is written in TypeScript with explicit types. These types become the spec's reference data model.
- **Named scenarios:** `?scenario=default|empty|loading|error|no-permission`, plus those specific to each screen. In English, because they are a contract; the text the participant reads stays in the project's language.
- **Persistent state:** what the user does is saved in the browser. When navigating or reloading, the record created in the test is still there.
- **Test session:** the initial data lives in `src/slices/<slice>/seed.ts`. Storage has one namespace per session (`uxtospec:<slice>:<round>:<participant>`), opened with `?session=U-04`. Each participant starts from the seed.
- **Moderator panel:** hidden from the participant (opened with a keyboard shortcut), it switches the scenario without editing the URL in front of the person, and has "Reset data", which goes back to the seed. `?reset=1` does the same through the URL.
- **Simulated latency:** a short delay in responses makes the loading states show up.

### Publishing

The default is a **single file**: the build inlines scripts, styles, fonts and icons into one `prototype.html`. No hosting, no account. The designer sends the file by email or drive, and the participant opens it in any browser.

- `uxtospec publish` builds the slice and saves the file in the round folder: `cycles/<cycle>/validate/<slice>/round-NN/prototype.html`. It also tags the commit (`proto/<cycle>/<slice>/rNN`) and fills `round.yaml`.
- The file is committed. It is the frozen version that was tested, so it stays available even after the app evolves.
- Routes use the router's hash mode (`#/…`), which works when the file is opened from disk.
- Optional, when a link is needed (remote sessions, mobile): a static host with one link per deploy, such as Cloudflare Pages, Netlify or Vercel. Check each host's plan for commercial use. Hosts come in as adapters, one at a time.

### Base stack

Decided: Vue 3, TypeScript, Vite, Vue Router (hash mode) and Pinia, with a static single-file build.

| Topic | Choice |
| --- | --- |
| Core | Vue 3, TypeScript, Vite, Vue Router, Pinia |
| Styling | Tailwind CSS, with design tokens as CSS variables |
| Components | Copied into the project (shadcn-vue style, on top of a headless library), so the agent edits them and the skin is swappable |
| Icons | One icon library, inlined in the build |
| Forms | Schema-based validation (zod) |
| Simulated data | Service layer, typed data, persistence per session, simulated latency |
| Forced states | `?scenario=` with English values |
| Build | Single file (`prototype.html`) |
| Visual review | Optional screen capture at three widths |

## 4. Exit criteria (per slice)

- The slice's definition of done has been met.
- Each state and each exception in the slice's flows (user flow or process map) has a named scenario.
- The prototype is published (`prototype.html` in the round folder) and the commit is tagged for the validation round.
