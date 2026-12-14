// Cycles: opening one (cycle new), where the project stands (status) and closing one
// (cycle close: the spec delta of each capability becomes the canonical spec in specify/).

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { join, posix } from 'node:path'
import { check } from './check.js'
import { coverage, readWaivers, stageComplete } from './coverage.js'
import { addHistory, applyDelta, describeChange } from './delta.js'
import { recommended } from './standard.js'
import { isTier, recommendTier, yes } from './tiers.js'
import { parseFlatYaml, readConfig, work, WORK } from './config.js'
import { activeCycle } from './prototype.js'
import { isSlug, today } from './triage.js'

// A slice is done for the cycle when specified, or deferred to a later cycle with a decision.
const DONE = ['specified', 'deferred']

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

/**
 * A capability as it is once the cycle's delta is merged, without writing anything.
 * A capability already in specify/ gets the delta applied; a new one gets the delta copied whole.
 * Files of specify/ the delta does not touch are left out: only what the delta changes is returned.
 * @param {string} w the project's work folder (uxtospec/)
 * @param {{ date?: string, history?: boolean }} [opts] history: add the History row (default true)
 * @returns {{ files: Array<[string, string]>, change: string | null }} file name → text, as in specify/<cap>/
 */
export function mergeCapability(w, cycle, cap, { date = today(), history = true } = {}) {
  const deltaRel = `cycles/${cycle}/spec-delta`
  const from = `${deltaRel}/${cap}`
  const to = `specify/${cap}`
  const existing = existsSync(join(w, to, 'spec.md'))
  const files = []
  let change = null
  for (const file of readdirSync(join(w, from))) {
    if (!statSync(join(w, from, file)).isFile()) continue
    let text = readFileSync(join(w, from, file), 'utf8')
    if (file.endsWith('.md')) text = relink(text, from, to, deltaRel)
    const target = join(w, to, file)
    if (existing && file.endsWith('.md') && existsSync(target)) {
      let merged
      try {
        merged = applyDelta(readFileSync(target, 'utf8'), text)
      } catch (e) {
        throw new Error(`${WORK}/${from}/${file}: ${e.message}`)
      }
      text = merged.text
      if (file === 'spec.md') {
        change = describeChange(merged)
        if (history) text = addHistory(text, `| ${date} | ${cycle} | ${change} |`)
      }
    } else if (file === 'spec.md' && history) {
      text = addHistory(text, `| ${date} | ${cycle} | Created from the cycle's spec delta |`)
    }
    files.push([file, text])
  }
  return { files, change }
}

export function closeCycle(root, { date = today() } = {}) {
  readConfig(root)
  const cycle = activeCycle(root)
  const w = work(root)
  const cycleDir = join(w, 'cycles', cycle)
  const deltaRel = `cycles/${cycle}/spec-delta`

  const statuses = sliceStatuses(cycleDir)
  const pending = statuses.filter((s) => !DONE.includes(s.status))
  if (pending.length) {
    const list = pending.map((s) => `${s.slice} (${s.status})`).join(', ')
    throw new Error(`Not every slice is specified: ${list}. Specify them, or defer them to a later cycle ("Status: deferred" and a decision), before closing the cycle.`)
  }
  // A deferred slice leaves the cycle through a recorded decision (decision #39).
  const undecided = statuses.filter((s) => s.status === 'deferred' && !/(?<![\w-])DEC-\d{4,}(?![\w-])/.test(readFileSync(join(cycleDir, 'slices', `${s.slice}.md`), 'utf8')))
  if (undecided.length) {
    throw new Error(`Deferred slice without a decision: ${undecided.map((s) => s.slice).join(', ')}. Cite the DEC that defers it in its slices/<slice>.md.`)
  }

  const result = check(root)
  if (result.errors.length) {
    throw new Error(`uxtospec check finds ${result.errors.length} error(s). Fix them before closing the cycle.`)
  }

  const deltaDir = join(w, deltaRel)
  const capabilities = existsSync(deltaDir)
    ? readdirSync(deltaDir).filter((c) => statSync(join(deltaDir, c)).isDirectory())
    : []
  // Everything is computed first and written after, so a failed merge leaves specify/ untouched.
  const writes = []
  const report = []
  for (const cap of capabilities) {
    const { files, change } = mergeCapability(w, cycle, cap, { date })
    for (const [file, text] of files) writes.push([join(w, 'specify', cap, file), text])
    report.push(['merged', `${WORK}/${deltaRel}/${cap}/ → ${WORK}/specify/${cap}/${change ? ` (${change})` : ''}`])
  }
  for (const [target, text] of writes) {
    mkdirSync(join(target, '..'), { recursive: true })
    writeFileSync(target, text)
  }

  const yamlPath = join(cycleDir, 'cycle.yaml')
  const yaml = readFileSync(yamlPath, 'utf8')
  const closed = yaml
    .replace(/^status:\s*active\b/m, 'status: closed')
    .replace(/^(opened:.*)$/m, `$1\nclosed: ${date}`)
  writeFileSync(yamlPath, closed)
  report.push(['closed', `${WORK}/cycles/${cycle}/cycle.yaml`])
  return { cycle, report }
}

export const DEMANDS = ['adjustment', 'new-feature', 'new-product', 'full-redesign']
export const STAGES = ['discover', 'define', 'prototype', 'validate', 'specify']

const oneLine = (v) => JSON.stringify(String(v ?? '').replace(/\s+/g, ' ').trim())

/** All cycles, from their cycle.yaml. */
export function cycles(root) {
  const dir = join(work(root), 'cycles')
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter((c) => existsSync(join(dir, c, 'cycle.yaml')))
    .map((c) => ({ id: c, ...parseFlatYaml(readFileSync(join(dir, c, 'cycle.yaml'), 'utf8')) }))
}

/**
 * Opens a cycle: uxtospec/cycles/<date>-<slug>/cycle.yaml, and nothing else.
 * Only one cycle is active at a time. TODO(decision): parallel cycles.
 */
export function newCycle(root, { slug, demand, title, goal, tier, brownfield, date = today() }) {
  const config = readConfig(root)
  if (!slug || !isSlug(slug)) throw new Error('Give the cycle slug: lowercase English, hyphens (e.g. user-registration).')
  if (!DEMANDS.includes(demand)) throw new Error(`Give the demand (--demand): ${DEMANDS.join(' | ')}.`)
  const all = cycles(root)
  // In greenfield, the first cycle is always a new product: there is nothing to adjust or redesign yet.
  if (config.terrain === 'greenfield' && !all.length && demand !== 'new-product') {
    throw new Error('In greenfield, the first cycle is always a new product (--demand new-product).')
  }
  const active = all.filter((c) => c.status === 'active')
  if (active.length) throw new Error(`Cycle ${active[0].id} is still active. Close it first (uxtospec cycle close).`)
  if (tier !== undefined && !isTier(tier)) throw new Error(`Invalid tier: ${tier}. Use: core | extended | complete.`)

  // The cycle's tier starts from the project's default; the table recommends one per demand.
  const chosen = tier ?? (isTier(config.tier) ? config.tier : null)
  const suggested = recommendTier(config.project_type, demand)
  const isBrownfield = brownfield ?? config.terrain === 'brownfield'
  const notes = []
  if (chosen && suggested && suggested !== chosen) {
    notes.push(`The ${suggested} tier is recommended for ${demand} on this kind of project. To use it: --tier ${suggested}.`)
  }
  if (!chosen) notes.push('No tier: coverage is not computed. Set "tier:" in uxtospec/config.yaml, or pass --tier.')

  // Waivers of the last closed cycle become this cycle's backlog.
  const last = all.filter((c) => c.status === 'closed').sort((a, b) => a.id.localeCompare(b.id)).at(-1)
  const lastWaivers = last && existsSync(join(work(root), 'cycles', last.id, 'waivers.md'))
    ? readWaivers(readFileSync(join(work(root), 'cycles', last.id, 'waivers.md'), 'utf8'))
    : []
  const backlog = lastWaivers.map((wv) => ({ type: wv.type, reason: wv.reason, from: last.id }))
  // Deferred slices of the last cycle join the backlog too.
  for (const s of last ? sliceStatuses(join(work(root), 'cycles', last.id)).filter((x) => x.status === 'deferred') : []) {
    backlog.push({ type: `slice ${s.slice}`, reason: 'deferred', from: last.id })
  }
  const id = /^\d{4}-\d{2}-\d{2}-/.test(slug) ? slug : `${date}-${slug}`
  const dir = join(work(root), 'cycles', id)
  if (existsSync(dir)) throw new Error(`${WORK}/cycles/${id}/ already exists.`)
  mkdirSync(dir, { recursive: true })
  writeFileSync(
    join(dir, 'cycle.yaml'),
    `# UXtoSpec cycle: one demand. Once closed (status: closed), the folder is no longer edited.
id: ${id}
title: ${oneLine(title || slug)}
goal: ${oneLine(goal)}
opened: ${date}
demand: ${demand.padEnd(22)}# adjustment | new-feature | new-product | full-redesign
${chosen ? `tier: ${chosen.padEnd(24)}# core | extended | complete` : '# tier: core                  # core | extended | complete: no tier, no coverage score'}
brownfield: ${String(isBrownfield).padEnd(18)}# true adds the brownfield artifacts; switch it on at any point
stages: [${STAGES.join(', ')}]
slices: []
status: active                # active | closed
`,
  )
  return { id, tier: chosen, brownfield: isBrownfield, notes, backlog, report: [['created', `${WORK}/cycles/${id}/cycle.yaml`]] }
}

const SLICE_ORDER = ['planned', 'prototyping', 'validating', 'approved', 'specified']
const STAGE_OF_SLICE = { planned: 'prototype', prototyping: 'prototype', validating: 'validate', approved: 'specify' }

/** A document's "Validated:" line is filled (not the template's placeholder). */
function validated(path) {
  if (!existsSync(path)) return false
  return /^Validated:[ \t]*(?!<!--)\S/m.test(readFileSync(path, 'utf8'))
}

/** Slugs and statuses from the slicing plan's table (last column). */
export function planStatuses(path) {
  if (!existsSync(path)) return []
  return readFileSync(path, 'utf8')
    .split('\n')
    .filter((l) => /^\|\s*\d+\s*\|/.test(l))
    .map((l) => {
      const cells = l.split('|').slice(1, -1).map((c) => c.trim())
      const slug = cells[1].match(/\[([^\]]+)\]/)?.[1] ?? cells[1]
      return { slice: slug, status: cells.at(-1).split(/\s/)[0] }
    })
}

/**
 * Where the project stands, read from the files (docs/folder-structure.md, "Where the project stands").
 * @returns {{ config, cycle, stage, stages, slices, others }}  stage: the current stage, or 'close' when ready to close
 */
export function projectStatus(root) {
  const config = readConfig(root)
  const all = cycles(root)
  const active = all.filter((c) => c.status === 'active')
  const others = all.filter((c) => c.status !== 'active').map((c) => c.id)
  if (active.length > 1) throw new Error(`More than one active cycle: ${active.map((c) => c.id).join(', ')}.`)
  if (!active.length) return { config, cycle: null, stage: null, stages: [], slices: [], others }

  const cycle = active[0]
  const w = work(root)
  const cdir = join(w, 'cycles', cycle.id)
  const focused = join(cdir, 'discovery.md')
  let discoverDone = validated(join(w, 'discover', 'discovery-report.md')) && (!existsSync(focused) || validated(focused))
  let defineDone = validated(join(cdir, 'definition.md'))
  const slices = planStatuses(join(cdir, 'slicing-plan.md'))
  // Deferred slices wait for a later cycle: they do not hold this one back.
  const working = slices.filter((s) => s.status !== 'deferred')

  // With a tier (decision #22): a stage is done when its recommended artifacts are present or waived,
  // and the designer validated it. Without a discovery report, Discover and Define close together.
  let joint = false
  let gaps = []
  let toDo = []
  const tiered = isTier(cycle.tier) ? { id: cycle.id, tier: cycle.tier, brownfield: yes(cycle.brownfield) } : null
  if (tiered) {
    const { items } = check(root)
    const complete = (stageName) => stageComplete({ root, items, cycle: tiered, stageName })
    joint = !recommended(tiered.tier, { brownfield: tiered.brownfield }).types.includes('discovery-report')
    if (joint) {
      discoverDone = defineDone = defineDone && complete('discover') && complete('define')
    } else {
      discoverDone = discoverDone && complete('discover')
      defineDone = defineDone && complete('define')
    }
  }

  let stage
  if (!discoverDone) stage = joint ? 'define' : 'discover'
  else if (!defineDone) stage = 'define'
  else if (!working.length) stage = slices.length ? 'close' : 'prototype'
  else {
    const least = working.map((s) => s.status).sort((a, b) => SLICE_ORDER.indexOf(a) - SLICE_ORDER.indexOf(b))[0]
    stage = least === 'specified' ? 'close' : (STAGE_OF_SLICE[least] ?? 'prototype')
  }
  const current = stage === 'close' ? STAGES.length : STAGES.indexOf(stage)
  const stages = STAGES.map((name, i) => ({ name, state: i < current ? 'done' : i === current ? 'current' : 'todo' }))
  if (joint && stage === 'define') stages[0].state = 'current'
  if (tiered) {
    const c = coverage({ root, items: check(root).items, cycle: tiered, stages })
    const label = (r) => (r.note ? `${r.type} (${r.note})` : r.type)
    gaps = c.rows.filter((r) => r.state === 'missing').map(label)
    toDo = c.rows.filter((r) => r.state === 'to-do').map(label)
  }
  return { config, cycle, stage, stages, slices, others, tier: tiered?.tier ?? null, brownfield: tiered?.brownfield ?? false, gaps, toDo }
}

const TERRAIN = { brownfield: 'Existing system', greenfield: 'New product' }
const SCOPE = { whole: 'whole system', part: 'one part' }
const TYPE = { application: 'application', website: 'website', other: 'other', ecommerce: 'website' }
const DEMAND = { adjustment: 'adjustment', 'new-feature': 'new feature', 'new-product': 'new product or module', 'full-redesign': 'full redesign' }
const NAMES = { discover: 'Discover', define: 'Define', prototype: 'Prototype', validate: 'Validate', specify: 'Specify' }
const NEXT = {
  discover: 'Discover: bring in research material and run discovery (/uxtospec discover).',
  define: 'Define: frame the problems and agree on the scope (/uxtospec define).',
  joint: 'Discover and Define close together in this tier: research, then frame the problems and agree on the scope (/uxtospec discover, /uxtospec define).',
  prototype: 'Prototype: plan the slices and build them (/uxtospec prototype).',
  validate: 'Validate: test the published round with users (/uxtospec validate).',
  specify: 'Specify: turn the approved slices into the spec (/uxtospec specify).',
  close: 'Every slice is specified: close the cycle (/uxtospec close).',
}

/** The status card, as text (English; the router speaks the project's language). */
export function statusCard(s) {
  const c = s.config
  const project = [TERRAIN[c.terrain], c.scope === 'part' && c.scope_focus && c.scope_focus !== 'null' ? `part: ${c.scope_focus}` : SCOPE[c.scope], TYPE[c.project_type]]
    .filter(Boolean)
    .join(' · ')
  const lines = [`UXtoSpec · ${project}`]
  if (!s.cycle) {
    lines.push('Cycle   none active')
    if (s.others.length) lines.push(`Closed  ${s.others.join(', ')}`)
    lines.push('', 'Next: open a cycle: what do you want to solve? (/uxtospec new)')
    return lines.join('\n')
  }
  const title = s.cycle.title && s.cycle.title !== s.cycle.id ? ` · ${s.cycle.title}` : ''
  lines.push(`Cycle   ${s.cycle.id}${title} (${DEMAND[s.cycle.demand] ?? s.cycle.demand})`)
  if (s.tier) lines.push(`Tier    ${s.tier}${s.brownfield ? ' + brownfield' : ''}`)
  const mark = { done: '✔ ', current: '● ', todo: '' }
  lines.push(`Stage   ${s.stages.map((st) => `${mark[st.state]}${NAMES[st.name]}`).join(' → ')}`)
  if (s.slices.length) lines.push(`Slices  ${s.slices.map((sl) => `${sl.slice} (${sl.status})`).join(', ')}`)
  if (s.others.length) lines.push(`Closed  ${s.others.join(', ')}`)
  if (s.toDo?.length) lines.push(`To do   ${s.toDo.join(', ')}`)
  if (s.gaps?.length) lines.push(`Missing ${s.gaps.join(', ')} (add them, or record a waiver in cycles/${s.cycle.id}/waivers.md)`)
  const joint = s.stage === 'define' && s.stages[0].state === 'current'
  lines.push('', `Next: ${NEXT[joint ? 'joint' : s.stage]}`)
  return lines.join('\n')
}
