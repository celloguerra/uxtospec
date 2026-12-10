#!/usr/bin/env node
// Repository text check, no dependencies.
//
// 1. Forbidden terms: names of clients, systems and people that must never
//    enter the public repository. The list is NEVER versioned: it comes from
//    `_private/forbidden-terms.txt` (local, one term per line, `#` comments)
//    and/or the UXTOSPEC_FORBIDDEN_TERMS variable (CI secret, one term per line).
// 2. Project name: only "UXtoSpec" (prose) and "uxtospec" (technical).
//    Variants like "UX to Spec" or "UXtoSPEC" are refused.
//
// Usage:
//   node scripts/check-text.mjs           # all versioned files
//   node scripts/check-text.mjs --staged  # only the files in the commit (pre-commit)

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const staged = process.argv.includes('--staged')

// Historical documents keep the original spelling; this script quotes the variants.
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
  // In --staged mode, reads what goes into the commit, not the working copy.
  const buf = staged
    ? execFileSync('git', ['show', `:${path}`])
    : existsSync(path) ? readFileSync(path) : null
  if (!buf || buf.includes(0)) return null // binary or deleted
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
      problems.push(`${path}: forbidden term in the path`)
    }
  }

  const text = readContent(path)
  if (text === null) continue
  const lower = text.toLowerCase()

  for (const term of terms) {
    const i = lower.indexOf(term.toLowerCase())
    // Does not repeat the term in the output: the CI log may be public.
    if (i !== -1) problems.push(`${path}:${lineOf(text, i)}: forbidden term`)
  }

  if (NAME_CHECK_EXCLUDES.some((p) => path.startsWith(p))) continue

  for (const m of text.matchAll(/\bUX[ -]to[ -]Spec\b/gi)) {
    problems.push(`${path}:${lineOf(text, m.index)}: use "UXtoSpec" instead of "${m[0]}"`)
  }
  for (const m of text.matchAll(/\buxtospec\b/gi)) {
    if (m[0] !== 'UXtoSpec' && m[0] !== 'uxtospec') {
      problems.push(`${path}:${lineOf(text, m.index)}: use "UXtoSpec" or "uxtospec" instead of "${m[0]}"`)
    }
  }
}

if (terms.length === 0) {
  console.warn('Warning: no forbidden terms list (_private/forbidden-terms.txt or UXTOSPEC_FORBIDDEN_TERMS).')
}

if (problems.length > 0) {
  console.error(problems.join('\n'))
  console.error(`\n${problems.length} text problem(s).`)
  process.exit(1)
}
console.log('Text check: ok.')
