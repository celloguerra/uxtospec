// File utilities for the installer.

import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export function sha256(content) {
  return createHash('sha256').update(content).digest('hex')
}

/** Creates the file only if it does not exist. Returns true if it created it. */
export function writeIfMissing(path, content) {
  if (existsSync(path)) return false
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content)
  return true
}

/** Creates the folder with a .gitkeep, so it exists in the repository from the clone on. */
export function ensureKeptDir(path) {
  mkdirSync(path, { recursive: true })
  return writeIfMissing(`${path}/.gitkeep`, '')
}

/**
 * Replaces the block between the markers with the new content; if there is no block,
 * appends it at the end. The rest of the file is not touched.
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
