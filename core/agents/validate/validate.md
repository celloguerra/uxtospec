# Stage 4: Validation — agent procedure

Second diamond, convergent side: put each slice's prototype in front of real users, find what works and what does not, and decide whether the slice is approved. You prepare, process and draft. The designer moderates, rates and decides.

> Method file: it is replaced when UXtoSpec is updated.

## Before you start

1. Read `config.yaml` and the active cycle's `cycle.yaml`. Check that `validate` is in `stages`.
2. Read the slice: `cycles/<cycle>/slices/<slice>.md` (goal, scenarios) and its flows in `define/user-flows/` and `define/process-map/`.
3. A round exists only after `uxtospec publish <slice>`: `cycles/<cycle>/validate/<slice>/round-NN/` with `prototype.html` and `round.yaml`. Never edit a published round's `prototype.html`.

## A round, step by step

All files go in `cycles/<cycle>/validate/<slice>/round-NN/`. Templates: `.uxtospec/templates/validate/`.

### 1. Research questions

`research-questions.md`: two to five questions, derived from the slice's problems (P), hypotheses (H) and, from round 02 on, the previous round's findings.

### 2. Test protocol

`test-protocol.md`: participants (profile, how many: about five per profile is the reference; three can be enough for a first round), tasks with the scenario each one starts in, the success criterion of each task, and the closing questions. Tasks describe a goal, never the steps or the words on the screen.

### 3. Sessions

- The designer moderates. Notes and recordings come in through the user: `uxtospec import <file> --round <slice>/<NN> --new-participant user --name "…"`. They land in `sessions/raw/`, locked and out of Git.
- Fill `sessions:` and `participants:` in `round.yaml`.

### 4. Processing

One file per session in `sessions/processed/`, named like the raw file in kebab-case: what the person did, said and felt, by task, with timestamps. Same rules as discovery: people become codes and roles, short quotes with names replaced by `[role]`, nothing that is not in the notes. Never write to `sessions/raw/`.

### 5. Findings

`findings.md`, one `V-NNN` per finding (`uxtospec next-id V`):

- What works counts as a finding too (severity 0). Requirements will cite it.
- `Severity:` on Nielsen's 0–4 scale. Ratings 3 and 4 need two evaluators: propose your rating marked "agent, AI", and ask the designer for theirs.
- `Origin:` the raw session paths with timestamps, plus the IDs the finding confirms or contradicts (P, XP, V of an earlier round).
- A **new problem** revealed by the test is recorded first as a P in `define/problem-statements.md`, citing the V. Then the V cites the P. If it is outside the cycle's scope, say so.

### 6. Decision

The designer decides, with this rule:

- **Any finding rated 3 or 4 remains:** the slice goes back to prototyping. Write `changes.md`: what changes for the next round, and why (V → DEC). A change that alters behavior is a decision in `decisions/`; a cosmetic one stays only in `changes.md`. Run `uxtospec slice status <slice> prototyping`. Then the next round: change the prototype, commit, `uxtospec publish <slice>` again.
- **No 3 or 4, and the slice solved its problem:** the slice is approved. Write the decision at the end of `findings.md` with `Validated: <date> by <role>`, and run `uxtospec slice status <slice> approved`. It refuses while the last round's `findings.md` has no filled `Validated:` line.

## How to run it

- One round at a time. A round is never overwritten: changes go to the next round.
- Close each step with `uxtospec check`.

## Stage exit criteria (per slice)

- Each round has research questions, protocol, processed sessions and findings with severity.
- The last round has no finding rated 3 or 4, and the designer approved the slice.
- Every change between rounds that alters behavior has a decision.

Next: Specification of the approved slice, with the `uxtospec-specify` skill.
