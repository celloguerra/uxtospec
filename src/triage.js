// UXtoSpec triage: the setup questions, about the project only.
// Cycles are opened later, inside Claude Code, by the /uxtospec router (uxtospec cycle new).
// Each question has a flag, so the triage can also run without interaction (--yes).
// Copy and logic: docs/installer-flow.md.

import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { recommendTier } from './tiers.js'

export const QUESTIONS = [
  {
    key: 'terrain',
    flag: 'terrain',
    text: 'What are you working on?',
    options: [
      { value: 'brownfield', label: 'An existing system', hint: 'brownfield' },
      { value: 'greenfield', label: 'A new product from scratch', hint: 'greenfield' },
    ],
  },
  {
    key: 'scope',
    flag: 'scope',
    text: 'How much of the system is this project about?',
    // Greenfield skips it: the whole product is new.
    // Decided (#42): greenfield has no scope question; the tier says how deep the work goes.
    when: (a) => a.terrain === 'brownfield',
    skipped: 'whole',
    options: [
      { value: 'whole', label: 'The whole system' },
      { value: 'part', label: 'One part of it (a module or a flow)' },
    ],
  },
  {
    key: 'projectType',
    flag: 'type',
    text: 'What kind of product is it?',
    // Definitions: docs/installer-flow.md#q3--project-type. A context, not a separate process.
    // TODO(decision): size calibration (the recommended tier per type, src/tiers.js).
    default: (a) => (a.terrain === 'greenfield' ? 'website' : 'application'),
    options: [
      { value: 'application', label: 'Application', hint: 'ERP, SaaS, CRM, internal and multi-module platforms' },
      { value: 'website', label: 'Website', hint: 'corporate, landing pages, blogs, content, e-commerce' },
      { value: 'other', label: 'Other', hint: 'plugins, extensions, automations, scripts, API services' },
    ],
  },
  {
    key: 'tier',
    flag: 'tier',
    text: 'How thorough should the UX work be? (each cycle can change it)',
    // The project's default tier: the one recommended for a new product of this type.
    default: (a) => recommendTier(a.projectType, 'new-product') ?? 'extended',
    options: [
      { value: 'core', label: 'Core: 12 artifacts', hint: 'the minimum for a quality result: sites, small products' },
      { value: 'extended', label: 'Extended: 27 artifacts', hint: 'new features, modules, online stores' },
      { value: 'complete', label: 'Complete: 43 artifacts', hint: 'whole systems, redesigns' },
    ],
  },
  {
    key: 'specTarget',
    flag: 'target',
    text: 'Who will build from the specification?',
    options: [
      { value: 'dev-team', label: 'A dev team (no SDD method)', hint: 'Markdown spec + published prototype' },
      { value: 'lovable', label: 'Lovable', disabled: true },
      { value: 'openspec', label: 'OpenSpec', disabled: true },
      { value: 'spec-kit', label: 'Spec Kit', disabled: true },
      { value: 'bmad', label: 'BMAD', disabled: true },
    ],
  },
]

export const LANGUAGES = [
  { value: 'pt-BR', label: 'Português (Brasil)' },
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Español' },
  { value: 'other', label: 'Other…' },
]

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function isSlug(s) {
  return SLUG.test(s)
}

/** A valid BCP 47 tag, canonicalized ("PT-br" → "pt-BR"), or null. */
export function canonicalLanguage(tag) {
  try {
    const [canonical] = Intl.getCanonicalLocales(tag)
    return canonical ?? null
  } catch {
    return null
  }
}

export const isLanguage = (s) => canonicalLanguage(s) !== null

/**
 * Default content language, from the system locale (LC_ALL / LANG, then Intl).
 * Portuguese → pt-BR, Spanish → es, anything else → en.
 */
export function defaultLanguage(env = process.env, intlLocale = Intl.DateTimeFormat().resolvedOptions().locale) {
  const fromEnv = (env.LC_ALL || env.LANG || '').replace(/[.@].*$/, '').replace('_', '-')
  // Node takes its locale from the environment; an explicit environment wins when they disagree.
  const locale = fromEnv && fromEnv !== 'C' && fromEnv !== 'POSIX' ? fromEnv : intlLocale || ''
  if (/^pt\b/i.test(locale)) return 'pt-BR'
  if (/^es\b/i.test(locale)) return 'es'
  return 'en'
}

/**
 * Maps a language name typed by the person ("German", "Deutsch", "de-AT") to a BCP 47 tag, or null.
 * Names are matched in English and in the language itself, through Intl: no list to maintain.
 */
export function languageFromName(input) {
  const text = input.trim()
  if (!text) return null
  const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const english = new Intl.DisplayNames(['en'], { type: 'language', fallback: 'none' })
  if (/^[A-Za-z]{2,3}([-_][A-Za-z0-9]{2,8})*$/.test(text)) {
    const tag = canonicalLanguage(text.replace(/_/g, '-'))
    if (tag && english.of(tag.split('-')[0])) return tag
  }
  const wanted = fold(text)
  const letters = 'abcdefghijklmnopqrstuvwxyz'
  for (const a of letters) {
    for (const b of letters) {
      const code = a + b
      const name = english.of(code)
      if (!name) continue
      let native
      try {
        native = new Intl.DisplayNames([code], { type: 'language', fallback: 'none' }).of(code)
      } catch {
        native = undefined
      }
      if (fold(name) === wanted || (native && fold(native) === wanted)) return code
    }
  }
  return null
}

/** Label of a language tag for the summary: "Português (Brasil)", "Deutsch". */
export function languageLabel(tag) {
  const known = LANGUAGES.find((l) => l.value === tag)
  if (known) return known.label
  try {
    const name = new Intl.DisplayNames([tag], { type: 'language' }).of(tag)
    return name.charAt(0).toUpperCase() + name.slice(1)
  } catch {
    return tag
  }
}

/** The folder already has source code: shown as a hint next to "An existing system". */
export function hasCode(root) {
  const markers = ['package.json', 'src', 'pyproject.toml', 'requirements.txt', 'go.mod', 'Cargo.toml', 'pom.xml', 'build.gradle', 'composer.json', 'Gemfile']
  if (markers.some((m) => existsSync(join(root, m)))) return true
  if (!existsSync(join(root, '.git'))) return false
  return spawnSync('git', ['rev-parse', '--verify', '--quiet', 'HEAD'], { cwd: root }).status === 0
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

/** Older configs and flags may say ecommerce: an e-commerce is a website. */
export const projectType = (value) => (value === 'ecommerce' ? 'website' : value)

/** The default answer of a question, given the earlier answers. */
export function defaultFor(q, answers) {
  return q.default?.(answers) ?? q.options.find((o) => !o.disabled).value
}

/**
 * Checks the answers and fills in what derives from them.
 * Throws an Error with a readable message when something does not fit.
 */
export function resolveAnswers(answers) {
  const out = { ...answers }
  out.projectType = projectType(out.projectType)
  out.tier ??= defaultFor(QUESTIONS.find((q) => q.key === 'tier'), out)
  for (const q of QUESTIONS) {
    if (q.when && !q.when(out)) {
      out[q.key] = q.skipped
      continue
    }
    const option = q.options.find((o) => o.value === out[q.key])
    if (!option) {
      const valid = q.options.filter((o) => !o.disabled).map((o) => o.value)
      throw new Error(`Invalid answer for "${q.text}": ${out[q.key] ?? '(empty)'}. Options: ${valid.join(', ')}`)
    }
    if (option.disabled) throw new Error(`${option.label} is coming soon: it can't be chosen yet.`)
  }

  if (out.scope === 'part') {
    out.scopeFocus = (out.scopeFocus ?? '').trim()
    if (!out.scopeFocus) throw new Error('Say which part of the system (--focus "checkout").')
  } else {
    out.scopeFocus = null
  }

  const language = canonicalLanguage(out.language ?? defaultLanguage())
  if (!language) throw new Error(`Invalid content language: "${out.language}". Use a language tag like en, pt-BR or de.`)
  out.language = language
  return out
}
