# Stage 3: Prototyping (`prototype/` and `cycles/<cycle>/`)

Second diamond, divergent side: turn the Definition into fully functional prototypes that serve as a testable specification before development.

- **Input:** `cycles/<cycle>/definition.md` and the process map.
- **Output:** the prototype of each slice, published at a link the user opens and uses.

## Prototype principles

- **Fully functional:** they keep state, handle exceptions and reach the micro-details of the interaction.
- **Selectable scope:** the whole system, modules, processes, screens or parts of a process.
- **Behavior fidelity, not stack fidelity.** The prototype respects the data, permissions, states and rules gathered from the code and the process map, but it does not need to use the dev team's technology: the spec is the bridge. It must be light and run with a minimal environment (Node).
- **The prototype is the source of truth.** Figma is optional. If it exists, it comes in as evidence, but it does not come before the prototype and is not required.

## 1. Slicing plan

Prototyping everything at once is expensive and breaks focus. The stage opens with the plan.

- `cycles/<cycle>/slicing-plan.md`: the slicing unit (phase, module, process or screen), the order of attack (most pain or most risk first), the dependencies between slices and the status of each one.
- `cycles/<cycle>/slices/<slice>.md`, one per slice: goal (the problem the slice solves), definition of done, flows (FL) covered, spec capabilities it touches and the findings that justify it (inherited from the Definition, to keep traceability).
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

A single app, in `prototype/app/`, that evolves across cycles:

- one folder per slice in `src/slices/<slice>/` and one route per slice (`/<slice>/…`);
- a shared design system in `src/design-system/`;
- isolation between slices comes from the preview URL of the tested commit (stage 4), which stays frozen even as the app evolves.

### Data simulation

- **Service layer:** screens ask a service layer for data, never a file directly. In the prototype, this layer answers with simulated data, with the same signature a real service would have.
- **Typed data:** simulated data is written in TypeScript with explicit types. These types become the spec's reference data model.
- **Named scenarios:** `?scenario=default|empty|loading|error|no-permission`, plus those specific to each screen. In English, because they are a contract; the text the participant reads stays in the project's language.
- **Persistent state:** what the user does is saved in the browser. When navigating or reloading, the record created in the test is still there.
- **Test session:** the initial data lives in `src/slices/<slice>/seed.ts`. Storage has one namespace per session (`uxtospec:<slice>:<round>:<participant>`), opened with `?session=U-04`. Each participant starts from the seed.
- **Moderator panel:** hidden from the participant (opened with a keyboard shortcut), it switches the scenario without editing the URL in front of the person, and has "Reset data", which goes back to the seed. `?reset=1` does the same through the URL.
- **Simulated latency:** a short delay in responses makes the loading states show up.

### Publishing

- Static build. Node is only used to generate the build.
- Published on Vercel or Netlify, with a preview per commit.
- The template ships with the SPA fallback: `vercel.json` (rewrite from `/(.*)` to `/index.html`) and `public/_redirects` (`/* /index.html 200`). For hosts without rewrite rules, plan B is the router's hash mode.

### Base stack

TODO(decision): settle the base stack.

**Proposal:** Vue 3, TypeScript, Vite, Vue Router and Pinia, with a static build.

**Comparison with the reference project's prototype** (a real application of the method, brownfield):

| Topic | Proposal | Reference project |
| --- | --- | --- |
| Core | Vue 3, TypeScript, Vite, Vue Router, Pinia | The same core, in current versions |
| Styling and components | To be defined with the default design system | Utility CSS framework, headless component library and icon library |
| Forms | To be defined | Schema-based form validation |
| Simulated data | Service layer, persistence per session | Service layer with in-memory data (lost on reload), simulated latency and errors |
| Forced states | `?scenario=` in English | URL parameter, with values in the project's language |
| Visual review | To be defined | Automatic screen capture at three widths |
| Routing | To be defined (history or hash) | History mode, with no SPA fallback configured |

Candidates for "swappable" rather than base: the styling and component library, the forms library and screen capture.

## 4. Exit criteria (per slice)

- The slice's definition of done has been met.
- Each state and each exception in the slice's process map has a named scenario.
- The prototype is published and the commit is tagged for the validation round.
