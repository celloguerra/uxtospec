---
name: uxtospec-validate
description: Runs the UXtoSpec Validation stage for a published slice (research questions, test protocol, processing session notes, V findings with severity, and the round decision: back to the prototype or approved). Use when the user asks to plan or run a usability test, process test sessions, rate findings, or decide whether a slice is approved.
user-invocable: false
---

# UXtoSpec: Validation

Follow the procedure in `.uxtospec/agents/validate/validate.md`.

Read `.uxtospec/AGENTS.md` and `.uxtospec/constitution.md` first: they hold the method's rules. Paths are relative to `uxtospec/`. Run every `uxtospec` command as `{{cli}} <command>`.

Rules that always apply:

- A round starts with `uxtospec publish <slice>`. Never edit a published `prototype.html`; changes go to the next round.
- Session material comes in through the user: `uxtospec import <file> --round <slice>/<NN>`. Never write to `sessions/raw/` or read `.uxtospec/local/`.
- Anonymize processed sessions. Findings cite the raw session and the timestamp.
- Severity 3 and 4 need two evaluators; approval is the designer's decision. Record it with `uxtospec slice status <slice> approved` (or `prototyping` for another round).
- A new problem found in testing is recorded first as a P, citing the V.
- Close each step with `uxtospec check`. Write in the project's `language`.
