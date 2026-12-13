// Coverage: which artifacts the cycle's tier recommends, which are present, waived or missing,
// and how many requirements reach evidence. Guidance, not gates: it only produces warnings.
// Rules: docs/standard.md#guidance-not-gates and docs/decisions-2026-12-13.md (#26–#32).

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import { idsIn } from './ids.js'
import { ALTERNATIVES, ARTIFACT_TYPES, recommended, riskOf } from './standard.js'

export const STAGES = ['discover', 'define', 'prototype', 'validate', 'specify']

// ── Waivers: cycles/<cycle>/waivers.md ──

const SKIPPED_RE = /^\s*(?:[-*]\s*)?(?:\*\*)?Skipped(?:\*\*)?\s*:\s*(?:\*\*)?\s*([a-z-]+)\s*(?:[—–-]+\s*(.*))?$/i
const FIELD_RE = /^\s*(?:[-*]\s*)?(?:\*\*)?(Risk|Accepted by)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i

/** Waivers of a waivers.md: [{ type, reason, risk, acceptedBy, line }]. */
export function readWaivers(text) {
  const out = []
  let current = null
  let inFence = false
  text.split('\n').forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) inFence = !inFence
    if (inFence) return
    const skipped = line.match(SKIPPED_RE)
    if (skipped) {
      current = { type: skipped[1].toLowerCase(), reason: (skipped[2] ?? '').trim(), risk: '', acceptedBy: '', line: i + 1 }
      out.push(current)
      return
    }
    const field = current && line.match(FIELD_RE)
    if (field) current[field[1].toLowerCase() === 'risk' ? 'risk' : 'acceptedBy'] = field[2].trim()
    else if (/^#/.test(line)) current = null
  })
  return out
}

// ── Presence ──

function walk(dir, root = dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules') continue
    const path = join(dir, name)
    if (statSync(path).isDirectory()) walk(path, root, out)
    else out.push(relative(root, path).split('\\').join('/'))
  }
  return out
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A place of the registry as a path pattern. specify/<capability>/… also matches the active cycle's delta. */
function placeRe(place, cycle) {
  const body = escapeRe(place)
    .replace(/<cycle>/g, escapeRe(cycle))
    .replace(/<capability>|<slice>/g, '[^/]+')
    .replace(/round-NN/g, 'round-\\d+')
  const end = place.endsWith('/') ? '' : '$'
  const delta = place.startsWith('specify/<capability>/')
    ? `|^cycles/${escapeRe(cycle)}/spec-delta/${body.slice('specify/'.length)}${end}`
    : ''
  return new RegExp(`^${body}${end}${delta}`)
}

/** Lines that carry content: no comments, headings, blank lines, empty table cells or field placeholders. */
function contentLines(text) {
  return text
    .replace(/<!--[\s\S]*?-->/g, '')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^#/.test(l) && !/^\|[\s|:-]*\|$/.test(l) && !/^[A-Za-z ]+:$/.test(l))
}

/** A file is filled when it has a content line that its template does not have. */
function filled(text, template) {
  const own = contentLines(text)
  if (!template) return own.some((l) => /\p{L}/u.test(l))
  const known = new Set(contentLines(template))
  return own.some((l) => !known.has(l) && /\p{L}/u.test(l))
}

function templateFor(root, file) {
  const dir = join(root, '.uxtospec', 'templates')
  const match = walk(dir).find((t) => basename(t) === basename(file))
  return match ? readFileSync(join(dir, match), 'utf8') : null
}

const active = (item) => !/deprecated/i.test(item.fields.status ?? '')

/**
 * Whether each type with a place is present in the project, for the given cycle.
 * @returns {Map<string, { present: boolean, note?: string }>} types without a place are left out
 */
export function presence(root, items, cycle) {
  const w = join(root, 'uxtospec')
  const files = walk(w)
  const all = [...items.values()].flat()
  const out = new Map()

  for (const t of ARTIFACT_TYPES) {
    if (!t.place) continue
    const re = placeRe(t.place, cycle)
    let present
    let note
    if (t.id?.startsWith('F-')) {
      // A source counts when it has reviewed findings. Greenfield has no heuristic evaluation:
      // the competitive evaluation is its expert review.
      const prefixes = t.type === 'expert-review' ? ['F-HEU-', 'F-CMP-'] : [`${t.id}-`]
      present = all.some((i) => prefixes.some((p) => i.id.startsWith(p)) && /^active\b/i.test(i.fields.status ?? ''))
      if (t.type === 'interview-record') {
        const people = new Set()
        for (const f of files.filter((f) => /^discover\/sources\/interviews\/processed\/.+\.md$/.test(f))) {
          for (const code of readFileSync(join(w, f), 'utf8').match(/(?<![\w-])U-\d{2,}(?![\w-])/g) ?? []) people.add(code)
        }
        if (people.size < 3) {
          present = false
          note = `${people.size} of 3 people`
        }
      }
    } else if (t.id) {
      present = all.some((i) => i.type === t.id && active(i) && re.test(i.path))
    } else if (t.type === 'prototype') {
      present = files.some((f) => /^prototype\/app\/src\/slices\/[^/]+\//.test(f))
    } else if (t.place.endsWith('/')) {
      present = files.some((f) => re.test(f))
    } else {
      present = files.some((f) => re.test(f) && filled(readFileSync(join(w, f), 'utf8'), templateFor(root, f)))
    }
    out.set(t.type, note ? { present, note } : { present })
  }
  return out
}

// ── Coverage ──

/**
 * The recommended path of the cycle and where it stands.
 * @param {object} o
 * @param {string} o.root project folder
 * @param {Map} o.items the items from check()
 * @param {{ id: string, tier: string, brownfield?: boolean }} o.cycle the active cycle
 * @param {Array<{ name: string, state: string }>} [o.stages] the stages from projectStatus: done, current or todo.
 *   An artifact of a done stage that is absent is missing (a warning); of a current stage, to do; of a later one, not yet.
 *   Without stages, every absent artifact is missing.
 */
export function coverage({ root, items, cycle, stages }) {
  const { types, alternatives } = recommended(cycle.tier, { brownfield: cycle.brownfield })
  const waiversPath = `cycles/${cycle.id}/waivers.md`
  const waiversFile = join(root, 'uxtospec', waiversPath)
  const waivers = existsSync(waiversFile) ? readWaivers(readFileSync(waiversFile, 'utf8')) : []
  const found = presence(root, items, cycle.id)
  const stateOf = (s) => stages?.find((x) => x.name === s)?.state ?? 'done'
  const byType = new Map(ARTIFACT_TYPES.map((t) => [t.type, t]))
  const warnings = []

  // A pair of alternatives counts as one slot: present if either is, waived if either is.
  const slots = []
  const paired = new Set(alternatives.flat())
  for (const type of types) if (!paired.has(type)) slots.push([type])
  for (const pair of alternatives) slots.push(pair)

  const rows = slots.map((slot) => {
    const t = byType.get(slot[0])
    const name = slot.join(' or ')
    const waiver = waivers.find((wv) => slot.includes(wv.type))
    const seen = slot.map((s) => found.get(s)).filter(Boolean)
    let state
    if (seen.some((s) => s.present)) state = 'present'
    else if (waiver) state = 'waived'
    else if (!seen.length) state = 'no-place'
    else if (stateOf(t.stage) === 'todo') state = 'not-yet'
    else if (stateOf(t.stage) === 'current') state = 'to-do'
    else state = 'missing'
    return { type: name, stage: t.stage, state, risk: riskOf(t.type), note: seen.find((s) => s.note)?.note, waiver }
  })

  for (const r of rows.filter((x) => x.state === 'missing')) {
    warnings.push({
      path: waiversPath,
      line: 0,
      message: `${r.type} is recommended by the ${cycle.tier} tier and is missing${r.note ? ` (${r.note})` : ''}. ${r.risk} Add it, or record a waiver.`,
    })
  }
  for (const wv of waivers) {
    if (!byType.has(wv.type)) warnings.push({ path: waiversPath, line: wv.line, message: `waiver for "${wv.type}", which is not an artifact type of the standard.` })
    else if (!wv.reason || !wv.risk || !wv.acceptedBy) {
      const missing = [!wv.reason && 'reason', !wv.risk && '"Risk:"', !wv.acceptedBy && '"Accepted by:"'].filter(Boolean)
      warnings.push({ path: waiversPath, line: wv.line, message: `waiver for ${wv.type} without ${missing.join(', ')}. A waiver states why, the risk, and who accepted it.` })
    }
  }

  const count = (state) => rows.filter((r) => r.state === state).length
  return {
    tier: cycle.tier,
    brownfield: Boolean(cycle.brownfield),
    rows,
    counts: { recommended: rows.length, present: count('present'), waived: count('waived'), missing: count('missing'), toDo: count('to-do'), notYet: count('not-yet'), noPlace: count('no-place') },
    traceability: traceability(items),
    warnings,
  }
}

/** Whether every type the tier recommends for a stage is present or waived. */
export function stageComplete({ root, items, cycle, stageName }) {
  const c = coverage({ root, items, cycle })
  return c.rows.filter((r) => r.stage === stageName).every((r) => ['present', 'waived', 'no-place'].includes(r.state))
}

/** Requirements that reach evidence: R → P → F, D or V. */
export function traceability(items) {
  const get = (id) => items.get(id)?.[0]
  const reqs = [...items.keys()].filter((id) => id.startsWith('R-')).map(get).filter((r) => !/deprecated/i.test(r.fields.status ?? ''))
  const reach = reqs.filter((r) =>
    idsIn(r.fields.origin ?? '')
      .filter((o) => o.startsWith('P-'))
      .some((p) => idsIn(get(p)?.fields.origin ?? '').some((o) => /^(F-|D-|V-)/.test(o) && items.has(o))),
  )
  return { reach: reach.length, total: reqs.length }
}

const LABEL = { present: 'present', waived: 'waived', missing: 'missing', 'to-do': 'to do', 'not-yet': 'not yet', 'no-place': 'no place in the method yet' }

/** The coverage block printed by `uxtospec check`. */
export function coverageReport(c) {
  const n = c.counts
  const head = `Coverage (${c.tier}${c.brownfield ? ', brownfield' : ''}): ${n.present} of ${n.recommended} present, ${n.waived} waived, ${n.missing} missing` +
    `${n.toDo ? `, ${n.toDo} to do in this stage` : ''}${n.notYet ? `, ${n.notYet} not yet` : ''}${n.noPlace ? `, ${n.noPlace} with no place in the method yet` : ''}.`
  const lines = [head]
  for (const r of c.rows.filter((x) => ['missing', 'waived'].includes(x.state))) {
    lines.push(`  ${LABEL[r.state].padEnd(8)} ${r.type}: ${r.state === 'waived' && r.waiver.reason ? `${r.waiver.reason}. ` : ''}${r.risk}`)
  }
  const t = c.traceability
  lines.push(t.total ? `Traceability: ${t.reach} of ${t.total} requirements reach evidence.` : 'Traceability: no requirement yet.')
  return lines.join('\n')
}

export { ALTERNATIVES }
