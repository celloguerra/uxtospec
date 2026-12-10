// uxtospec import: the only way in for raw material.
//
// - Copies the file to discover/sources/<source>/raw/ (the original stays where it was).
// - Material from a person: renames it to YYYY-MM-DD_<kind>_<code>.<ext>, with no person name,
//   and registers the participant in the local key (.uxtospec/local/participants.csv).
// - Converts PDF, .docx and the like to raw/_converted/, if a converter is available.
// - Links go to raw/links.md, with the access date.
// - Locks raw/ against writes at the end.

import { appendFileSync, copyFileSync, existsSync, readFileSync, statSync } from 'node:fs'
import { basename, extname, join, resolve } from 'node:path'
import { readConfig } from './config.js'
import { writeIfMissing } from './fsutil.js'
import { convert, ensureSource, lock, needsConversion, unlock } from './raw.js'
import { today } from './triage.js'

// Default material kind per source, used in the file name.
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

/** Registers a new person in the local key and returns the code (U-NN or S-NN). */
export function addParticipant(root, { type, name, contact = '', consent = '', discardBy = '' }) {
  if (type !== 'user' && type !== 'stakeholder') throw new Error('Participant type: user or stakeholder.')
  if (!name?.trim()) throw new Error('Give the person\'s name (--name). It stays only in the local key, out of Git.')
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
  if (!source) throw new Error(`Give the source (--source). Sources of this project: ${sources.join(', ')}`)
  if (!sources.includes(source)) {
    throw new Error(`The source "${source}" is not active in this project. Active sources (config.yaml): ${sources.join(', ')}`)
  }
}

/**
 * Imports files into a source's raw/.
 * @returns {Array<[string, string]>} report: [action, relative path]
 */
export function importFiles(root, files, opts) {
  const { source, kind = DEFAULT_KIND[opts.source], date, participant, newParticipant, name, contact, consent, discardBy } = opts
  checkSource(root, source)
  if (!files.length) throw new Error('Give at least one file to import.')
  if (!KIND_RE.test(kind)) throw new Error(`Invalid material kind: "${kind}". Use kebab-case in English (e.g. interview, workshop).`)
  if (date && !DATE_RE.test(date)) throw new Error(`Invalid date: "${date}". Use YYYY-MM-DD.`)
  if (participant && newParticipant) throw new Error('Use --participant (person already registered) or --new-participant (new person), not both.')
  if (newParticipant && newParticipant !== 'user' && newParticipant !== 'stakeholder') {
    throw new Error('Participant type: user or stakeholder.')
  }
  if (newParticipant && !name?.trim()) {
    throw new Error('Give the person\'s name (--name). It stays only in the local key, out of Git.')
  }
  if (participant) {
    const known = readParticipants(root)
    if (!known.includes(participant)) {
      throw new Error(`Participant ${participant} is not in the local key. Registered: ${known.join(', ') || 'none'}. For a new person, use --new-participant user|stakeholder --name "…".`)
    }
  }
  if ((participant || newParticipant) && files.length > 1) {
    throw new Error('Material from a person comes in one file at a time, so each one gets the right code.')
  }
  for (const f of files) {
    if (!existsSync(f) || !statSync(f).isFile()) throw new Error(`File not found: ${f}`)
  }

  const report = []
  const rawDir = join(root, 'discover', 'sources', source, 'raw')
  unlock(rawDir)
  try {
    const { created } = ensureSource(root, source)
    if (created) report.push(['created', `discover/sources/${source}/ (INSTRUCTIONS.md, raw/, processed/)`])

    const code = newParticipant
      ? addParticipant(root, { type: newParticipant, name, contact, consent, discardBy })
      : participant
    if (newParticipant) report.push(['participant registered (local)', code])

    for (const file of files) {
      const ext = extname(file).toLowerCase()
      const day = date ?? statSync(file).mtime.toISOString().slice(0, 10)
      // Without a person, the original name is kept; the check flags it if it carries a name from the key.
      const target = code ? `${day}_${kind}_${code}${ext}` : basename(file)
      const dest = join(rawDir, target)
      if (existsSync(dest)) throw new Error(`discover/sources/${source}/raw/${target} already exists. Nothing was overwritten.`)
      copyFileSync(resolve(file), dest)
      report.push(['imported', `discover/sources/${source}/raw/${target}`])

      if (needsConversion(target)) {
        const conv = convert(rawDir, target)
        if (conv) report.push([`converted (${conv.tool})`, `discover/sources/${source}/raw/_converted/${basename(conv.path)}`])
        else report.push(['no converter', `install markitdown or pandoc to convert ${ext}; the agent reads PDF directly`])
      }
    }
  } finally {
    lock(rawDir)
  }
  return report
}

/** Records links in raw/links.md, one per line, with the access date. */
export function importLinks(root, links, { source, note = '' }) {
  checkSource(root, source)
  if (!links.length) throw new Error('Give at least one link (--link).')
  for (const l of links) {
    if (!/^https?:\/\/\S+$/.test(l)) throw new Error(`Invalid link: ${l}`)
  }
  const rawDir = join(root, 'discover', 'sources', source, 'raw')
  unlock(rawDir)
  const report = []
  try {
    ensureSource(root, source)
    const path = join(rawDir, 'links.md')
    writeIfMissing(path, '# Links\n\nOne link per line, with the access date. Important pages get a .md copy in this raw/, because the web changes.\n\n')
    const lines = links.map((l) => `- ${l} (accessed ${today()})${note ? ` — ${note}` : ''}`).join('\n')
    appendFileSync(path, lines + '\n')
    report.push(['links recorded', `discover/sources/${source}/raw/links.md (${links.length})`])
  } finally {
    lock(rawDir)
  }
  return report
}
