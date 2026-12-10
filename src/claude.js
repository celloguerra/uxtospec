// Adaptador do Claude Code: liga o método ao agente sem sobrescrever o que o projeto já tem.
//
// - CLAUDE.md: um bloco marcado que importa as regras de .uxtospec/.
// - .claude/settings.json: primeira camada (deny) e segunda camada (hook) da proteção do raw/.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { replaceBlock } from './fsutil.js'

const CLAUDE_BLOCK = `## UXtoSpec

Este projeto segue o método UXtoSpec. Leia e siga:

@.uxtospec/AGENTS.md
@.uxtospec/constitution.md`

export const DENY_RULES = ['Edit(**/raw/**)', 'Read(.uxtospec/local/**)', 'Edit(.uxtospec/local/**)']

export const HOOK_COMMAND = 'node "$CLAUDE_PROJECT_DIR/.uxtospec/scripts/guard-raw.mjs"'
const HOOK_MATCHER = 'Edit|Write|MultiEdit|NotebookEdit|Bash'

export function installClaudeMd(root) {
  const path = join(root, 'CLAUDE.md')
  const before = existsSync(path) ? readFileSync(path, 'utf8') : ''
  const after = replaceBlock(before, CLAUDE_BLOCK, { start: '<!-- uxtospec:start -->', end: '<!-- uxtospec:end -->' })
  if (after === before) return null
  writeFileSync(path, after)
  return before === '' ? 'criado' : 'atualizado'
}

export function installSettings(root) {
  const path = join(root, '.claude', 'settings.json')
  let settings = {}
  if (existsSync(path)) {
    try {
      settings = JSON.parse(readFileSync(path, 'utf8'))
    } catch {
      throw new Error(`${path} não é um JSON válido. Corrija o arquivo e rode a instalação de novo.`)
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
  return existed ? 'atualizado' : 'criado'
}
