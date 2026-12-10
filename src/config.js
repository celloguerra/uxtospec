// Reads the UXtoSpec YAML files (config.yaml, cycle.yaml, source.yaml).
// They are flat (key: value, inline lists), so a minimal reader is enough
// and the package stays dependency-free.

import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

export function parseFlatYaml(text) {
  const out = {}
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\s+#.*$/, '').replace(/^#.*$/, '')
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

export function readConfig(root) {
  const path = join(root, '.uxtospec', 'config.yaml')
  if (!existsSync(path)) {
    throw new Error('UXtoSpec is not installed in this folder (.uxtospec/config.yaml). Run "uxtospec install" first.')
  }
  return parseFlatYaml(readFileSync(path, 'utf8'))
}
