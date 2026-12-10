// A source's raw/: creation, write lock (third layer) and conversion.
//
// Only the CLI writes to raw/. It unlocks, writes and locks again.
// On Windows the OS lock is skipped: layers 1 and 2 still apply
// (agent permission and hook). TODO(decision): attrib +R on Windows.

import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { ensureKeptDir, writeIfMissing } from './fsutil.js'
import { today } from './triage.js'

export const LOCK_SUPPORTED = process.platform !== 'win32'

const PKG_TEMPLATES = new URL('../core/templates/', import.meta.url)

/** Creates the source folder (born with the material): INSTRUCTIONS.md, raw/ and processed/. */
export function ensureSource(root, source) {
  const dir = join(root, 'discover', 'sources', source)
  const created = !existsSync(dir)
  mkdirSync(join(dir, 'raw'), { recursive: true }) // out of Git: no .gitkeep (it would block branch switches once locked)
  ensureKeptDir(join(dir, 'processed'))
  const template = readFileSync(new URL('discover/INSTRUCTIONS.md', PKG_TEMPLATES), 'utf8')
  writeIfMissing(join(dir, 'INSTRUCTIONS.md'), template.replaceAll('{{source}}', source))
  return { dir, raw: join(dir, 'raw'), created }
}

function walkAll(dir, visit) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const st = lstatSync(path)
    if (st.isSymbolicLink()) continue
    if (st.isDirectory()) walkAll(path, visit)
    visit(path, st)
  }
}

/** Gives write permission back to the owner, so the CLI can write. */
export function unlock(rawDir) {
  if (!LOCK_SUPPORTED || !existsSync(rawDir)) return
  chmodSync(rawDir, lstatSync(rawDir).mode | 0o200)
  walkAll(rawDir, (path, st) => chmodSync(path, st.mode | 0o200))
}

/** Removes write permission from everything in raw/, including the folder itself. */
export function lock(rawDir) {
  if (!LOCK_SUPPORTED || !existsSync(rawDir)) return
  walkAll(rawDir, (path, st) => chmodSync(path, st.mode & ~0o222))
  chmodSync(rawDir, lstatSync(rawDir).mode & ~0o222)
}

const CONVERTIBLE = new Set(['.pdf', '.docx', '.doc', '.pptx', '.xlsx', '.xls', '.odt', '.rtf', '.html', '.htm', '.epub'])

// Order of preference. markitdown reads PDF; pandoc does not.
const CONVERTERS = [
  { tool: 'markitdown', args: (input) => [input], accepts: () => true },
  { tool: 'pandoc', args: (input) => [input, '-t', 'gfm'], accepts: (ext) => ext !== '.pdf' && ext !== '.xlsx' && ext !== '.xls' },
]

export function needsConversion(file) {
  return CONVERTIBLE.has(extname(file).toLowerCase())
}

/**
 * Converts a file in raw/ to markdown in raw/_converted/<same-name>.md.
 * A conversion is still raw material: it is not analysis or anonymization.
 * @returns {{ tool: string, path: string } | null} null if no converter worked
 */
export function convert(rawDir, file) {
  const ext = extname(file).toLowerCase()
  const input = join(rawDir, file)
  for (const c of CONVERTERS) {
    if (!c.accepts(ext)) continue
    const r = spawnSync(c.tool, c.args(input), { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
    if (r.error || r.status !== 0 || !r.stdout.trim()) continue
    const outDir = join(rawDir, '_converted')
    mkdirSync(outDir, { recursive: true })
    const out = join(outDir, `${basename(file, extname(file))}.md`)
    const header = `<!-- Converted from ../${file} with ${c.tool} on ${today()}. Still raw material: not analysis or anonymization. -->\n\n`
    writeFileSync(out, header + r.stdout)
    return { tool: c.tool, path: out }
  }
  return null
}
