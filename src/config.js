// Leitura dos YAML do UXtoSpec (config.yaml, cycle.yaml, source.yaml).
// Eles são planos (chave: valor, listas inline), então um leitor mínimo basta
// e o pacote continua sem dependências.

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
    throw new Error('Esta pasta não tem o UXtoSpec instalado (.uxtospec/config.yaml). Rode "uxtospec install" primeiro.')
  }
  return parseFlatYaml(readFileSync(path, 'utf8'))
}
