// UXtoSpec traceability IDs: types, format, where they are born and how to read an item.
// Source: docs/traceability.md.

export const SOURCE_CODES = {
  INT: 'interviews',
  DOC: 'documentation',
  COD: 'code',
  SUP: 'support-tickets',
  HEU: 'heuristic-evaluation',
  USE: 'usage-data',
  CON: 'constraints',
  REV: 'reviews',
  CMP: 'competitors',
  CUR: 'current-solution',
}

// Each type: prefix, minimum digits and where the item must be born.
export const TYPES = {
  F: { digits: 3, home: /^discover\/sources\/[^/]+\/processed\//, label: 'source finding' },
  D: { digits: 3, home: /^discover\/divergence-map\.md$/, label: 'divergence' },
  H: { digits: 2, home: /^(discover\/discovery-report\.md|cycles\/[^/]+\/discovery\.md)$/, label: 'hypothesis' },
  Q: { digits: 2, home: /./, label: 'open question' },
  PER: { digits: 2, home: /^discover\/artifacts\/personas\//, label: 'persona' },
  P: { digits: 2, home: /^define\/problem-statements\.md$/, label: 'problem' },
  XP: { digits: 2, home: /^define\/experience-principles\.md$/, label: 'experience principle' },
  HMW: { digits: 2, home: /^cycles\/[^/]+\/how-might-we\.md$/, label: 'How Might We' },
  M: { digits: 2, home: /^cycles\/[^/]+\/metrics\.md$/, label: 'metric' },
  UF: { digits: 2, home: /^define\/user-flows\//, label: 'user flow' },
  FL: { digits: 2, home: /^define\/process-map\//, label: 'process flow' },
  V: { digits: 3, home: /^cycles\/[^/]+\/validate\/[^/]+\/round-\d+\/findings\.md$/, label: 'validation finding' },
  R: { digits: 3, home: /^(specify\/[^/]+\/spec\.md|cycles\/[^/]+\/spec-delta\/)/, label: 'requirement' },
  DEC: { digits: 4, home: /^decisions\//, label: 'decision' },
}

const codes = Object.keys(SOURCE_CODES).join('|')
// Order matters: long prefixes before short ones (PER before P, HMW before H).
const ID_SOURCE = `(?:F-(?:${codes})-\\d{3,}|PER-\\d{2,}|HMW-\\d{2,}|DEC-\\d{4,}|XP-\\d{2,}|UF-\\d{2,}|FL-\\d{2,}|D-\\d{3,}|H-\\d{2,}|Q-\\d{2,}|P-\\d{2,}|M-\\d{2,}|V-\\d{3,}|R-\\d{3,})`

/** Finds IDs in a text. Does not match inside words (e.g. "COVID-190"). */
export const ID_RE = new RegExp(`(?<![\\w-])${ID_SOURCE}(?![\\w-])`, 'g')

const HEADING_RE = new RegExp(`^(#{1,6})\\s+(${ID_SOURCE})(?![\\w-])(.*)$`)
const FENCE_RE = /^\s*(```|~~~)/

// Fields read from items. Decided: the canonical names are English (Origin, Status, Class, Unvalidated,
// Priority for requirements, Confidence for personas).
// The Portuguese names (Origem, Classe) are still accepted as legacy aliases, so older projects keep working.
const FIELD_RE = /^\s*(?:[-*]\s*)?(?:\*\*)?(Origem|Origin|Status|Classe|Class|Unvalidated|Priority|Confidence)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i
const FIELD_NAMES = { origem: 'origin', origin: 'origin', status: 'status', classe: 'class', class: 'class', unvalidated: 'unvalidated', priority: 'priority', confidence: 'confidence' }

export function typeOf(id) {
  return id.startsWith('F-') ? 'F' : id.slice(0, id.indexOf('-'))
}

export function idsIn(text) {
  return [...new Set(text.match(ID_RE) ?? [])]
}

/** Removes code blocks, which hold examples and not real references. */
function proseLines(text) {
  const lines = text.split('\n')
  let inFence = false
  return lines.map((line) => {
    if (FENCE_RE.test(line)) {
      inFence = !inFence
      return ''
    }
    return inFence ? '' : line
  })
}

/**
 * Reads a markdown file and returns the defined items (headings with an ID)
 * and the references to IDs in the running text.
 */
export function parseMarkdown(path, text) {
  const lines = proseLines(text)
  const items = []
  const refs = []
  let current = null

  lines.forEach((line, i) => {
    const heading = line.match(/^(#{1,6})\s/)
    if (heading) {
      const level = heading[1].length
      if (current && level <= current.level) current = null
      const def = line.match(HEADING_RE)
      if (def) {
        current = {
          id: def[2],
          type: typeOf(def[2]),
          title: def[3].replace(/^\s*[—–-]\s*/, '').trim(),
          level,
          path,
          line: i + 1,
          fields: { origin: '', status: '', class: '' },
          refs: [],
        }
        items.push(current)
        return
      }
    }

    const field = line.match(FIELD_RE)
    if (current && field) {
      const name = FIELD_NAMES[field[1].toLowerCase()]
      current.fields[name] = [current.fields[name], field[2].trim()].filter(Boolean).join(' ')
    }

    for (const id of idsIn(line)) {
      const ref = { id, path, line: i + 1, from: current?.id ?? null }
      refs.push(ref)
      if (current && id !== current.id) current.refs.push(id)
    }
  })

  return { items, refs }
}

/** Next free ID for a prefix ("F-INT", "P", "DEC"), given the set of existing IDs. */
export function nextId(prefix, existing) {
  const type = prefix.startsWith('F-') ? 'F' : prefix
  if (!TYPES[type]) throw new Error(`Unknown prefix: ${prefix}`)
  if (type === 'F' && !SOURCE_CODES[prefix.slice(2)]) {
    throw new Error(`Unknown source code in ${prefix}. Use: ${Object.keys(SOURCE_CODES).map((c) => `F-${c}`).join(', ')}`)
  }
  let max = 0
  for (const id of existing) {
    if (id.startsWith(prefix + '-')) {
      const n = Number(id.slice(prefix.length + 1))
      if (n > max) max = n
    }
  }
  return `${prefix}-${String(max + 1).padStart(TYPES[type].digits, '0')}`
}
