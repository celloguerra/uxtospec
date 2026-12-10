# Step 4: Divergence map

Produces `discover/divergence-map.md`, from the template `.uxtospec/templates/discover/divergence-map.md`. This is triangulation: code shows what the system does, documentation what it should do, conversations what people live through, tickets and data what actually hurts.

## Prerequisites

- At least two processed sources.
- Reviewed findings: use `active` findings. If you need to cite a finding still in `draft`, warn the user: `check` will flag it.

## How to do it

1. Group the findings by theme: module, business rule, flow or pain point.
2. For each theme with findings from two or more sources, compare and record a divergence `D-NNN` (`uxtospec next-id D`):

```markdown
### D-004 — Re-approval when the cost center changes

Class: hidden-rule
Becomes: problem
Status: draft

The code requires a new approval when the cost center changes. No manual records this, and users experience it as rework.

Origin: F-COD-031, F-DOC-007, F-INT-012
```

3. **Class** (required):
   - `aligned`: the sources agree. Record these too: they show what more than one source confirmed.
   - `gap`: the rule exists in one source and is missing from another.
   - `conflict`: the sources say different things.
   - `hidden-rule`: the system does something no documentation or conversation records. It is the most valuable brownfield finding: highlight it.
4. **Becomes:** `problem` (becomes a P in Definition), `question` (create the `Q-NN` right away, in the "Questions" section at the end of `divergence-map.md`, addressed to business, development or users), `requirement` (behavior to preserve, straight to the spec) or `record` (documented only).
5. Start with the briefing themes and the hidden rules.

## Validation

Show a summary: how many divergences per class, the hidden rules and the questions created. Ask for review. The user promotes the approved divergences to `Status: active`.
