// uxtospec check: the constitution enforced by machine.
// Reads the project's markdown, builds the ID index and checks the traceability chain.
// Rules: docs/traceability.md.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parseFlatYaml, work } from './config.js'
import { deltaRequirements, sections } from './delta.js'
import { idsIn, parseMarkdown, SOURCE_CODES, typeOf, TYPES } from './ids.js'
import { sliceIssues, withoutBlock } from './slices.js'

const SKIP_ALWAYS = new Set(['.git', 'node_modules', 'dist', '.vite'])

// Traceability chain (docs/standard.md): solution items cite framing items.
const SOLUTION = ['UF', 'FL']
const FRAMING = ['P', 'M', 'XP', 'HMW']

// Requirement rule: P is always required. V is required too, unless the requirement carries a
// justified exception (`Unvalidated: <reason>`), which is shown as a warning so a person accepts it.

function walk(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_ALWAYS.has(name)) continue
    const path = join(dir, name)
    const rel = relative(root, path).split('\\').join('/')
    if (statSync(path).isDirectory()) walk(root, path, out)
    else out.push(rel)
  }
  return out
}

const isRawPath = (rel) => /(^|\/)raw\//.test(rel)

/** Reads the local participant key: [{ code, name }]. It never leaves the machine. */
function loadParticipants(root) {
  const path = join(root, '.uxtospec', 'local', 'participants.csv')
  if (!existsSync(path)) return []
  const [header, ...rows] = readFileSync(path, 'utf8').split(/\r?\n/).filter((l) => l.trim())
  const cols = splitCsv(header).map((c) => c.trim().toLowerCase())
  const iCode = cols.indexOf('code')
  const iName = cols.indexOf('name')
  if (iName === -1) return []
  return rows
    .map(splitCsv)
    .map((r) => ({ code: r[iCode]?.trim() ?? '?', name: r[iName]?.trim() ?? '' }))
    .filter((p) => p.name.length >= 3)
}

function splitCsv(line) {
  const out = []
  let cur = ''
  let quoted = false
  for (const ch of line) {
    if (ch === '"') quoted = !quoted
    else if (ch === ',' && !quoted) {
      out.push(cur)
      cur = ''
    } else cur += ch
  }
  out.push(cur)
  return out
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** No accents and lowercase: "João" and "joao" are the same name. */
function fold(s) {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/** Matches the whole name, with space, hyphen, underscore or dot between the parts. */
function nameRegex(name) {
  const parts = fold(name).split(/[\s_.-]+/).filter(Boolean).map(escapeRe)
  return new RegExp(`(?<![\\p{L}\\d])${parts.join('[\\s_.-]+')}(?![\\p{L}\\d])`, 'u')
}

/**
 * Runs the check on `root`.
 * @returns {{ errors: object[], warnings: object[], items: Map<string, object[]>, stats: object }}
 */
export function check(root) {
  const errors = []
  const warnings = []
  const err = (path, line, message) => errors.push({ path, line, message })
  const warn = (path, line, message) => warnings.push({ path, line, message })

  // Only the project's work is checked, and its paths are relative to uxtospec/.
  const w = work(root)
  const files = existsSync(w) ? walk(w) : []
  // Generated exports repeat the spec's IDs: they are output, never a source.
  const markdown = files.filter((f) => f.endsWith('.md') && !isRawPath(f) && !f.startsWith('specify/exports/'))

  const all = new Map() // id → [item, ...]
  const refs = []
  const texts = new Map()

  for (const rel of markdown) {
    const text = readFileSync(join(w, rel), 'utf8')
    texts.set(rel, text)
    // The slicing plan's generated table repeats the slice files: a view, read only from its source.
    const parsed = parseMarkdown(rel, /^cycles\/[^/]+\/slicing-plan\.md$/.test(rel) ? withoutBlock(text) : text)

    // Decisions: the ID comes from the file name (decisions/0007-slug.md → DEC-0007).
    const dec = rel.match(/^decisions\/(\d{4,})-[^/]+\.md$/)
    if (rel.startsWith('decisions/') && !dec) {
      const named = rel.match(/^decisions\/DEC-(\d{4,}-[^/]+\.md)$/i)
      const fix = named ? `Rename it to decisions/${named[1]}.` : 'Name it decisions/NNNN-<slug>.md (e.g. decisions/0007-orders-slice-scope.md).'
      warn(rel, 1, `decision file name outside the folder contract: the ID comes from the file name. ${fix}`)
    }
    if (dec) {
      const id = `DEC-${dec[1]}`
      const fromHeading = parsed.items.find((i) => i.id === id)
      if (!fromHeading) {
        parsed.items.unshift({ id, type: 'DEC', title: '', level: 0, path: rel, line: 1, fields: { origin: '', status: '', class: '' }, refs: [] })
      }
    }

    for (const item of parsed.items) {
      if (!all.has(item.id)) all.set(item.id, [])
      all.get(item.id).push(item)
    }
    refs.push(...parsed.refs)
  }

  // 1. Uniqueness. Exception: what a cycle's spec-delta defines appears again in the canonical spec once
  // the cycle closes. A requirement may also appear in several deltas (one per cycle that changes it).
  for (const [id, defs] of all) {
    if (defs.length < 2) continue
    const canonical = defs.filter((d) => !/^cycles\/[^/]+\/spec-delta\//.test(d.path))
    const merged = canonical.length === 1 && canonical[0].path.startsWith('specify/')
    const allowed = canonical.length <= 1 && (defs[0].type === 'R' || merged)
    if (!allowed) {
      const where = defs.map((d) => `${d.path}:${d.line}`).join(', ')
      err(defs[1].path, defs[1].line, `${id} defined more than once (${where}). IDs are unique: renumber the newest one before the merge.`)
    }
  }


  // Once merged, the canonical definition in specify/ comes first: it is the one read from now on.
  for (const defs of all.values()) defs.sort((a, b) => Number(b.path.startsWith('specify/')) - Number(a.path.startsWith('specify/')))
  const inDelta = (path) => /^cycles\/[^/]+\/spec-delta\//.test(path)

  // The delta of a cycle that is not active is an audit trail. Without a cycle.yaml, it counts as closed.
  const activeCycles = new Set()
  if (existsSync(join(w, 'cycles'))) {
    for (const c of readdirSync(join(w, 'cycles'))) {
      const yaml = join(w, 'cycles', c, 'cycle.yaml')
      if (existsSync(yaml) && parseFlatYaml(readFileSync(yaml, 'utf8')).status === 'active') activeCycles.add(c)
    }
  }
  const activeDelta = (path) => activeCycles.has(path.match(/^cycles\/([^/]+)\/spec-delta\//)?.[1])

  // Slices of the active cycle: their status, their list in cycle.yaml and the plan's generated table
  // (decision #46). A closed cycle is an audit trail and is not checked again.
  for (const c of activeCycles) {
    for (const i of sliceIssues(w, c)) (i.level === 'error' ? err : warn)(i.path, i.line, i.message)
  }

  // Deltas of the active cycle for a capability already in specify/: where each R sits,
  // and the sections that add to the canonical file instead of replacing one of its sections.
  const removed = new Set() // "path#id" of requirements under Removed requirements
  for (const [rel, text] of texts) {
    const file = rel.match(/^cycles\/[^/]+\/spec-delta\/([^/]+)\/([^/]+\.md)$/)
    if (file && activeDelta(rel) && texts.has(`specify/${file[1]}/${file[2]}`)) {
      const titles = new Set(sections(texts.get(`specify/${file[1]}/${file[2]}`)).map((s) => s.title.trim().toLowerCase()))
      for (const s of sections(text)) {
        const title = s.title.trim()
        // A section holding requirements is already an error of its own, below.
        if (s.kind || title.toLowerCase() === 'history' || titles.has(title.toLowerCase())) continue
        if (deltaRequirements(s.lines.join('\n')).length) continue
        const line = text.split('\n').findIndex((l) => /^##\s/.test(l) && l.replace(/^##\s+/, '').trim() === title) + 1
        warn(rel, line, `section "## ${title}" does not exist in specify/${file[1]}/${file[2]}: at cycle close it is added, and replaces nothing. Check the title if it should replace a section.`)
      }
    }

    const m = rel.match(/^cycles\/[^/]+\/spec-delta\/([^/]+)\/spec\.md$/)
    if (!m || !activeDelta(rel) || !texts.has(`specify/${m[1]}/spec.md`)) continue
    const canonical = `specify/${m[1]}/spec.md`
    const inCanonical = (id) => (all.get(id) ?? []).some((d) => d.path === canonical)
    for (const r of deltaRequirements(text)) {
      if (!r.kind) {
        const where = r.section ? `sits under "## ${r.section}"` : 'sits outside any section'
        err(rel, r.line, `${r.id} ${where}. In a delta for an existing capability, every requirement sits under "## Added requirements", "## Modified requirements" or "## Removed requirements", in English whatever the project language.`)
      } else if (r.kind === 'added') {
        const elsewhere = (all.get(r.id) ?? []).find((d) => d.path.startsWith('specify/'))
        if (elsewhere) err(rel, r.line, `${r.id} is under Added requirements, but ${elsewhere.path} already defines it. Use a new ID (uxtospec next-id R), or move it to Modified.`)
      } else if (!inCanonical(r.id)) {
        err(rel, r.line, `${r.id} is under ${r.kind === 'modified' ? 'Modified' : 'Removed'} requirements, but ${canonical} does not define it.`)
      }
      if (r.kind === 'removed') {
        removed.add(`${rel}#${r.id}`)
        if (!r.reason) err(rel, r.line, `${r.id} is under Removed requirements without "Reason: <why>".`)
      }
    }
  }

  const item = (id) => all.get(id)?.[0]
  const deprecated = (id) => /deprecated/i.test(item(id)?.fields.status ?? '')
  const draft = (id) => /^draft\b/i.test(item(id)?.fields.status ?? '')

  // 2. References that do not exist; and running text (outside an item) citing a draft finding.
  const draftText = new Map() // path → { line, ids }, one warning per file
  for (const ref of refs) {
    if (!all.has(ref.id)) err(ref.path, ref.line, `${ref.id} cited, but not defined in any file.`)
    else if (ref.from === null && !ref.path.startsWith('discover/sources/') && draft(ref.id) && ['F', 'D'].includes(typeOf(ref.id))) {
      const entry = draftText.get(ref.path) ?? { line: ref.line, ids: new Set() }
      entry.ids.add(ref.id)
      draftText.set(ref.path, entry)
    }
  }
  for (const [path, { line, ids }] of draftText) {
    warn(path, line, `cites ${ids.size} item(s) still in draft (not reviewed by the designer): ${[...ids].join(', ')}.`)
  }

  // 3. Rules per type.
  for (const defs of all.values()) {
    for (const it of defs) {
      // A delta already merged into specify/ is an audit trail: the canonical copy is checked instead.
      // The active cycle's delta is still checked: it holds the requirements as they will be.
      if (inDelta(it.path) && !activeDelta(it.path) && defs[0].path.startsWith('specify/')) continue
      const { id, type, path, line, fields } = it
      const originIds = idsIn(fields.origin)
      const cites = (...types) => originIds.filter((o) => types.includes(typeOf(o)))

      if (!TYPES[type].home.test(path)) {
        warn(path, line, `${id} (${TYPES[type].label}) outside the place expected by the folder contract.`)
      }
      if (type === 'F') {
        const folder = path.match(/^discover\/sources\/([^/]+)\//)?.[1]
        const expected = SOURCE_CODES[id.split('-')[1]]
        if (folder && folder !== expected) warn(path, line, `${id} belongs to "${expected}", but is in sources/${folder}/.`)
        if (!fields.origin) err(path, line, `${id} has no "Origin:" line. Every finding points to the excerpt of the raw material.`)
        else if (!/(^|[\s(`])\S*raw\/\S+/.test(fields.origin) && originIds.length === 0) {
          err(path, line, `${id}: the origin must point to a path in raw/ (or to origin IDs).`)
        }
      }
      if (type === 'D') {
        if (!/^(aligned|gap|conflict|hidden-rule)\b/.test(fields.class)) {
          err(path, line, `${id} has no valid class. Use "Class: aligned | gap | conflict | hidden-rule".`)
        }
        if (cites('F').length === 0) warn(path, line, `${id} does not cite the compared findings (F).`)
      }
      // A problem found in user testing cites the validation finding (V) that revealed it.
      if (type === 'P' && cites('F', 'D', 'V').length === 0) {
        err(path, line, `${id} cites no finding (F or V) or divergence (D) in its origin. A problem without evidence becomes a question (Q).`)
      }
      // A removed requirement carries only its reason: the canonical copy keeps the evidence.
      if (type === 'R' && !removed.has(`${path}#${id}`)) {
        const p = cites('P').length > 0
        const v = cites('V').length > 0
        const exception = (fields.unvalidated ?? '').trim()
        if (!p) err(path, line, `${id} cites no problem (P) in its origin. Every requirement points to the problem that justifies it.`)
        if (!v && !exception) {
          err(path, line, `${id} cites no validation finding (V). Cite one, or justify the exception with "Unvalidated: <reason>".`)
        } else if (!v) {
          warn(path, line, `${id} is not validated (${exception}). Someone must accept this exception.`)
        }
      }
      // Optional fields with a closed set of values.
      if (type === 'R' && fields.priority && !/^(must|should|could)$/i.test(fields.priority.trim())) {
        err(path, line, `${id} has an invalid priority "${fields.priority}". Use "Priority: must | should | could".`)
      }
      if (type === 'PER' && fields.confidence) {
        if (!/^(assumed|evidenced)$/i.test(fields.confidence.trim())) {
          err(path, line, `${id} has an invalid confidence "${fields.confidence}". Use "Confidence: assumed | evidenced".`)
        } else if (/^evidenced$/i.test(fields.confidence.trim()) && cites('F', 'D').length === 0) {
          warn(path, line, `${id} is "evidenced" but cites no finding (F) or divergence (D). Cite the evidence, or mark it "Confidence: assumed".`)
        }
      }
      if (['HMW', 'V', 'XP', 'UF', 'FL', 'M', 'PER'].includes(type) && !fields.origin) {
        warn(path, line, `${id} has no "Origin:" line.`)
      }
      // A solution item cites framing. It never cites a requirement, which is written after validation.
      if (SOLUTION.includes(type) && fields.origin) {
        if (cites(...FRAMING).length === 0) warn(path, line, `${id} (${TYPES[type].label}) cites no framing item (${FRAMING.join(', ')}) in its origin.`)
        const rs = cites('R')
        if (rs.length) warn(path, line, `${id} (${TYPES[type].label}) cites ${rs.join(', ')}. A solution cites framing, never a requirement: requirements are written after validation.`)
      }
      if (!deprecated(id)) {
        for (const o of it.refs) {
          if (all.has(o) && deprecated(o)) warn(path, line, `${id} cites ${o}, which is deprecated.`)
        }
        // Findings and divergences only enter the synthesis after the designer reviews them.
        // One warning per citing item, so a stage still in review does not flood the output.
        const drafts = it.refs.filter((o) => all.has(o) && draft(o) && ['F', 'D'].includes(typeOf(o)))
        if (drafts.length) {
          warn(path, line, `${id} cites ${drafts.length} item(s) still in draft (not reviewed by the designer): ${drafts.join(', ')}.`)
        }
      }
    }
  }

  // 4. Names from the local participant key: never in paths or in processed files.
  const people = loadParticipants(root)
  for (const person of people) {
    const re = nameRegex(person.name)
    for (const rel of files) {
      if (re.test(fold(rel))) err(rel, 0, `path contains the name of participant ${person.code}. Rename it with the code.`)
    }
    for (const [rel, text] of texts) {
      text.split('\n').forEach((l, i) => {
        if (re.test(fold(l))) err(rel, i + 1, `name of participant ${person.code} in the text. Replace it with the role and the code.`)
      })
    }
  }

  const byType = {}
  for (const id of all.keys()) byType[typeOf(id)] = (byType[typeOf(id)] ?? 0) + 1

  return {
    errors,
    warnings,
    items: all,
    stats: { files: markdown.length, ids: all.size, byType, participants: people.length },
  }
}

/**
 * Index of every item, for adapters and other tools: one entry per ID, sorted by ID.
 * The first definition is the canonical one (specify/ before a spec delta); the others are in copies.
 * Paths are relative to the project's work folder (uxtospec/).
 */
export function itemIndex(items) {
  const blank = (v) => (v ?? '').trim() || null
  const entries = [...items.entries()].map(([id, [first, ...rest]]) => ({
    id,
    type: first.type,
    label: TYPES[first.type].label,
    title: blank(first.title),
    status: blank(first.fields.status),
    origin: blank(first.fields.origin),
    originIds: idsIn(first.fields.origin ?? ''),
    priority: blank(first.fields.priority),
    confidence: blank(first.fields.confidence),
    path: first.path,
    line: first.line,
    copies: rest.map((d) => d.path),
  }))
  entries.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  return { format: 1, root: 'uxtospec', items: entries }
}

/** Generated traceability matrix: requirement → problem and validation → findings → origin. */
export function matrix(items) {
  const get = (id) => items.get(id)?.[0]
  const rows = ['| Requirement | Problems | Validation | Findings | Origin of findings |', '| --- | --- | --- | --- | --- |']
  const reqs = [...items.keys()].filter((id) => id.startsWith('R-')).sort()
  if (reqs.length === 0) return 'Traceability matrix: no requirement (R) yet.'
  for (const r of reqs) {
    const origin = idsIn(get(r).fields.origin)
    const ps = origin.filter((o) => o.startsWith('P-'))
    const vs = origin.filter((o) => o.startsWith('V-'))
    const fs = [...new Set(ps.flatMap((p) => {
      const ids = idsIn(get(p)?.fields.origin ?? '')
      // Divergences lead to the findings they compare.
      return ids.flatMap((o) => (o.startsWith('D-') ? idsIn(get(o)?.fields.origin ?? '').filter((x) => x.startsWith('F-')) : [o]))
    }).filter((o) => o.startsWith('F-')))]
    const sources = fs.map((f) => get(f)?.fields.origin || '?')
    const unvalidated = (get(r).fields.unvalidated ?? '').trim()
    const validation = vs.join(', ') || (unvalidated ? `not validated: ${unvalidated}` : '—')
    rows.push(`| ${r} | ${ps.join(', ') || '—'} | ${validation} | ${fs.join(', ') || '—'} | ${sources.join('<br>') || '—'} |`)
  }
  return rows.join('\n')
}
