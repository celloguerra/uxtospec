---
name: uxtospec-prototype
description: Runs the UXtoSpec Prototyping stage (slicing plan, visual base, prototype app in Vue, one slice at a time, and publishing a slice as a single prototype.html for a validation round). Use when the user asks to slice the work, start or continue a prototype, build a screen or scenario of a slice, or publish a slice for testing.
user-invocable: false
---

# UXtoSpec: Prototyping

Follow the procedure in `.uxtospec/agents/prototype/prototype.md`.

Read `.uxtospec/AGENTS.md` and `.uxtospec/constitution.md` first: they hold the method's rules. Paths are relative to `uxtospec/`. Run every `uxtospec` command as `npx -y uxtospec@0.5.0 <command>`.

Rules that always apply:

- Flow before screen: a slice starts only when its flow is in `define/process-map/`.
- Slicing and visual base are human decisions: propose them with `Status: proposed`.
- Behavior fidelity: data, states, rules and exceptions from the process map, each scenario reachable from the moderator panel.
- Fictional data only. Never copy people or data from `raw/`.
- `uxtospec publish <slice>` after committing; never change a published round.
- Close each step with `uxtospec check`. Write participant-facing text in the project's `language`.
