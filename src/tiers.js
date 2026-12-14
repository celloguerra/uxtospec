// Tiers: how many artifacts a cycle recommends (docs/standard.md#tiers).
// They replace the old tracks: every cycle runs the five stages, and what it skips
// is recorded as a waiver (docs/decisions-2026-12-13.md, #26–#32).
//
// TODO(decision): draft of open item 3 (recommended tier per project type × demand).
// The values may change; the shape (project × demand → tier) stays.

import { TIERS } from './standard.js'

export { TIERS }

const DRAFT = {
  adjustment: { website: 'core', other: 'core', application: 'core' },
  'new-feature': { website: 'core', other: 'extended', application: 'extended' },
  'new-product': { website: 'core', other: 'extended', application: 'complete' },
  'full-redesign': { website: 'extended', other: 'complete', application: 'complete' },
}

/** The tier recommended for a project type and a demand, or null when the combination is unknown. */
export function recommendTier(projectType, demand) {
  // Older configs may say ecommerce: an e-commerce is a website.
  const type = projectType === 'ecommerce' ? 'website' : projectType
  return DRAFT[demand]?.[type] ?? null
}

export const isTier = (t) => TIERS.includes(t)

/** Reads a yes/no value from a flat YAML file. */
export const yes = (v) => /^(true|yes)$/i.test(String(v ?? '').trim())
