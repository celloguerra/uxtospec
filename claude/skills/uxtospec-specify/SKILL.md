---
name: uxtospec-specify
description: Runs the UXtoSpec Specification stage for an approved slice (behavior record extracted from the prototype, requirements with given/when/then and origin, open questions, traceability matrix). Use when the user asks to write or update the spec, extract behavior from the prototype, write requirements or acceptance criteria, or prepare the handoff to development.
---

# UXtoSpec: Specification

Follow the procedure in `.uxtospec/agents/specify/specify.md`.

Rules that always apply (details in `.uxtospec/AGENTS.md` and `.uxtospec/constitution.md`):

- Only approved slices get specified.
- Every requirement cites a problem (P) and a validation finding (V), or carries `Unvalidated: <reason>`.
- Never invent behavior the prototype does not have: a gap becomes a question (Q).
- Close with `uxtospec check` and `uxtospec check --matrix`. Write in the project's `language`.
