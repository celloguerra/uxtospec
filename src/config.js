// Reads the UXtoSpec YAML files (config.yaml, cycle.yaml, source.yaml).
// They are flat (key: value, inline lists), so a minimal reader is enough
// and the package stays dependency-free.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export function parseFlatYaml(text) {
  const out = {}
  for (const raw of text.split(/\r?\n/)) {
    if (/^\s*#/.test(raw)) continue
    // A double-quoted value is read whole (it may hold " #"); otherwise a trailing comment is dropped.
    const quoted = raw.match(/^([A-Za-z_][\w-]*):\s*("(?:[^"\\]|\\.)*")/)
    if (quoted) {
      out[quoted[1]] = JSON.parse(quoted[2])
      continue
    }
    const line = raw.replace(/\s+#.*$/, '')
    const m = line.match(/^([A-Za-z_][\w-]*):\s*(.*)$/)
    if (!m) continue
    const value = m[2].trim()
    if (value.startsWith('[') && value.endsWith(']')) {
      out[m[1]] = value.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean)
    } else {
      out[m[1]] = value.replace(/^["']|["']$/g, '')
    }
  }
  return out
}

/** The project's own work lives in uxtospec/; .uxtospec/ holds the managed method. */
export const WORK = 'uxtospec'
export const work = (root) => join(root, WORK)

/** Discovery sources turned on by the terrain. */
export const SOURCES = {
  brownfield: ['code', 'documentation', 'interviews', 'support-tickets', 'heuristic-evaluation', 'usage-data'],
  greenfield: ['interviews', 'documentation', 'constraints', 'reviews', 'competitors', 'current-solution'],
}

/** A project laid out by UXtoSpec 0.4 or earlier (.uxtospec/config.yaml, work at the root). */
export const isLegacy = (root) => existsSync(join(root, '.uxtospec', 'config.yaml')) && !existsSync(join(work(root), 'config.yaml'))

export function readConfig(root) {
  const path = join(work(root), 'config.yaml')
  if (!existsSync(path)) {
    if (isLegacy(root)) throw new Error('This project uses the layout of UXtoSpec 0.4. Run "npx uxtospec" to move it into uxtospec/.')
    throw new Error('UXtoSpec is not set up in this folder (uxtospec/config.yaml). Run "npx uxtospec" first.')
  }
  const config = parseFlatYaml(readFileSync(path, 'utf8'))
  return { ...config, sources: SOURCES[config.terrain] ?? [] }
}
