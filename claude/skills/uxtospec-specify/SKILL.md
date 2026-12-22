---
name: uxtospec-specify
description: Runs the UXtoSpec Specification stage for an approved slice (behavior record extracted from the prototype, requirements with given/when/then and origin, open questions, traceability matrix). Use when the user asks to write or update the spec, extract behavior from the prototype, write requirements or acceptance criteria, or prepare the handoff to development.
user-invocable: false
---

# UXtoSpec: Specification

Follow the procedure in `.uxtospec/agents/specify/specify.md`.

Read `.uxtospec/AGENTS.md` and `.uxtospec/constitution.md` first: they hold the method's rules. Paths are relative to `uxtospec/`. Run every `uxtospec` command as `{{cli}} <command>`.

Rules that always apply:

- Only approved slices get specified. Close each one with `uxtospec slice status <slice> specified`.
- Every requirement cites a problem (P) and a validation finding (V), or carries `Unvalidated: <reason>`.
- Never invent behavior the prototype does not have: a gap becomes a question (Q).
- Close with `uxtospec check` and `uxtospec check --matrix`. Write in the project's `language`.
