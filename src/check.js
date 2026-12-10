// uxtospec check: a constituição aplicada por máquina.
// Lê os markdown do projeto, monta o índice de IDs e confere a cadeia de rastreabilidade.
// Regras: docs/pt-BR/traceability.md.

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { idsIn, parseMarkdown, SOURCE_CODES, typeOf, TYPES } from './ids.js'

const SKIP_ALWAYS = new Set(['.git', 'node_modules', 'dist', '.vite'])

// TODO(decisão): regra do requisito. O 05 exige P **e** V; o registro de 2026-12-10 propôs P **ou** V.
// Enquanto não há decisão: sem nenhum dos dois é erro; com só um é aviso.
export const REQUIREMENT_RULE = 'p-or-v-with-warning'

function walk(root, dir = root, out = []) {
  for (const name of readdirSync(dir)) {
    if (SKIP_ALWAYS.has(name)) continue
    const path = join(dir, name)
    const rel = relative(root, path).split('\\').join('/')
    if (rel === '.uxtospec/local') continue
    if (statSync(path).isDirectory()) walk(root, path, out)
    else out.push(rel)
  }
  return out
}

const isRawPath = (rel) => /(^|\/)raw\//.test(rel)

/** Lê a chave local de participantes: [{ code, name }]. Nunca sai da máquina. */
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

/** Sem acentos e em minúsculas: "João" e "joao" são o mesmo nome. */
function fold(s) {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/** Casa o nome inteiro, com espaço, hífen, sublinhado ou ponto entre as partes. */
function nameRegex(name) {
  const parts = fold(name).split(/[\s_.-]+/).filter(Boolean).map(escapeRe)
  return new RegExp(`(?<![\\p{L}\\d])${parts.join('[\\s_.-]+')}(?![\\p{L}\\d])`, 'u')
}

/**
 * Roda o check em `root`.
 * @returns {{ errors: object[], warnings: object[], items: Map<string, object[]>, stats: object }}
 */
export function check(root) {
  const errors = []
  const warnings = []
  const err = (path, line, message) => errors.push({ path, line, message })
  const warn = (path, line, message) => warnings.push({ path, line, message })

  const files = walk(root)
  const markdown = files.filter((f) => f.endsWith('.md') && !isRawPath(f) && !f.startsWith('.uxtospec/'))

  const all = new Map() // id → [item, ...]
  const refs = []
  const texts = new Map()

  for (const rel of markdown) {
    const text = readFileSync(join(root, rel), 'utf8')
    texts.set(rel, text)
    const parsed = parseMarkdown(rel, text)

    // Decisões: o ID vem do nome do arquivo (decisions/0007-slug.md → DEC-0007).
    const dec = rel.match(/^decisions\/(\d{4,})-[^/]+\.md$/)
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

  // 1. Unicidade. Exceção: um requisito pode aparecer no spec-delta de um ciclo e na spec canônica.
  for (const [id, defs] of all) {
    if (defs.length < 2) continue
    const canonical = defs.filter((d) => !/^cycles\/[^/]+\/spec-delta\//.test(d.path))
    const allowed = defs[0].type === 'R' && canonical.length <= 1
    if (!allowed) {
      const where = defs.map((d) => `${d.path}:${d.line}`).join(', ')
      err(defs[1].path, defs[1].line, `${id} definido mais de uma vez (${where}). IDs são únicos: renumere o mais novo antes do merge.`)
    }
  }


  const item = (id) => all.get(id)?.[0]
  const deprecated = (id) => /deprecated/i.test(item(id)?.fields.status ?? '')
  const draft = (id) => /^draft\b/i.test(item(id)?.fields.status ?? '')

  // 2. Referências que não existem; e texto corrido (fora de um item) citando achado em draft.
  for (const ref of refs) {
    if (!all.has(ref.id)) err(ref.path, ref.line, `${ref.id} citado, mas não definido em nenhum arquivo.`)
    else if (ref.from === null && !ref.path.startsWith('discover/sources/') && draft(ref.id) && ['F', 'D'].includes(typeOf(ref.id))) {
      warn(ref.path, ref.line, `cita ${ref.id}, ainda em draft (não revisado pelo designer).`)
    }
  }

  // 3. Regras por tipo.
  for (const defs of all.values()) {
    for (const it of defs) {
      const { id, type, path, line, fields } = it
      const originIds = idsIn(fields.origin)
      const cites = (...types) => originIds.filter((o) => types.includes(typeOf(o)))

      if (!TYPES[type].home.test(path)) {
        warn(path, line, `${id} (${TYPES[type].label}) fora do lugar esperado pelo contrato de pastas.`)
      }
      if (type === 'F') {
        const folder = path.match(/^discover\/sources\/([^/]+)\//)?.[1]
        const expected = SOURCE_CODES[id.split('-')[1]]
        if (folder && folder !== expected) warn(path, line, `${id} é de "${expected}", mas está em sources/${folder}/.`)
        if (!fields.origin) err(path, line, `${id} sem linha "Origem:". Todo achado aponta o trecho do material bruto.`)
        else if (!/(^|[\s(`])\S*raw\/\S+/.test(fields.origin) && originIds.length === 0) {
          err(path, line, `${id}: a origem precisa apontar um caminho em raw/ (ou IDs de origem).`)
        }
      }
      if (type === 'D') {
        if (!/^(aligned|gap|conflict|hidden-rule)\b/.test(fields.class)) {
          err(path, line, `${id} sem classe válida. Use "Classe: aligned | gap | conflict | hidden-rule".`)
        }
        if (cites('F').length === 0) warn(path, line, `${id} não cita os achados (F) comparados.`)
      }
      if (type === 'P' && cites('F', 'D').length === 0) {
        err(path, line, `${id} não cita nenhum achado (F) ou divergência (D) na origem. Problema sem evidência vira pergunta (Q).`)
      }
      if (type === 'R') {
        const p = cites('P').length > 0
        const v = cites('V').length > 0
        if (!p && !v) err(path, line, `${id} não cita problema (P) nem achado de validação (V) na origem.`)
        else if (!p || !v) {
          warn(path, line, `${id} cita só ${p ? 'o problema (P)' : 'a validação (V)'}. O critério de saída da especificação pede os dois. TODO(decisão).`)
        }
      }
      if (['HMW', 'V', 'XP', 'FL', 'M', 'PER'].includes(type) && !fields.origin) {
        warn(path, line, `${id} sem linha "Origem:".`)
      }
      if (!deprecated(id)) {
        for (const o of it.refs) {
          if (all.has(o) && deprecated(o)) warn(path, line, `${id} cita ${o}, que está deprecated.`)
          // Achados e divergências só entram na síntese depois da revisão do designer.
          if (all.has(o) && draft(o) && ['F', 'D'].includes(typeOf(o))) {
            warn(path, line, `${id} cita ${o}, ainda em draft (não revisado pelo designer).`)
          }
        }
      }
    }
  }

  // 4. Nomes da chave local de participantes: nunca em caminhos nem no processado.
  const people = loadParticipants(root)
  for (const person of people) {
    const re = nameRegex(person.name)
    for (const rel of files) {
      if (re.test(fold(rel))) err(rel, 0, `caminho contém o nome do participante ${person.code}. Renomeie com o código.`)
    }
    for (const [rel, text] of texts) {
      text.split('\n').forEach((l, i) => {
        if (re.test(fold(l))) err(rel, i + 1, `nome do participante ${person.code} no texto. Troque pelo papel e pelo código.`)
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

/** Matriz de rastreabilidade, gerada: requisito → problema e validação → achados → origem. */
export function matrix(items) {
  const get = (id) => items.get(id)?.[0]
  const rows = ['| Requisito | Problemas | Validação | Achados | Origem dos achados |', '| --- | --- | --- | --- | --- |']
  const reqs = [...items.keys()].filter((id) => id.startsWith('R-')).sort()
  if (reqs.length === 0) return 'Matriz de rastreabilidade: nenhum requisito (R) ainda.'
  for (const r of reqs) {
    const origin = idsIn(get(r).fields.origin)
    const ps = origin.filter((o) => o.startsWith('P-'))
    const vs = origin.filter((o) => o.startsWith('V-'))
    const fs = [...new Set(ps.flatMap((p) => {
      const ids = idsIn(get(p)?.fields.origin ?? '')
      // Divergências levam aos achados que elas comparam.
      return ids.flatMap((o) => (o.startsWith('D-') ? idsIn(get(o)?.fields.origin ?? '').filter((x) => x.startsWith('F-')) : [o]))
    }).filter((o) => o.startsWith('F-')))]
    const sources = fs.map((f) => get(f)?.fields.origin || '?')
    rows.push(`| ${r} | ${ps.join(', ') || '—'} | ${vs.join(', ') || '—'} | ${fs.join(', ') || '—'} | ${sources.join('<br>') || '—'} |`)
  }
  return rows.join('\n')
}
