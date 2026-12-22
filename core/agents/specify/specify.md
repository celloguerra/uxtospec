# Stage 5: Specification — agent procedure

Turn each approved slice into a specification ready for development, in which every requirement points to the problem and the evidence that justify it. You extract and draft. People review and accept.

> Method file: it is replaced when UXtoSpec is updated.

## Before you start

1. Read `config.yaml` (`target`) and the active cycle's `cycle.yaml`. Check that `specify` is in `stages`.
2. The slice must be `Status: approved` in `slices/<slice>.md`, with a last round whose `findings.md` has the approval. A slice that did not go through validation does not get in.
3. Read `slices/<slice>.md`: the capabilities it touches. The spec is organized by **capability**, not by slice.

## Where the spec lives

- **During the cycle:** `cycles/<cycle>/spec-delta/<capability>/` with `spec.md`, `behavior-record.md` and `content-spec.md`.
  - New capability: the delta is the whole spec (`Delta type: new capability`, template `spec.md`).
  - Existing capability (already in `specify/<capability>/`): use the template `spec-delta.md`. Every R goes under `## Added requirements`, `## Modified requirements` or `## Removed requirements`. These three titles stay in English, even when the project language is another. Put nothing the spec needs above the first section: it does not reach the canonical spec.
    - Added: a full block with a new ID (`uxtospec next-id R`).
    - Modified: the whole new block, with the existing ID. It replaces the old block.
    - Removed: the existing ID and a `Reason:` line citing the V or DEC. It is never deleted: at close it becomes `Status: deprecated`.
  - Any other section (business rules, states, data model, copy…) goes in the delta only if the cycle changes it, written whole, with the exact title of the canonical section. It replaces that section. The same goes for the delta's `behavior-record.md`.
- **When the cycle closes:** `uxtospec cycle close` merges the delta into `specify/<capability>/`, once every slice is `specified` (or `deferred` to a later cycle: `uxtospec slice status <slice> deferred --decision DEC-NNNN`) and `check` has no errors. It is the designer's call: suggest it, never run it on your own.

Templates: `.uxtospec/templates/specify/`.

## Steps

### 1. Behavior record

Walk through the slice's prototype, at the version of the approved round (its tag): routes, scenarios, `service.ts` (rules), views (copy) and `types.ts` (data). Fill `behavior-record.md`: screens and routes, states (one per scenario), business rules (with where they are in the code and the ID that justifies them), exceptions and data. Write the interface copy in `content-spec.md`, one section per screen, exactly as the prototype shows it; the behavior record links to it. Show both to the designer for review.

### 2. Cross-check with validation

Read every round's `findings.md`. What the users confirmed (severity 0 findings) is the evidence for requirements. What changed after a test appears with its decision (V → DEC).

### 3. Requirements

- One `R-NNN` per observable behavior (`uxtospec next-id R`), with **given / when / then** acceptance criteria that a developer can test.
- `Priority: must | should | could`, from the cycle's prioritization and the validation. Ask the designer when it is not clear; never guess.
- `Origin:` the problem (P) **and** the validation finding (V), plus the decisions and flows. Without a V, add `Unvalidated: <reason>` (for example, an exception the test did not cover, a legal rule, a rule kept from the current code): `check` shows it so someone accepts it.
- Never invent behavior the prototype does not have. A gap becomes a question.

### 4. The rest of the spec

Context and problem, goal, flows (Mermaid), business rules, states and exceptions, reference data model, interface copy (a link to `content-spec.md`), experience requirements (WCAG 2.2 AA, XP), validation evidence (rounds table) and open questions (`Q-NN`, with the audience).

### 5. Review

Run `uxtospec check` and `uxtospec check --matrix`. Show the designer the requirements, the `Unvalidated:` exceptions and the open questions. Then run `uxtospec export` and hold the handoff session: the dev team reads `specify/exports/<target>/README.md` and the specs with the prototypes open; their doubts come back as questions, and the answers update the spec (then export again). Never edit the export by hand.

### 6. Close the slice

`uxtospec slice status <slice> specified`. It refuses a slice that is not approved.

## Output by target

The canonical spec is the same for every target. For `dev-team`, the deliverable is the spec itself plus the approved round's `prototype.html`. Other targets (OpenSpec, Spec Kit, BMAD) get adapters: TODO(decision).

## Stage exit criteria (per slice)

- Every requirement points to a problem and a validation finding, or carries a justified `Unvalidated:` exception.
- Every state and exception in the behavior record has an acceptance criterion.
- No blocking question remains open.
- The dev team has read the spec with the prototype and given acceptance.
