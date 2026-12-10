// IDs de rastreabilidade do UXtoSpec: tipos, formato, onde nascem e como ler um item.
// Fonte: docs/pt-BR/traceability.md.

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

// Cada tipo: prefixo, mínimo de dígitos e onde o item deve nascer.
export const TYPES = {
  F: { digits: 3, home: /^discover\/sources\/[^/]+\/processed\//, label: 'achado de fonte' },
  D: { digits: 3, home: /^discover\/divergence-map\.md$/, label: 'divergência' },
  H: { digits: 2, home: /^(discover\/discovery-report\.md|cycles\/[^/]+\/discovery\.md)$/, label: 'hipótese' },
  Q: { digits: 2, home: /./, label: 'pergunta em aberto' },
  PER: { digits: 2, home: /^discover\/artifacts\/personas\//, label: 'persona' },
  P: { digits: 2, home: /^define\/problem-statements\.md$/, label: 'problema' },
  XP: { digits: 2, home: /^define\/experience-principles\.md$/, label: 'princípio de experiência' },
  HMW: { digits: 2, home: /^cycles\/[^/]+\/how-might-we\.md$/, label: 'How Might We' },
  M: { digits: 2, home: /^cycles\/[^/]+\/metrics\.md$/, label: 'métrica' },
  FL: { digits: 2, home: /^define\/process-map\//, label: 'fluxo de processo' },
  V: { digits: 3, home: /^cycles\/[^/]+\/validate\/[^/]+\/round-\d+\/findings\.md$/, label: 'achado de validação' },
  R: { digits: 3, home: /^(specify\/[^/]+\/spec\.md|cycles\/[^/]+\/spec-delta\/)/, label: 'requisito' },
  DEC: { digits: 4, home: /^decisions\//, label: 'decisão' },
}

const codes = Object.keys(SOURCE_CODES).join('|')
// Ordem importa: prefixos longos antes dos curtos (PER antes de P, HMW antes de H).
const ID_SOURCE = `(?:F-(?:${codes})-\\d{3,}|PER-\\d{2,}|HMW-\\d{2,}|DEC-\\d{4,}|XP-\\d{2,}|FL-\\d{2,}|D-\\d{3,}|H-\\d{2,}|Q-\\d{2,}|P-\\d{2,}|M-\\d{2,}|V-\\d{3,}|R-\\d{3,})`

/** Encontra IDs num texto. Não casa dentro de palavras (ex.: "COVID-190"). */
export const ID_RE = new RegExp(`(?<![\\w-])${ID_SOURCE}(?![\\w-])`, 'g')

const HEADING_RE = new RegExp(`^(#{1,6})\\s+(${ID_SOURCE})(?![\\w-])(.*)$`)
const FENCE_RE = /^\s*(```|~~~)/

// Campos lidos dos itens. Os nomes aceitam português e inglês.
// TODO(decisão): nome canônico dos campos (hoje "Origem:" nos documentos; a regra de idioma pede inglês para o que é contrato).
const FIELD_RE = /^\s*(?:[-*]\s*)?(?:\*\*)?(Origem|Origin|Status|Classe|Class)(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i
const FIELD_NAMES = { origem: 'origin', origin: 'origin', status: 'status', classe: 'class', class: 'class' }

export function typeOf(id) {
  return id.startsWith('F-') ? 'F' : id.slice(0, id.indexOf('-'))
}

export function idsIn(text) {
  return [...new Set(text.match(ID_RE) ?? [])]
}

/** Remove os blocos de código, que guardam exemplos e não referências reais. */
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
 * Lê um arquivo markdown e devolve os itens definidos (títulos com ID)
 * e as referências a IDs no texto corrido.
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

/** Próximo ID livre de um prefixo ("F-INT", "P", "DEC"), dado o conjunto de IDs existentes. */
export function nextId(prefix, existing) {
  const type = prefix.startsWith('F-') ? 'F' : prefix
  if (!TYPES[type]) throw new Error(`Prefixo desconhecido: ${prefix}`)
  if (type === 'F' && !SOURCE_CODES[prefix.slice(2)]) {
    throw new Error(`Código de fonte desconhecido em ${prefix}. Use: ${Object.keys(SOURCE_CODES).map((c) => `F-${c}`).join(', ')}`)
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
