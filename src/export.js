// uxtospec export: the canonical spec, in the format of a target, in specify/exports/<target>/.
// Generated, never edited by hand. Adapters read the index from check; they never define the standard.
// Format of each target: docs/05-specify.md#output-by-target. Decisions: docs/decisions-2026-12-13.md (#33).

import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { check, itemIndex } from './check.js'
import { readConfig, work, WORK } from './config.js'
import { coverage } from './coverage.js'
import { mergeCapability, projectStatus } from './cycle.js'
import { idsIn, parseMarkdown } from './ids.js'
import { today } from './triage.js'

export const TARGETS = { 'dev-team': devTeam }

const isDir = (p) => existsSync(p) && statSync(p).isDirectory()
const files = (dir) => (isDir(dir) ? readdirSync(dir).filter((f) => statSync(join(dir, f)).isFile()) : [])

/**
 * Exports the spec for a target. Refuses while check finds errors: anonymization and valid
 * references are never waived, and a handoff must not carry a name or a broken ID.
 * @returns {{ target: string, dir: string, report: Array<[string, string]> }}
 */
export function exportSpec(root, { target, date = today() } = {}) {
  const config = readConfig(root)
  const name = target ?? config.spec_target
  if (!TARGETS[name]) throw new Error(`No adapter for "${name}" yet. Available: ${Object.keys(TARGETS).join(', ')}.`)

  const result = check(root)
  if (result.errors.length) {
    throw new Error(`uxtospec check finds ${result.errors.length} error(s). Fix them before exporting: anonymization and valid references are never waived.`)
  }
  const w = work(root)
  const status = projectStatus(root)
  const cycle = status.cycle?.id ?? null
  const covered = status.tier
    ? coverage({ root, items: result.items, cycle: { id: cycle, tier: status.tier, brownfield: status.brownfield }, stages: status.stages })
    : null

  const out = TARGETS[name]({ root, w, config, cycle, capabilities: capabilities(w, cycle), items: result.items, covered, date })

  // The whole folder is regenerated: what the adapter no longer writes disappears.
  const rel = `specify/exports/${name}`
  const dir = join(w, rel)
  rmSync(dir, { recursive: true, force: true })
  const report = []
  for (const [path, content] of out) {
    const dest = join(dir, path)
    mkdirSync(dirname(dest), { recursive: true })
    if (content.copyFrom) copyFileSync(content.copyFrom, dest)
    else writeFileSync(dest, content)
    report.push(['exported', `${WORK}/${rel}/${path}`])
  }
  return { target: name, dir: `${WORK}/${rel}/`, report, delta: capabilitiesInDelta(w, cycle).length > 0 }
}

function capabilitiesInDelta(w, cycle) {
  if (!cycle) return []
  const dir = join(w, 'cycles', cycle, 'spec-delta')
  return isDir(dir) ? readdirSync(dir).filter((c) => isDir(join(dir, c))) : []
}

/**
 * Every capability as the dev team should read it: the canonical files, with the active
 * cycle's delta applied in memory. Nothing is written to specify/.
 * @returns {Map<string, Map<string, string>>} capability → file name → text (as in specify/<cap>/)
 */
export function capabilities(w, cycle) {
  const out = new Map()
  const specify = join(w, 'specify')
  for (const cap of isDir(specify) ? readdirSync(specify).filter((c) => c !== 'exports' && isDir(join(specify, c))) : []) {
    out.set(cap, new Map(files(join(specify, cap)).map((f) => [f, readFileSync(join(specify, cap, f), 'utf8')])))
  }
  for (const cap of capabilitiesInDelta(w, cycle)) {
    const merged = mergeCapability(w, cycle, cap, { history: false })
    const current = out.get(cap) ?? new Map()
    for (const [file, text] of merged.files) current.set(file, text)
    out.set(cap, current)
  }
  return out
}

/**
 * Links that point outside the export become plain text with the project path,
 * so nothing is broken once the folder leaves the repository.
 */
export function localize(text, cap, exported) {
  return text.replace(/(!?)\[([^\]]*)\]\(([^)\s]+)\)/g, (match, bang, label, target) => {
    if (/^([a-z]+:|#|\/)/i.test(target)) return match
    const [path, anchor = ''] = target.split(/(?=#)/)
    const resolved = posix.normalize(posix.join(`specify/${cap}`, path))
    const inside = resolved.match(/^specify\/([^/]+)\/(.+)$/)
    if (inside && exported.has(inside[1])) return `${bang}[${label}](${posix.relative(cap, `${inside[1]}/${inside[2]}`)}${anchor})`
    return `${label} (\`${WORK}/${resolved}\`)`
  })
}

// ── Coverage block (decision #16: printed on every generated spec) ──

export function coverageBlock(c) {
  if (!c) return ['> **Coverage:** the cycle has no tier, so the coverage score is not computed.']
  const n = c.counts
  const parts = [`${n.present} of ${n.recommended} recommended artifacts present`, `${n.waived} waived`, `${n.missing} missing`]
  if (n.toDo) parts.push(`${n.toDo} to do in the current stage`)
  if (n.notYet) parts.push(`${n.notYet} not yet`)
  const t = c.traceability
  const lines = [
    `> **Coverage (${c.tier}${c.brownfield ? ', brownfield' : ''}):** ${parts.join(', ')}.`,
    `> **Traceability:** ${t.total ? `${t.reach} of ${t.total} requirements reach research evidence.` : 'no requirement yet.'}`,
  ]
  const gaps = c.rows.filter((r) => ['missing', 'waived'].includes(r.state))
  if (gaps.length) {
    lines.push('>')
    for (const r of gaps) {
      const why = r.state === 'waived' && r.waiver?.reason ? ` (${r.waiver.reason})` : ''
      lines.push(`> - ${r.state === 'waived' ? 'Waived' : 'Missing'}: ${r.type}${why}. ${r.risk}`)
    }
  }
  return lines
}

// ── Prototypes: the last round of each slice ──

function prototypes(w) {
  const latest = new Map() // slice → { cycle, round, path }
  const cyclesDir = join(w, 'cycles')
  for (const cycle of isDir(cyclesDir) ? readdirSync(cyclesDir).sort() : []) {
    const validate = join(cyclesDir, cycle, 'validate')
    for (const slice of isDir(validate) ? readdirSync(validate) : []) {
      for (const round of isDir(join(validate, slice)) ? readdirSync(join(validate, slice)).filter((r) => /^round-\d+$/.test(r)).sort() : []) {
        const path = join(validate, slice, round, 'prototype.html')
        if (existsSync(path)) latest.set(slice, { slice, cycle, round, path })
      }
    }
  }
  // Which capabilities each slice touches, from its "Spec capabilities" section.
  for (const p of latest.values()) {
    const file = join(cyclesDir, p.cycle, 'slices', `${p.slice}.md`)
    const text = existsSync(file) ? readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '') : ''
    const section = text.split(/^## /m).find((s) => /^Spec capabilities/i.test(s)) ?? ''
    p.capabilities = [...section.matchAll(/[a-z0-9]+(?:-[a-z0-9]+)*/g)].map((m) => m[0])
  }
  return [...latest.values()]
}

// ── Target: a dev team with no SDD method ──

const TYPE_ORDER = ['R', 'P', 'V', 'DEC', 'UF', 'FL', 'M', 'XP', 'HMW', 'PER', 'D', 'F', 'H', 'Q']

/**
 * The canonical spec in Markdown, readable outside the repository: one folder per capability,
 * a README as the entry point, the traceability of every cited ID, and the tested prototypes.
 */
function devTeam({ w, cycle, capabilities: caps, items, covered, date }) {
  const out = new Map()
  const exported = new Set(caps.keys())
  const protos = prototypes(w)
  const header = `<!-- Generated by uxtospec export on ${date}. Do not edit: change the spec in ${WORK}/ and export again. -->`
  const cited = new Set()
  const delta = capabilitiesInDelta(w, cycle)

  const summary = []
  for (const [cap, capFiles] of [...caps].sort(([a], [b]) => a.localeCompare(b))) {
    let requirements = 0
    for (const [file, raw] of capFiles) {
      if (!file.endsWith('.md')) {
        out.set(`${cap}/${file}`, { copyFrom: join(w, 'specify', cap, file) })
        continue
      }
      for (const id of idsIn(raw)) cited.add(id)
      let text = localize(raw, cap, exported)
      if (file === 'spec.md') {
        requirements = parseMarkdown(file, raw).items.filter((i) => i.type === 'R').length
        const mine = protos.filter((p) => p.capabilities.includes(cap))
        const lines = [header, '', ...coverageBlock(covered)]
        if (mine.length) lines.push('', `Prototype: ${mine.map((p) => `[${p.slice}](../prototypes/${p.slice}.html)`).join(', ')}.`)
        lines.push('', 'What each ID means: [traceability.md](../traceability.md).')
        // The block goes right after the title, when there is one.
        const [first, ...rest] = text.split('\n')
        text = /^# /.test(first) ? [first, '', ...lines, '', ...rest].join('\n') : [...lines, '', text].join('\n')
      } else {
        text = `${header}\n\n${text}`
      }
      out.set(`${cap}/${file}`, text)
    }
    summary.push({ cap, requirements, files: [...capFiles.keys()].filter((f) => f.endsWith('.md')).sort(), inDelta: delta.includes(cap) })
  }

  for (const p of protos) out.set(`prototypes/${p.slice}.html`, { copyFrom: p.path })
  out.set('traceability.md', traceabilityDoc(items, cited, header))
  out.set('README.md', readme({ summary, protos, covered, cycle, delta, items, header, date }))
  return out
}

/** Every ID the spec cites, and what they cite in turn, down to the research evidence. */
function traceabilityDoc(items, cited, header) {
  const index = new Map(itemIndex(items).items.map((i) => [i.id, i]))
  const seen = new Set()
  const queue = [...cited].filter((id) => index.has(id))
  while (queue.length) {
    const id = queue.shift()
    if (seen.has(id)) continue
    seen.add(id)
    for (const o of index.get(id).originIds) if (index.has(o) && !seen.has(o)) queue.push(o)
  }
  const order = (id) => {
    const i = TYPE_ORDER.indexOf(index.get(id).type)
    return i === -1 ? TYPE_ORDER.length : i
  }
  const rows = [...seen].sort((a, b) => order(a) - order(b) || a.localeCompare(b, 'en', { numeric: true }))
  const cell = (s) => (s ?? '—').replace(/\|/g, '\\|')
  const lines = [
    '# Traceability',
    '',
    header,
    '',
    'Every ID the spec cites, and what each one cites in turn, down to the research evidence. Paths are in the project folder.',
    '',
    '| ID | Type | Title | Status | Origin | Where |',
    '| --- | --- | --- | --- | --- | --- |',
    ...rows.map((id) => {
      const i = index.get(id)
      return `| ${id} | ${i.label} | ${cell(i.title)} | ${cell(i.status)} | ${cell(i.origin)} | \`${WORK}/${i.path}\` |`
    }),
  ]
  return `${lines.join('\n')}\n`
}

function readme({ summary, protos, covered, cycle, delta, items, header, date }) {
  const questions = [...items.values()].map((defs) => defs[0]).filter((i) => i.type === 'Q' && /^open\b/i.test(i.fields.status ?? ''))
  const lines = [
    '# Development handoff',
    '',
    header,
    '',
    `Generated on ${date}, from the canonical spec in \`${WORK}/specify/\`.`,
  ]
  if (delta.length) {
    lines.push(`It includes the spec delta of cycle \`${cycle}\` (${delta.join(', ')}), which is not closed yet: requirements may still change.`)
  }
  lines.push(
    '',
    '## How to read it',
    '',
    '- Each folder is a capability of the system. `spec.md` holds the requirements, each with given / when / then acceptance criteria. `behavior-record.md` describes what the prototype does. `content-spec.md` holds the interface copy.',
    '- `Origin:` lines cite IDs. [traceability.md](traceability.md) says what each one is, down to the research evidence.',
    '- `prototypes/` holds the prototypes tested with users. Open them in a browser.',
    '- Open questions still need an answer. Bring yours to the handoff session: they come back as new questions.',
    '',
    '## Capabilities',
    '',
    '| Capability | Requirements | Files |',
    '| --- | --- | --- |',
    ...summary.map((s) => `| ${s.cap}${s.inDelta ? ' (changed in this cycle)' : ''} | ${s.requirements} | ${s.files.map((f) => `[${f}](${s.cap}/${f})`).join(', ')} |`),
    '',
    '## Coverage',
    '',
    ...coverageBlock(covered),
    '',
    '## Open questions',
    '',
  )
  if (questions.length) {
    lines.push('| ID | Question | Where |', '| --- | --- | --- |', ...questions.map((q) => `| ${q.id} | ${q.title.replace(/\|/g, '\\|')} | \`${WORK}/${q.path}\` |`))
  } else lines.push('None.')
  lines.push('', '## Prototypes', '')
  if (protos.length) {
    lines.push('| Slice | Cycle | Round | File |', '| --- | --- | --- | --- |', ...protos.map((p) => `| ${p.slice} | ${p.cycle} | ${p.round.replace('round-', '')} | [${p.slice}.html](prototypes/${p.slice}.html) |`))
  } else lines.push('None published yet.')
  return `${lines.join('\n')}\n`
}
