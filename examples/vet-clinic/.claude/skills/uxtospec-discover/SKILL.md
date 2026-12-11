---
name: uxtospec-discover
description: Runs the UXtoSpec Discovery stage (briefing, system inventory, sources, divergence map and discovery report). Use when the user asks to start or continue discovery, asks where discovery stands, or asks for the briefing, the inventory, the divergence map, the artifacts (affinity map, current journey, personas) or the discovery report.
user-invocable: false
---

# UXtoSpec: Discovery

Follow the procedure in `.uxtospec/agents/discover/discover.md`. It tells you how to diagnose where discovery stands and which step file to read next. Read only the current step.

Read `.uxtospec/AGENTS.md` and `.uxtospec/constitution.md` first: they hold the method's rules. Paths are relative to `uxtospec/`. Run every `uxtospec` command as `npx -y uxtospec@0.4.0 <command>`.

Rules that always apply:

- One step at a time, with the user's validation at the end of each.
- Never write to `raw/` or read `.uxtospec/local/`. New material comes in through the user, with `uxtospec import`.
- Every claim cites its origin by ID or path. Without evidence, it becomes a question (Q) or hypothesis (H).
- New IDs with `uxtospec next-id <prefix>`. Close each step with `uxtospec check`.
- Write project content in the project's `language` (`uxtospec/config.yaml`).
- To process a source's raw material, use the `uxtospec-process-source` skill.
