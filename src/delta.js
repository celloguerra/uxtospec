// Spec delta for an existing capability: reading it and applying it to the canonical spec.
// Format: docs/05-specify.md#delta-for-an-existing-capability.
//
// A delta has up to three requirement sections (Added, Modified, Removed requirements).
// Any other `##` section replaces the canonical section with the same heading, whole.

const FENCE_RE = /^\s*(```|~~~)/
const HEADING_RE = /^(#{1,6})\s+(.*?)\s*#*\s*$/
const R_HEADING_RE = /^#{1,6}\s+(R-\d{3,})(?![\w-])/
const STATUS_RE = /^\s*(?:[-*]\s*)?(?:\*\*)?Status(?:\*\*)?\s*:/i
const REASON_RE = /^\s*(?:[-*]\s*)?(?:\*\*)?Reason(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i
const KINDS = { 'added requirements': 'added', 'modified requirements': 'modified', 'removed requirements': 'removed' }

/** The kind of a `##` section title: added, modified, removed, or null for any other section. */
export function sectionKind(title) {
  return KINDS[title.trim().toLowerCase()] ?? null
}

/** Headings outside code blocks: [{ index, level, title }]. */
function headings(lines) {
  const out = []
  let inFence = false
  lines.forEach((line, index) => {
    if (FENCE_RE.test(line)) inFence = !inFence
    else if (!inFence) {
      const h = line.match(HEADING_RE)
      if (h) out.push({ index, level: h[1].length, title: h[2] })
    }
  })
  return out
}

/** End (exclusive) of the block that starts at heading h: the next heading of the same level or higher. */
function blockEnd(lines, hs, h) {
  return hs.find((x) => x.index > h.index && x.level <= h.level)?.index ?? lines.length
}

/** `##` sections of a text: [{ title, kind, lines }]. Text before the first one is left out. */
export function sections(text) {
  const lines = text.split('\n')
  const hs = headings(lines)
  return hs
    .filter((h) => h.level === 2)
    .map((h) => ({ title: h.title, kind: sectionKind(h.title), lines: lines.slice(h.index, blockEnd(lines, hs, h)) }))
}

/** Requirements of a delta and the section each sits in: [{ id, kind, section, line, reason }]. kind is null outside the three sections. */
export function deltaRequirements(text) {
  const lines = text.split('\n')
  const hs = headings(lines)
  const out = []
  let section = null
  let title = null
  for (const h of hs) {
    if (h.level <= 2) {
      title = h.level === 2 ? h.title.trim() : null
      section = title && sectionKind(title)
    }
    const r = lines[h.index].match(R_HEADING_RE)
    if (!r) continue
    const body = lines.slice(h.index + 1, blockEnd(lines, hs, h))
    const reason = body.map((l) => l.match(REASON_RE)?.[1]?.trim()).find((x) => x) ?? ''
    out.push({ id: r[1], kind: h.level > 2 ? section : null, section: h.level > 2 ? title : null, line: h.index + 1, reason })
  }
  return out
}

/** Requirement blocks inside a section: [{ id, lines }]. */
function requirementBlocks(sectionLines) {
  const hs = headings(sectionLines)
  return hs
    .filter((h) => h.level > 2 && R_HEADING_RE.test(sectionLines[h.index]))
    .map((h) => ({ id: sectionLines[h.index].match(R_HEADING_RE)[1], lines: trimBlank(sectionLines.slice(h.index, blockEnd(sectionLines, hs, h))) }))
}

function trimBlank(lines) {
  let a = 0
  let b = lines.length
  while (a < b && !lines[a].trim()) a++
  while (b > a && !lines[b - 1].trim()) b--
  return lines.slice(a, b)
}

/** Replaces lines[start, end) with block, keeping one blank line after it. */
function splice(lines, start, end, block) {
  const next = end < lines.length ? [...block, ''] : block
  lines.splice(start, end - start, ...next)
}

/** Inserts blocks before position, separated by blank lines. */
function insert(lines, position, blocks) {
  const add = []
  if (position > 0 && lines[position - 1].trim()) add.push('')
  for (const block of blocks) add.push(...block, '')
  // The line after is already blank, or there is none: no second blank line.
  if (position >= lines.length || !lines[position].trim()) add.pop()
  lines.splice(position, 0, ...add)
}

const findSection = (lines, title) => {
  const hs = headings(lines)
  const h = hs.find((x) => x.level === 2 && x.title.trim().toLowerCase() === title.trim().toLowerCase())
  return h ? { start: h.index, end: blockEnd(lines, hs, h) } : null
}

const findRequirement = (lines, id) => {
  const hs = headings(lines)
  const h = hs.find((x) => lines[x.index].match(R_HEADING_RE)?.[1] === id)
  return h ? { start: h.index, end: blockEnd(lines, hs, h) } : null
}

/** Where new content goes when it has no place of its own: before History, or at the end. */
function tail(lines) {
  const history = findSection(lines, 'History')
  if (history) return history.start
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  return lines.length
}

/**
 * Applies a delta to a canonical file (spec.md or behavior-record.md).
 * @returns {{ text: string, added: number, modified: number, removed: number, replaced: string[] }}
 */
export function applyDelta(canonical, delta) {
  const lines = canonical.split('\n')
  const result = { added: 0, modified: 0, removed: 0, replaced: [] }
  const parts = sections(delta)

  // 1. Other sections replace the canonical section with the same heading, whole.
  for (const s of parts.filter((p) => !p.kind && p.title.trim().toLowerCase() !== 'history')) {
    const block = trimBlank(s.lines)
    const at = findSection(lines, s.title)
    if (at) splice(lines, at.start, at.end, block)
    else insert(lines, tail(lines), [block])
    result.replaced.push(s.title.trim())
  }

  // 2. Modified: the whole block replaces the one with the same ID.
  for (const s of parts.filter((p) => p.kind === 'modified')) {
    for (const { id, lines: block } of requirementBlocks(s.lines)) {
      const at = findRequirement(lines, id)
      if (!at) throw new Error(`${id} is under Modified requirements, but the canonical spec does not define it.`)
      splice(lines, at.start, at.end, block)
      result.modified++
    }
  }

  // 3. Removed: never deleted. The canonical block becomes deprecated and keeps the reason.
  for (const s of parts.filter((p) => p.kind === 'removed')) {
    for (const { id } of requirementBlocks(s.lines)) {
      const at = findRequirement(lines, id)
      if (!at) throw new Error(`${id} is under Removed requirements, but the canonical spec does not define it.`)
      const reason = deltaRequirements(s.lines.join('\n')).find((r) => r.id === id)?.reason ?? ''
      const block = lines.slice(at.start, at.end).filter((l) => !REASON_RE.test(l))
      const status = block.findIndex((l) => STATUS_RE.test(l))
      const fields = ['Status: deprecated', ...(reason ? [`Reason: ${reason}`] : [])]
      if (status === -1) block.splice(1, 0, '', ...fields)
      else block.splice(status, 1, ...fields)
      lines.splice(at.start, at.end - at.start, ...block)
      result.removed++
    }
  }

  // 4. Added: at the end of the section that holds the canonical requirements.
  const added = parts.filter((p) => p.kind === 'added').flatMap((s) => requirementBlocks(s.lines))
  if (added.length) {
    for (const { id } of added) {
      if (findRequirement(lines, id)) throw new Error(`${id} is under Added requirements, but the canonical spec already defines it.`)
    }
    const hs = headings(lines)
    const last = hs.filter((h) => R_HEADING_RE.test(lines[h.index])).pop()
    let position
    if (last) {
      const section = [...hs].reverse().find((h) => h.index < last.index && h.level === 2)
      position = section ? blockEnd(lines, hs, section) : tail(lines)
    } else position = tail(lines)
    while (position > 0 && !lines[position - 1].trim()) position--
    insert(lines, position, added.map((a) => a.lines))
    result.added = added.length
  }

  // Keep the final newline when the last section was replaced.
  let text = lines.join('\n')
  if (canonical.endsWith('\n') && !text.endsWith('\n')) text += '\n'
  return { text, ...result }
}

/** One line for the History table: "2 added, 1 modified, 1 removed; replaced: States and exceptions". */
export function describeChange({ added, modified, removed, replaced }) {
  const counts = [[added, 'added'], [modified, 'modified'], [removed, 'removed']].filter(([n]) => n).map(([n, w]) => `${n} ${w}`)
  const parts = [counts.join(', '), replaced.length ? `replaced: ${replaced.join(', ')}` : ''].filter(Boolean)
  return parts.join('; ') || 'No change'
}

/** Adds a row to the History table, creating the section when there is none. */
export function addHistory(text, row) {
  const lines = text.split('\n')
  const at = findSection(lines, 'History')
  if (!at) return `${text.trimEnd()}\n\n## History\n\n| Date | Cycle | Change |\n| --- | --- | --- |\n${row}\n`
  let last = at.end - 1
  while (last > at.start && !lines[last].trim().startsWith('|')) last--
  if (last === at.start) {
    lines.splice(at.start + 1, 0, '', '| Date | Cycle | Change |', '| --- | --- | --- |', row)
    return lines.join('\n')
  }
  lines.splice(last + 1, 0, row)
  return lines.join('\n')
}
