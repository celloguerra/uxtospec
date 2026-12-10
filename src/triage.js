// UXtoSpec triage: the setup questions (project) and the first cycle questions (demand).
// Each question has a flag name, so the triage can also run without interaction.

import { suggestTrack } from './tracks.js'

export const QUESTIONS = [
  {
    key: 'terrain',
    text: 'Terrain: is there an existing system?',
    options: [
      { value: 'brownfield', label: 'Brownfield: a system exists, and the work starts from it' },
      { value: 'greenfield', label: 'Greenfield: the product does not exist yet' },
    ],
  },
  {
    key: 'scope',
    text: 'Project scope',
    // TODO(decision): scope on the project or on the cycle (overlaps with the demand type).
    options: [
      { value: 'system', label: 'Whole system' },
      { value: 'feature', label: 'One feature' },
    ],
  },
  {
    key: 'projectType',
    text: 'Project type',
    // TODO(decision): project size taxonomy (open item 3).
    options: [
      { value: 'site', label: 'Website or showcase' },
      { value: 'e-commerce', label: 'E-commerce' },
      { value: 'system', label: 'System (application with processes, roles and rules)' },
    ],
  },
  {
    key: 'target',
    text: 'Spec target: who will consume the specification?',
    options: [
      { value: 'dev-team', label: 'Dev team without an SDD method (markdown spec + published prototype)' },
      { value: 'openspec', label: 'OpenSpec (adapter not available yet)' },
      { value: 'spec-kit', label: 'Spec Kit (adapter not available yet)' },
      { value: 'bmad', label: 'BMAD (adapter not available yet)' },
      { value: 'vibe-coding', label: 'Lovable or another vibe coding tool (adapter not available yet)' },
    ],
  },
  {
    key: 'demand',
    text: 'First cycle: what is the demand?',
    options: [
      { value: 'adjustment', label: 'Adjustment' },
      { value: 'new-feature', label: 'New feature' },
      { value: 'new-product', label: 'New product or module' },
      { value: 'full-redesign', label: 'Full redesign' },
    ],
  },
]

export const SOURCES = {
  brownfield: ['code', 'documentation', 'interviews', 'support-tickets', 'heuristic-evaluation', 'usage-data'],
  greenfield: ['interviews', 'documentation', 'constraints', 'reviews', 'competitors', 'current-solution'],
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/
const LANGUAGE = /^[a-z]{2}(-[A-Z]{2})?$/

export function isSlug(s) {
  return SLUG.test(s)
}

/** Simple BCP 47 tag: "en", "pt-BR". */
export function isLanguage(s) {
  return LANGUAGE.test(s)
}

/** Default content language, from the environment: LC_ALL or LANG starting with "pt" → pt-BR, otherwise en. */
export function defaultLanguage(env = process.env) {
  const locale = env.LC_ALL || env.LANG || ''
  return /^pt/i.test(locale) ? 'pt-BR' : 'en'
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function defaultCycleSlug(demand, date = today()) {
  return `${date}-${demand}`
}

/**
 * Checks the answers and fills in what derives from them.
 * Throws an Error with a readable message when something does not fit.
 */
export function resolveAnswers(answers) {
  for (const q of QUESTIONS) {
    const valid = q.options.map((o) => o.value)
    if (!valid.includes(answers[q.key])) {
      throw new Error(`Invalid answer for "${q.text}": ${answers[q.key] ?? '(empty)'}. Options: ${valid.join(', ')}`)
    }
  }

  // In greenfield, the first cycle is always a new product.
  if (answers.terrain === 'greenfield' && answers.demand !== 'new-product') {
    throw new Error('In greenfield, the first cycle is always "new-product".')
  }

  const suggestion = suggestTrack(answers.projectType, answers.demand)
  if (!suggestion) {
    throw new Error(`The demand "${answers.demand}" does not apply to a project of type "${answers.projectType}".`)
  }

  const cycle = answers.cycle ?? defaultCycleSlug(answers.demand)
  if (!isSlug(cycle)) {
    throw new Error(`Invalid cycle slug: "${cycle}". Use lowercase letters, digits and hyphens, in English (e.g. ${defaultCycleSlug(answers.demand)}).`)
  }

  const language = answers.language ?? defaultLanguage()
  if (!isLanguage(language)) {
    throw new Error(`Invalid content language: "${language}". Use a language tag like en or pt-BR.`)
  }

  return {
    ...answers,
    cycle,
    language,
    sources: SOURCES[answers.terrain],
    track: suggestion.track,
    stages: suggestion.stages,
  }
}
