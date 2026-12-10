#!/usr/bin/env node
// UXtoSpec PreToolUse hook (second layer of protection for raw/).
//
// Stops the agent from writing to `raw/` or touching `.uxtospec/local/`,
// through file tools or shell commands. The first layer is the `deny` rule
// in settings.json. The third is the operating system write permission,
// set by the CLI on import.
//
// Protocol: reads the event as JSON from standard input. Exits with code 2
// to block (the stderr message goes back to the agent) and 0 to allow.
//
// Method file: it is replaced when UXtoSpec is updated.

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const RAW = /(^|[\\/])raw([\\/]|$)/
const LOCAL = /\.uxtospec[\\/]local([\\/]|$)/

// Shell: the command mentions raw/ or .uxtospec/local and does something that writes.
const SHELL_REF = /(^|[\s'"=:\\/])raw([\\/\s'"]|$)|\.uxtospec[\\/]local/
const SHELL_WRITE =
  />|\btee\b|\bsed\s+(-[a-zA-Z]*i|--in-place)|\b(mv|cp|rm|rmdir|touch|mkdir|chmod|chown|ln|truncate|dd|rsync|install|unzip|tar|curl|wget|patch)\b|\bgit\s+(checkout|restore|reset|clean|pull|stash|apply|am|merge|rebase)\b/
// Harmless redirections do not count as writes.
const BENIGN_REDIRECTS = /\d?>&\d|\d?>\s*\/dev\/null/g

const WRITE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])

export function verdict(event) {
  const tool = event?.tool_name ?? ''
  const input = event?.tool_input ?? {}

  if (tool === 'Bash') {
    const cmd = String(input.command ?? '').replace(BENIGN_REDIRECTS, '')
    if (SHELL_REF.test(cmd) && SHELL_WRITE.test(cmd)) {
      return 'UXtoSpec: the agent does not write to raw/ or .uxtospec/local/, not even through the shell. Raw material enters through the CLI (uxtospec import). Ask the user.'
    }
    return null
  }

  if (!WRITE_TOOLS.has(tool)) return null

  const path = String(input.file_path ?? input.notebook_path ?? input.path ?? '')
  if (!path) return null
  if (LOCAL.test(path)) {
    return 'UXtoSpec: .uxtospec/local/ holds the participant key and is off-limits to the agent.'
  }
  if (RAW.test(path)) {
    return 'UXtoSpec: raw/ is read-only for the agent. Raw material enters through the CLI (uxtospec import). Write the result to processed/.'
  }
  return null
}

// Runs only when called as a hook, not when imported by the tests.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let event = {}
  try {
    event = JSON.parse(readFileSync(0, 'utf8') || '{}')
  } catch {
    process.exit(0) // unreadable event: do not block work because of a hook error
  }
  const reason = verdict(event)
  if (reason) {
    process.stderr.write(reason + '\n')
    process.exit(2)
  }
  process.exit(0)
}
