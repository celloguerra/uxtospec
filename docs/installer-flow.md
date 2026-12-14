# UXtoSpec Installer — Flow (v2)

Script for `npx uxtospec`. It defines every screen, its copy, defaults and logic.

## Principles

1. **The installer only asks about the project.** Cycles are created inside Claude Code, in conversation, by `/uxtospec`.
2. **No jargon on screen.** Technical values (`pt-BR`, `brownfield`, slugs) live in config files. When a term matters, explain it next to the option.
3. **Smart defaults.** Every default depends on earlier answers or on the user's system.
4. **No surprises.** Before writing anything, show what will be created. Never touch the user's source code.
5. **One next step.** The installer ends with a single command: `/uxtospec`.

---

## Screen 0 — Banner (keep as is)

ANSI Shadow ASCII art with a gradient, then, in a rounded box:

```
UX-centric layer for Spec-Driven Development
Research, validated prototypes and dev-ready specs.

Free & open source · MIT · github.com/celloguerra/uxtospec
by Marcelo Guerra · v<version>
```

Then ` UXtoSpec Installer v<version> `. Under 71 columns, plain text only; with `NO_COLOR` or no terminal, no colors (`src/banner.js`).

## Screen 1 — Existing install check

Runs only if `uxtospec/config.yaml` already exists. Without a terminal (or with `--yes`), it updates without asking: an update never touches the project's work.

```
UXtoSpec is already set up in this folder.
❯ Update method files (keeps your work and settings)
  Cancel
```

"Update" refreshes the method: `.uxtospec/` and `.claude/skills/uxtospec*` (files edited locally are kept, with a warning). Then it jumps to the Done screen.

### Screen 1b — Older layout

Runs if the folder was set up by UXtoSpec 0.4 or earlier (`.uxtospec/config.yaml`, work at the root).

```
This folder uses an older UXtoSpec layout. Your work moves into uxtospec/:
  discover/, define/, cycles/, .uxtospec/config.yaml → uxtospec/
  Contents and IDs stay the same. Nothing is committed.
❯ Move and update (keeps your work and settings)
  Cancel
```

Folders move with `git mv` when tracked, so history follows the files. Without a terminal, it needs `--yes`. Details: `folder-structure.md`, migration notes.

## Screen 2 — Intro

```
Let's set up UXtoSpec for this project.
Up to 6 quick questions. Press Enter to accept the default.
```

## Q1 — Terrain

```
What are you working on?
❯ An existing system        — brownfield
  A new product from scratch — greenfield
```

- Default: **existing system**.
- If the folder has source code (e.g. `package.json`, `src/`, `.git` with history), add the hint `(code found in this folder)` next to the default.

## Q2 — Scope

Brownfield only. Greenfield skips this and sets `scope: whole`.

```
How much of the system is this project about?
❯ The whole system
  One part of it (a module or a flow)
```

If "one part": ask `Which part? (e.g. "checkout", "user registration")` as free text and save it as `scope_focus`.

## Q3 — Project type

```
What kind of product is it?
❯ Application  — ERP, SaaS, CRM, marketplaces, internal platforms
  Website      — corporate, landing pages, blogs, content, online stores
  Other        — plugins, extensions, automations, scripts, API services
```

- Default: **Application** for brownfield, **Website** for greenfield.
- The type is a context for the UX work, not a separate process: every type runs the same method. Today it only sets the recommended tier.
- E-commerce can be either: an online store is a Website, a marketplace (many sellers, accounts, operations) is an Application.
- Mobile is a delivery platform, not a product type: a mobile SaaS is an Application, a mobile store is a Website.

| Type | Description | Examples | For |
| --- | --- | --- | --- |
| Application | Complex software products with many features, workflows, users, permissions, and often integrations | ERP, SaaS platforms, CRM, marketplaces, enterprise management systems, internal business applications, multi-module platforms | Complete software products that manage processes, data, operations and business workflows |
| Website | Digital experiences that present information, communicate a brand, show content or enable specific online interactions | Corporate and institutional websites, portfolios, landing pages, blogs, content platforms, online stores, campaign websites | Experiences focused on communication, content, brand presence, navigation or online transactions |
| Other | Specialized digital solutions that do not fit Application or Website | Standalone automation tools, plugins, extensions, scripts, utilities, API-based services, experimental prototypes | Specific solutions that are neither a complete application nor a conventional website |

Configs and flags from before this change may say `ecommerce`: it is read as `website`. The file is not rewritten.

## Q4 — Tier

```
How thorough should the UX work be? (each cycle can change it)
  Core: 12 artifacts       (the minimum for a quality result: sites, small products)
  Extended: 27 artifacts   (new features, modules, online stores)
❯ Complete: 43 artifacts   (whole systems, redesigns)
```

- Default: the tier recommended for a new product of the chosen type (website → Core, other → Core, application → Complete). Draft table: [method.md](method.md#triage-project-and-cycle).
- Saved as `tier:` in `config.yaml`, the default for new cycles. Flag: `--tier`.
- An update of a project set up before tiers asks this question once in a terminal, or takes `--tier`. Without either, the project keeps no tier and gets no coverage score.

## Q5 — Spec target

```
Who will build from the specification?
❯ A dev team (no SDD method) — Markdown spec + published prototype
  Lovable    (coming soon)
  OpenSpec   (coming soon)
  Spec Kit   (coming soon)
  BMAD       (coming soon)
```

"Coming soon" options are shown dimmed and can't be selected (decided 2026-12-11: no adapter exists yet, Lovable included). The arrow keys skip them.

## Q6 — Language

```
Language for the project content (research, specs, prototypes)?
❯ Português (Brasil)
  English
  Español
  Other…
```

- Default: detected from the system locale (`LC_ALL` / `LANG`, falling back to `Intl.DateTimeFormat().resolvedOptions().locale`; Node takes its locale from the environment, so an explicit environment wins). Portuguese → Português (Brasil), Spanish → Español, anything else → English.
- "Other…" asks for the language name in free text ("Deutsch", "Italian", or a tag like `fr-CA`) and maps it to a BCP-47 tag behind the scenes, through `Intl.DisplayNames`.
- Claude will also talk to the user in this language.

## Screen 3 — Summary and confirmation

```
Here's your setup:

  Project   Existing system · whole system · application
  Tier      Complete (43 artifacts)
  Spec for  Dev team (Markdown + prototype)
  Language  Português (Brasil)

I'll create these files. Your source code is not touched.

  uxtospec/
  └── config.yaml      your answers
                       (research, decisions and cycles go here as you work, in Claude)
  .uxtospec/           the UXtoSpec method, updated by npx uxtospec
  .claude/             the UXtoSpec skills for Claude Code, and protection for raw material
  CLAUDE.md            two lines that point Claude to /uxtospec
  .gitignore           keeps raw research material and the participant key off Git

Create? (Y/n)
```

- "n" goes back to Q1 with the previous answers kept as defaults.
- Only `config.yaml` is created in `uxtospec/`: the structure grows with the work (decided 2026-12-11). Where the project stands is read from its files (`uxtospec status`), so there is no `state.yaml`; and what accumulates across cycles lives in the stage folders (`folder-structure.md`), so there is no `knowledge/`.

## Screen 4 — Done

```
✔ UXtoSpec is ready.

Next:
  1. Open Claude Code in this folder:   claude
  2. Type:                               /uxtospec

UXtoSpec will ask what you want to solve first and guide you from there.
```

- No commit step. Nothing else on this screen.

---

## Files written

### `uxtospec/config.yaml`

```yaml
version: 1
terrain: brownfield        # brownfield | greenfield
scope: whole               # whole | part
scope_focus: null          # free text when scope = part
project_type: application  # application | website | other
tier: complete             # core | extended | complete
spec_target: dev-team      # dev-team | lovable | openspec | spec-kit | bmad
language: pt-BR            # BCP-47
```

### `.gitignore` (marked block, created if missing)

```
# UXtoSpec — raw research material and the participant key never leave this machine
uxtospec/**/raw/
.uxtospec/local/
```

`.uxtospec/local/participants.csv` links participant codes to real people: it must never reach Git.

### `.uxtospec/`

The method, managed by the installer: constitution, agent instructions, procedures, templates, scripts, `manifest.json`, and `local/` (the participant key).

The skills and `AGENTS.md` call the CLI pinned to the installed version (`npx -y uxtospec@<version>`): the method files and the CLI always match, even when an older `uxtospec` is installed globally. Updating (`npx uxtospec@latest`) moves the pin.

### `CLAUDE.md` (marked block)

Two lines: start with `/uxtospec`, and never touch raw material or the participant key. The method's rules load with the skills, not in every session.

### `.claude/settings.json`

`deny` rules and a `PreToolUse` hook that protect `uxtospec/**/raw/` and `.uxtospec/local/`.

### `.claude/skills/`

```
uxtospec/SKILL.md                  router (entry point): the only one in the / menu
uxtospec-discover/SKILL.md         stage skills: user-invocable: false, so they stay out of
uxtospec-process-source/SKILL.md   the / menu; the router hands off to them by name
uxtospec-define/SKILL.md
uxtospec-prototype/SKILL.md
uxtospec-validate/SKILL.md
uxtospec-specify/SKILL.md
```

## Non-interactive mode

For CI and power users. Every question has a flag, and `--yes` accepts all defaults.

```
npx uxtospec --yes
npx uxtospec --terrain brownfield --scope whole --type application \
             --target dev-team --lang pt-BR --yes
npx uxtospec --scope part --focus "checkout" --yes
```

`--project-type` and `--language` (0.4) still work. Without a terminal and without `--yes`, a new setup stops and asks for the flags.

## Open questions

- Size calibration: the recommended tier per project type.
- Parallel cycles: today only one cycle is active at a time.
