// Trilhas: quais etapas rodam num ciclo, do cruzamento tipo de projeto × demanda.
//
// TODO(decisão): rascunho da pendência 3 (taxonomia de tamanho de projeto e
// calibração das trilhas), copiado de docs/pt-BR/method.md. Os valores vão
// mudar; a forma (projeto × demanda → etapas) fica.

export const STAGES = ['discover', 'define', 'prototype', 'validate', 'specify']

const ALL = STAGES

const DRAFT = {
  adjustment: {
    site: ['prototype', 'validate'],
    'e-commerce': ['prototype', 'validate'],
    system: ['discover', 'prototype', 'validate'], // descoberta focada
  },
  'new-feature': {
    site: ['define', 'prototype'],
    'e-commerce': ['define', 'prototype', 'validate'],
    system: ALL, // todas as etapas, só na fatia
  },
  'new-product': {
    site: ALL, // leves
    'e-commerce': ALL,
    system: ALL,
  },
  'full-redesign': {
    site: null, // não se aplica
    'e-commerce': ALL,
    system: ALL, // fatiamento obrigatório
  },
}

/**
 * Sugere a trilha de um ciclo.
 * @returns {{ track: 'full' | 'partial', stages: string[] } | null} null quando a combinação não se aplica
 */
export function suggestTrack(projectType, demand) {
  const stages = DRAFT[demand]?.[projectType]
  if (!stages) return null
  return { track: stages.length === STAGES.length ? 'full' : 'partial', stages: [...stages] }
}
