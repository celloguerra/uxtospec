// Claude Code adapter: connects the method to the agent without overwriting what the project already has.
//
// - CLAUDE.md: a marked block that imports the rules from .uxtospec/.
// - .claude/settings.json: first layer (deny) and second layer (hook) of the raw/ protection.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { replaceBlock } from './fsutil.js'

// Kept short on purpose: it loads in every Claude Code session. The method's rules
// (.uxtospec/AGENTS.md, constitution.md) are read by the UXtoSpec skills, only when they run.
const CLAUDE_BLOCK = `## UXtoSpec

This project uses UXtoSpec: start with \`/uxtospec\`.
Never write to \`uxtospec/**/raw/\` (raw research material) and never open \`.uxtospec/local/\` (the participant key).`

export const DENY_RULES = ['Edit(uxtospec/**/raw/**)', 'Read(.uxtospec/local/**)', 'Edit(.uxtospec/local/**)']

export const HOOK_COMMAND = 'node "$CLAUDE_PROJECT_DIR/.uxtospec/scripts/guard-raw.mjs"'
const HOOK_MATCHER = 'Edit|Write|MultiEdit|NotebookEdit|Bash'

export function installClaudeMd(root) {
  const path = join(root, 'CLAUDE.md')
  const before = existsSync(path) ? readFileSync(path, 'utf8') : ''
  const after = replaceBlock(before, CLAUDE_BLOCK, { start: '<!-- uxtospec:start -->', end: '<!-- uxtospec:end -->' })
  if (after === before) return null
  writeFileSync(path, after)
  return before === '' ? 'created' : 'updated'
}

export function installSettings(root) {
  const path = join(root, '.claude', 'settings.json')
  let settings = {}
  if (existsSync(path)) {
    try {
      settings = JSON.parse(readFileSync(path, 'utf8'))
    } catch {
      throw new Error(`${path} is not valid JSON. Fix the file and run the install again.`)
    }
  }
  const before = JSON.stringify(settings)

  settings.permissions ??= {}
  settings.permissions.deny ??= []
  for (const rule of DENY_RULES) {
    if (!settings.permissions.deny.includes(rule)) settings.permissions.deny.push(rule)
  }

  settings.hooks ??= {}
  settings.hooks.PreToolUse ??= []
  const already = settings.hooks.PreToolUse.some((entry) =>
    entry.hooks?.some((h) => h.command === HOOK_COMMAND),
  )
  if (!already) {
    settings.hooks.PreToolUse.push({
      matcher: HOOK_MATCHER,
      hooks: [{ type: 'command', command: HOOK_COMMAND }],
    })
  }

  if (JSON.stringify(settings) === before) return null
  const existed = existsSync(path)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, JSON.stringify(settings, null, 2) + '\n')
  return existed ? 'updated' : 'created'
}
