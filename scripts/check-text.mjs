#!/usr/bin/env node
// Checagem de texto do repositório, sem dependências.
//
// 1. Termos proibidos: nomes de clientes, sistemas e pessoas que nunca podem
//    entrar no repositório público. A lista NUNCA é versionada: vem de
//    `_private/forbidden-terms.txt` (local, um termo por linha, `#` comenta)
//    e/ou da variável UXTOSPEC_FORBIDDEN_TERMS (secret da CI, um termo por linha).
// 2. Nome do projeto: só "UXtoSpec" (prosa) e "uxtospec" (técnico).
//    Variantes como "UX to Spec" ou "UXtoSPEC" são recusadas.
//
// Uso:
//   node scripts/check-text.mjs           # todos os arquivos versionados
//   node scripts/check-text.mjs --staged  # só os arquivos do commit (pre-commit)

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const staged = process.argv.includes('--staged')

// Documentos históricos mantêm a grafia original; este script cita as variantes.
const NAME_CHECK_EXCLUDES = ['docs/reference/', 'scripts/check-text.mjs']

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8' })
}

function listFiles() {
  const out = staged
    ? git(['diff', '--cached', '--name-only', '--diff-filter=ACMR'])
    : git(['ls-files'])
  return out.split('\n').filter(Boolean)
}

function readContent(path) {
  // No modo --staged, lê o que vai para o commit, não a cópia de trabalho.
  const buf = staged
    ? execFileSync('git', ['show', `:${path}`])
    : existsSync(path) ? readFileSync(path) : null
  if (!buf || buf.includes(0)) return null // binário ou removido
  return buf.toString('utf8')
}

function loadForbiddenTerms() {
  const lines = []
  const local = '_private/forbidden-terms.txt'
  if (existsSync(local)) lines.push(...readFileSync(local, 'utf8').split('\n'))
  if (process.env.UXTOSPEC_FORBIDDEN_TERMS) {
    lines.push(...process.env.UXTOSPEC_FORBIDDEN_TERMS.split('\n'))
  }
  return [...new Set(lines.map((l) => l.trim()).filter((l) => l && !l.startsWith('#')))]
}

function lineOf(text, index) {
  return text.slice(0, index).split('\n').length
}

const terms = loadForbiddenTerms()
const problems = []

for (const path of listFiles()) {
  const lowerPath = path.toLowerCase()
  for (const term of terms) {
    if (lowerPath.includes(term.toLowerCase())) {
      problems.push(`${path}: termo proibido no caminho`)
    }
  }

  const text = readContent(path)
  if (text === null) continue
  const lower = text.toLowerCase()

  for (const term of terms) {
    const i = lower.indexOf(term.toLowerCase())
    // Não repete o termo na saída: o log da CI pode ser público.
    if (i !== -1) problems.push(`${path}:${lineOf(text, i)}: termo proibido`)
  }

  if (NAME_CHECK_EXCLUDES.some((p) => path.startsWith(p))) continue

  for (const m of text.matchAll(/\bUX[ -]to[ -]Spec\b/gi)) {
    problems.push(`${path}:${lineOf(text, m.index)}: use "UXtoSpec" em vez de "${m[0]}"`)
  }
  for (const m of text.matchAll(/\buxtospec\b/gi)) {
    if (m[0] !== 'UXtoSpec' && m[0] !== 'uxtospec') {
      problems.push(`${path}:${lineOf(text, m.index)}: use "UXtoSpec" ou "uxtospec" em vez de "${m[0]}"`)
    }
  }
}

if (terms.length === 0) {
  console.warn('Aviso: nenhuma lista de termos proibidos (_private/forbidden-terms.txt ou UXTOSPEC_FORBIDDEN_TERMS).')
}

if (problems.length > 0) {
  console.error(problems.join('\n'))
  console.error(`\n${problems.length} problema(s) de texto.`)
  process.exit(1)
}
console.log('Checagem de texto: ok.')
