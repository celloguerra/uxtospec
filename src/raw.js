// O raw/ de uma fonte: criação, trava contra escrita (terceira camada) e conversão.
//
// Só a CLI escreve no raw/. Ela destrava, escreve e trava de novo.
// No Windows a trava do sistema operacional é pulada: valem as camadas 1 e 2
// (permissão do agente e hook). TODO(decisão): attrib +R no Windows.

import { spawnSync } from 'node:child_process'
import { chmodSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, extname, join } from 'node:path'
import { ensureKeptDir, writeIfMissing } from './fsutil.js'
import { today } from './triage.js'

export const LOCK_SUPPORTED = process.platform !== 'win32'

const PKG_TEMPLATES = new URL('../core/templates/', import.meta.url)

/** Cria a pasta da fonte (nasce com o material): INSTRUCTIONS.md, raw/ e processed/. */
export function ensureSource(root, source) {
  const dir = join(root, 'discover', 'sources', source)
  const created = !existsSync(dir)
  ensureKeptDir(join(dir, 'raw'))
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

/** Devolve a permissão de escrita ao dono, para a CLI poder escrever. */
export function unlock(rawDir) {
  if (!LOCK_SUPPORTED || !existsSync(rawDir)) return
  chmodSync(rawDir, lstatSync(rawDir).mode | 0o200)
  walkAll(rawDir, (path, st) => chmodSync(path, st.mode | 0o200))
}

/** Tira a permissão de escrita de tudo no raw/, inclusive da própria pasta. */
export function lock(rawDir) {
  if (!LOCK_SUPPORTED || !existsSync(rawDir)) return
  walkAll(rawDir, (path, st) => chmodSync(path, st.mode & ~0o222))
  chmodSync(rawDir, lstatSync(rawDir).mode & ~0o222)
}

const CONVERTIBLE = new Set(['.pdf', '.docx', '.doc', '.pptx', '.xlsx', '.xls', '.odt', '.rtf', '.html', '.htm', '.epub'])

// Ordem de preferência. markitdown lê PDF; pandoc não.
const CONVERTERS = [
  { tool: 'markitdown', args: (input) => [input], accepts: () => true },
  { tool: 'pandoc', args: (input) => [input, '-t', 'gfm'], accepts: (ext) => ext !== '.pdf' && ext !== '.xlsx' && ext !== '.xls' },
]

export function needsConversion(file) {
  return CONVERTIBLE.has(extname(file).toLowerCase())
}

/**
 * Converte um arquivo do raw/ para markdown em raw/_converted/<mesmo-nome>.md.
 * Conversão continua sendo bruto: não é análise nem anonimização.
 * @returns {{ tool: string, path: string } | null} null se nenhum conversor serviu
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
    const header = `<!-- Convertido de ../${file} com ${c.tool} em ${today()}. Continua sendo material bruto: não é análise nem anonimização. -->\n\n`
    writeFileSync(out, header + r.stdout)
    return { tool: c.tool, path: out }
  }
  return null
}
