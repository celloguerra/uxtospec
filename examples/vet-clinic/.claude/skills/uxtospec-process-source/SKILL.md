---
name: uxtospec-process-source
description: Processes raw material from a UXtoSpec source (discover/sources/<source>/raw/ → processed/), anonymizing people and producing F findings with origin and Status draft. Use when the user asks to process, analyze or extract findings from interviews, meeting transcripts, documentation, code, support tickets, heuristic evaluation, usage data or the greenfield sources (constraints, public reviews, competitors, current solution).
user-invocable: false
---

# UXtoSpec: process a source

Follow the procedure in `.uxtospec/agents/discover/process-source.md` and, for the source at hand, `.uxtospec/agents/discover/sources/<source>.md` and `discover/sources/<source>/INSTRUCTIONS.md`.

Read `.uxtospec/AGENTS.md` and `.uxtospec/constitution.md` first: they hold the method's rules. Paths are relative to `uxtospec/`. Run every `uxtospec` command as `npx -y uxtospec@0.4.0 <command>`.

Rules that always apply:

- One raw file at a time. Show the result and wait for review before the next.
- Never write to `raw/` or read `.uxtospec/local/`.
- People become roles and codes. No real names in processed files.
- Every finding starts with `Status: draft`. Only the user promotes it to `active`.
- Write finding content in the project's `language` (`uxtospec/config.yaml`). Field names stay in English.
- IDs with `uxtospec next-id F-<CODE>`. Finish with `uxtospec check`.
