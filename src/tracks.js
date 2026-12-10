// Tracks: which stages run in a cycle, from crossing project type × demand.
//
// TODO(decision): draft of open item 3 (project size taxonomy and
// track calibration), copied from docs/method.md. The values will
// change; the shape (project × demand → stages) stays.

export const STAGES = ['discover', 'define', 'prototype', 'validate', 'specify']

const ALL = STAGES

const DRAFT = {
  adjustment: {
    site: ['prototype', 'validate'],
    'e-commerce': ['prototype', 'validate'],
    system: ['discover', 'prototype', 'validate'], // focused discovery
  },
  'new-feature': {
    site: ['define', 'prototype'],
    'e-commerce': ['define', 'prototype', 'validate'],
    system: ALL, // all stages, only on the slice
  },
  'new-product': {
    site: ALL, // light
    'e-commerce': ALL,
    system: ALL,
  },
  'full-redesign': {
    site: null, // does not apply
    'e-commerce': ALL,
    system: ALL, // slicing required
  },
}

/**
 * Suggests the track of a cycle.
 * @returns {{ track: 'full' | 'partial', stages: string[] } | null} null when the combination does not apply
 */
export function suggestTrack(projectType, demand) {
  const stages = DRAFT[demand]?.[projectType]
  if (!stages) return null
  return { track: stages.length === STAGES.length ? 'full' : 'partial', stages: [...stages] }
}
