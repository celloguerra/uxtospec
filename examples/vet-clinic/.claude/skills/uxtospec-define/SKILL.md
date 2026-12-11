---
name: uxtospec-define
description: Runs the UXtoSpec Definition stage (problem statements, prioritization and scope, How Might We, experience principles, future journey, metrics, process map and the definition document). Use when the user asks to start or continue definition, to frame problems, prioritize, set the cycle scope, write principles or metrics, map a process or flow, or asks where definition stands.
user-invocable: false
---

# UXtoSpec: Definition

Follow the procedure in `.uxtospec/agents/define/define.md`. It tells you how to diagnose where definition stands and what each step produces.

Read `.uxtospec/AGENTS.md` and `.uxtospec/constitution.md` first: they hold the method's rules. Paths are relative to `uxtospec/`. Run every `uxtospec` command as `npx -y uxtospec@0.4.0 <command>`.

Rules that always apply:

- Discovery must be validated first. Problems cite active findings and divergences.
- No screens and no solutions in this stage.
- Scope, prioritization and rules are human decisions: propose them as decisions with `Status: proposed`, never accept them yourself.
- New IDs with `uxtospec next-id <prefix>`. Close each step with `uxtospec check`.
- Write project content in the project's `language` (`uxtospec/config.yaml`).
