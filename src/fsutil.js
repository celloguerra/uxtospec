// Utilitários de arquivo do instalador.

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex')
}

/** Cria o arquivo só se ele não existir. Retorna true se criou. */
export function writeIfMissing(path, content) {
  if (existsSync(path)) return false
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
  return true
}

/** Cria a pasta com um .gitkeep, para ela existir no repositório desde o clone. */
export function ensureKeptDir(path) {
  mkdirSync(path, { recursive: true })
  return writeIfMissing(`${path}/.gitkeep`, '')
}

/**
 * Troca o bloco entre os marcadores pelo conteúdo novo; se não houver bloco,
 * acrescenta no fim. O resto do arquivo não é tocado.
 */
export function replaceBlock(text, body, { start, end }) {
  const block = `${start}\n${body.trim()}\n${end}`
  const i = text.indexOf(start)
  const j = text.indexOf(end)
  if (i !== -1 && j > i) {
    return text.slice(0, i) + block + text.slice(j + end.length)
  }
  if (text === '') return block + '\n'
  return text.replace(/\n*$/, '\n\n') + block + '\n'
}

export function readText(path) {
  return existsSync(path) ? readFileSync(path, 'utf8') : null
}
