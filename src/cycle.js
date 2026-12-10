// Closing a cycle: the spec delta of each capability becomes the canonical spec in specify/.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { check } from './check.js'
import { readConfig } from './config.js'
import { activeCycle } from './prototype.js'
import { today } from './triage.js'

const DONE = ['specified']

/** Slices of the cycle (slices/*.md) and their Status line. */
function sliceStatuses(cycleDir) {
  const dir = join(cycleDir, 'slices')
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const status = readFileSync(join(dir, f), 'utf8').match(/^Status:\s*(\S+)/m)?.[1] ?? '(no status)'
      return { slice: f.replace(/\.md$/, ''), status }
    })
}

/**
 * Rewrites the relative links of a file moved from fromDir to toDir (paths relative to the
 * project root). A link into the same cycle's spec delta follows the move into specify/.
 */
export function relink(text, fromDir, toDir, deltaDir) {
  return text.replace(/(\]\()([^)\s]+)(\))/g, (match, open, target, close) => {
    if (/^([a-z]+:|#|\/)/i.test(target)) return match
    const [path, anchor = ''] = target.split(/(?=#)/)
    let resolved = posix.normalize(posix.join(fromDir, path))
    if (resolved.startsWith(`${deltaDir}/`)) resolved = `specify/${resolved.slice(deltaDir.length + 1)}`
    const next = posix.relative(toDir, resolved) || '.'
    return `${open}${next}${anchor}${close}`
  })
}

export function closeCycle(root, { date = today() } = {}) {
  readConfig(root)
  const cycle = activeCycle(root)
  const cycleDir = join(root, 'cycles', cycle)
  const deltaRel = `cycles/${cycle}/spec-delta`

  const pending = sliceStatuses(cycleDir).filter((s) => !DONE.includes(s.status))
  if (pending.length) {
    const list = pending.map((s) => `${s.slice} (${s.status})`).join(', ')
    // TODO(decision): how a slice that is not specified leaves the cycle (dropped, or carried to the next cycle).
    throw new Error(`Not every slice is specified: ${list}. Specify them before closing the cycle.`)
  }

  const result = check(root)
  if (result.errors.length) {
    throw new Error(`uxtospec check finds ${result.errors.length} error(s). Fix them before closing the cycle.`)
  }

  const deltaDir = join(root, deltaRel)
  const capabilities = existsSync(deltaDir)
    ? readdirSync(deltaDir).filter((c) => statSync(join(deltaDir, c)).isDirectory())
    : []
  const existing = capabilities.filter((c) => existsSync(join(root, 'specify', c)))
  if (existing.length) {
    // TODO(decision): delta format for an existing capability (ADDED / MODIFIED / REMOVED) and its merge.
    throw new Error(
      `specify/ already has ${existing.join(', ')}. Merging changes into an existing capability is not supported yet: the delta format is an open decision.`,
    )
  }

  const report = []
  for (const cap of capabilities) {
    const from = `${deltaRel}/${cap}`
    const to = `specify/${cap}`
    mkdirSync(join(root, to), { recursive: true })
    for (const file of readdirSync(join(root, from))) {
      if (!statSync(join(root, from, file)).isFile()) continue
      let text = readFileSync(join(root, from, file), 'utf8')
      if (file.endsWith('.md')) text = relink(text, from, to, deltaRel)
      if (file === 'spec.md') {
        text = `${text.trimEnd()}\n\n## History\n\n| Date | Cycle | Change |\n| --- | --- | --- |\n| ${date} | ${cycle} | Created from the cycle's spec delta |\n`
      }
      writeFileSync(join(root, to, file), text)
    }
    report.push(['merged', `${from}/ → ${to}/`])
  }

  const yamlPath = join(cycleDir, 'cycle.yaml')
  const yaml = readFileSync(yamlPath, 'utf8')
  const closed = yaml
    .replace(/^status:\s*active\b/m, 'status: closed')
    .replace(/^(opened:.*)$/m, `$1\nclosed: ${date}`)
  writeFileSync(yamlPath, closed)
  report.push(['closed', `cycles/${cycle}/cycle.yaml`])
  return { cycle, report }
}
