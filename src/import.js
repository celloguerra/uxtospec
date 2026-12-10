// uxtospec import: a única porta de entrada do material bruto.
//
// - Copia o arquivo para discover/sources/<fonte>/raw/ (o original fica onde estava).
// - Material de pessoa: renomeia para AAAA-MM-DD_<tipo>_<código>.<ext>, sem nome de pessoa,
//   e registra o participante na chave local (.uxtospec/local/participants.csv).
// - Converte PDF, .docx e afins para raw/_converted/, se houver conversor.
// - Links vão para raw/links.md, com data de acesso.
// - Trava o raw/ contra escrita no fim.

import { appendFileSync, copyFileSync, existsSync, readFileSync, statSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { readConfig } from './config.js'
import { writeIfMissing } from './fsutil.js'
import { convert, ensureSource, lock, needsConversion, unlock } from './raw.js'
import { today } from './triage.js'

// Tipo de material padrão por fonte, usado no nome do arquivo.
const DEFAULT_KIND = {
  interviews: 'interview',
  documentation: 'doc',
  code: 'code',
  'support-tickets': 'tickets',
  'heuristic-evaluation': 'evaluation',
  'usage-data': 'usage',
  constraints: 'constraint',
  reviews: 'reviews',
  competitors: 'competitor',
  'current-solution': 'observation',
}

const PARTICIPANTS_HEADER = 'code,type,name,contact,consent,discard_by'
const KIND_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function participantsPath(root) {
  return join(root, '.uxtospec', 'local', 'participants.csv')
}

export function readParticipants(root) {
  const path = participantsPath(root)
  if (!existsSync(path)) return []
  return readFileSync(path, 'utf8').split(/\r?\n/).slice(1).filter((l) => l.trim()).map((l) => l.split(',')[0].trim())
}

function csvField(v = '') {
  return /[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v
}

/** Registra uma pessoa nova na chave local e devolve o código (U-NN ou S-NN). */
export function addParticipant(root, { type, name, contact = '', consent = '', discardBy = '' }) {
  if (type !== 'user' && type !== 'stakeholder') throw new Error('Tipo de participante: user ou stakeholder.')
  if (!name?.trim()) throw new Error('Informe o nome da pessoa (--name). Ele fica só na chave local, fora do Git.')
  const prefix = type === 'user' ? 'U' : 'S'
  const max = readParticipants(root)
    .filter((c) => c.startsWith(`${prefix}-`))
    .reduce((m, c) => Math.max(m, Number(c.slice(2)) || 0), 0)
  const code = `${prefix}-${String(max + 1).padStart(2, '0')}`
  const path = participantsPath(root)
  writeIfMissing(path, PARTICIPANTS_HEADER + '\n')
  const current = readFileSync(path, 'utf8')
  const row = [code, type, name.trim(), contact, consent, discardBy].map(csvField).join(',')
  appendFileSync(path, (current.endsWith('\n') ? '' : '\n') + row + '\n')
  return code
}

function checkSource(root, source) {
  const { sources = [] } = readConfig(root)
  if (!source) throw new Error(`Informe a fonte (--source). Fontes deste projeto: ${sources.join(', ')}`)
  if (!sources.includes(source)) {
    throw new Error(`A fonte "${source}" não está ativa neste projeto. Fontes ativas (config.yaml): ${sources.join(', ')}`)
  }
}

/**
 * Importa arquivos para o raw/ de uma fonte.
 * @returns {Array<[string, string]>} relatório: [ação, caminho relativo]
 */
export function importFiles(root, files, opts) {
  const { source, kind = DEFAULT_KIND[opts.source], date, participant, newParticipant, name, contact, consent, discardBy } = opts
  checkSource(root, source)
  if (!files.length) throw new Error('Informe ao menos um arquivo para importar.')
  if (!KIND_RE.test(kind)) throw new Error(`Tipo de material inválido: "${kind}". Use kebab-case em inglês (ex.: interview, workshop).`)
  if (date && !DATE_RE.test(date)) throw new Error(`Data inválida: "${date}". Use AAAA-MM-DD.`)
  if (participant && newParticipant) throw new Error('Use --participant (pessoa já registrada) ou --new-participant (pessoa nova), não os dois.')
  if (newParticipant && newParticipant !== 'user' && newParticipant !== 'stakeholder') {
    throw new Error('Tipo de participante: user ou stakeholder.')
  }
  if (newParticipant && !name?.trim()) {
    throw new Error('Informe o nome da pessoa (--name). Ele fica só na chave local, fora do Git.')
  }
  if (participant) {
    const known = readParticipants(root)
    if (!known.includes(participant)) {
      throw new Error(`Participante ${participant} não está na chave local. Registrados: ${known.join(', ') || 'nenhum'}. Para uma pessoa nova, use --new-participant user|stakeholder --name "…".`)
    }
  }
  if ((participant || newParticipant) && files.length > 1) {
    throw new Error('Material de pessoa entra um arquivo por vez, para cada um receber o código certo.')
  }
  for (const f of files) {
    if (!existsSync(f) || !statSync(f).isFile()) throw new Error(`Arquivo não encontrado: ${f}`)
  }

  const report = []
  const rawDir = join(root, 'discover', 'sources', source, 'raw')
  unlock(rawDir)
  try {
    const { created } = ensureSource(root, source)
    if (created) report.push(['criado', `discover/sources/${source}/ (INSTRUCTIONS.md, raw/, processed/)`])

    const code = newParticipant
      ? addParticipant(root, { type: newParticipant, name, contact, consent, discardBy })
      : participant
    if (newParticipant) report.push(['participante registrado (local)', code])

    for (const file of files) {
      const ext = extname(file).toLowerCase()
      const day = date ?? statSync(file).mtime.toISOString().slice(0, 10)
      // Sem pessoa, o nome original é mantido; o check acusa se ele trouxer um nome da chave.
      const target = code ? `${day}_${kind}_${code}${ext}` : basename(file)
      const dest = join(rawDir, target)
      if (existsSync(dest)) throw new Error(`Já existe discover/sources/${source}/raw/${target}. Nada foi sobrescrito.`)
      copyFileSync(resolve(file), dest)
      report.push(['importado', `discover/sources/${source}/raw/${target}`])

      if (needsConversion(target)) {
        const conv = convert(rawDir, target)
        if (conv) report.push([`convertido (${conv.tool})`, `discover/sources/${source}/raw/_converted/${basename(conv.path)}`])
        else report.push(['sem conversor', `instale markitdown ou pandoc para converter ${ext}; o agente lê PDF direto`])
      }
    }
  } finally {
    lock(rawDir)
  }
  return report
}

/** Registra links em raw/links.md, um por linha, com a data de acesso. */
export function importLinks(root, links, { source, note = '' }) {
  checkSource(root, source)
  if (!links.length) throw new Error('Informe ao menos um link (--link).')
  for (const l of links) {
    if (!/^https?:\/\/\S+$/.test(l)) throw new Error(`Link inválido: ${l}`)
  }
  const rawDir = join(root, 'discover', 'sources', source, 'raw')
  unlock(rawDir)
  const report = []
  try {
    ensureSource(root, source)
    const path = join(rawDir, 'links.md')
    writeIfMissing(path, '# Links\n\nUm link por linha, com a data de acesso. Páginas importantes ganham uma cópia em .md neste raw/, porque a web muda.\n\n')
    const lines = links.map((l) => `- ${l} (acesso em ${today()})${note ? ` — ${note}` : ''}`).join('\n')
    appendFileSync(path, lines + '\n')
    report.push(['links registrados', `discover/sources/${source}/raw/links.md (${links.length})`])
  } finally {
    lock(rawDir)
  }
  return report
}
