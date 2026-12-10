// Triagem do UXtoSpec: as perguntas do setup (projeto) e do primeiro ciclo (demanda).
// Cada pergunta tem um nome de flag, para a triagem também rodar sem interação.

import { suggestTrack } from './tracks.js'

export const QUESTIONS = [
  {
    key: 'terrain',
    text: 'Terreno: já existe um sistema?',
    options: [
      { value: 'brownfield', label: 'Brownfield: existe um sistema, e o trabalho parte dele' },
      { value: 'greenfield', label: 'Greenfield: o produto ainda não existe' },
    ],
  },
  {
    key: 'scope',
    text: 'Escopo do projeto',
    // TODO(decisão): escopo no projeto ou no ciclo (sobrepõe-se ao tipo de demanda).
    options: [
      { value: 'system', label: 'Sistema inteiro' },
      { value: 'feature', label: 'Uma feature' },
    ],
  },
  {
    key: 'projectType',
    text: 'Tipo de projeto',
    // TODO(decisão): taxonomia de tamanho de projeto (pendência 3).
    options: [
      { value: 'site', label: 'Site ou vitrine' },
      { value: 'e-commerce', label: 'E-commerce' },
      { value: 'system', label: 'Sistema (aplicação com processos, perfis e regras)' },
    ],
  },
  {
    key: 'target',
    text: 'Destino da spec: quem vai consumir a especificação?',
    options: [
      { value: 'dev-team', label: 'Time de dev sem método de SDD (spec em markdown + protótipo publicado)' },
      { value: 'openspec', label: 'OpenSpec (adaptador ainda não disponível)' },
      { value: 'spec-kit', label: 'Spec Kit (adaptador ainda não disponível)' },
      { value: 'bmad', label: 'BMAD (adaptador ainda não disponível)' },
      { value: 'vibe-coding', label: 'Lovable ou outra ferramenta de vibe coding (adaptador ainda não disponível)' },
    ],
  },
  {
    key: 'demand',
    text: 'Primeiro ciclo: qual é a demanda?',
    options: [
      { value: 'adjustment', label: 'Ajuste' },
      { value: 'new-feature', label: 'Nova funcionalidade' },
      { value: 'new-product', label: 'Produto ou módulo novo' },
      { value: 'full-redesign', label: 'Redesenho completo' },
    ],
  },
]

export const SOURCES = {
  brownfield: ['code', 'documentation', 'interviews', 'support-tickets', 'heuristic-evaluation', 'usage-data'],
  greenfield: ['interviews', 'documentation', 'constraints', 'reviews', 'competitors', 'current-solution'],
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function isSlug(s) {
  return SLUG.test(s)
}

export function today() {
  return new Date().toISOString().slice(0, 10)
}

export function defaultCycleSlug(demand, date = today()) {
  return `${date}-${demand}`
}

/**
 * Confere as respostas e completa o que deriva delas.
 * Lança Error com mensagem em português quando algo não fecha.
 */
export function resolveAnswers(answers) {
  for (const q of QUESTIONS) {
    const valid = q.options.map((o) => o.value)
    if (!valid.includes(answers[q.key])) {
      throw new Error(`Resposta inválida para "${q.text}": ${answers[q.key] ?? '(vazia)'}. Opções: ${valid.join(', ')}`)
    }
  }

  // No greenfield, o primeiro ciclo é sempre produto novo.
  if (answers.terrain === 'greenfield' && answers.demand !== 'new-product') {
    throw new Error('No greenfield, o primeiro ciclo é sempre "new-product" (produto novo).')
  }

  const suggestion = suggestTrack(answers.projectType, answers.demand)
  if (!suggestion) {
    throw new Error(`A demanda "${answers.demand}" não se aplica a um projeto do tipo "${answers.projectType}".`)
  }

  const cycle = answers.cycle ?? defaultCycleSlug(answers.demand)
  if (!isSlug(cycle)) {
    throw new Error(`Slug de ciclo inválido: "${cycle}". Use minúsculas, números e hífens, em inglês (ex.: ${defaultCycleSlug(answers.demand)}).`)
  }

  return {
    ...answers,
    cycle,
    sources: SOURCES[answers.terrain],
    track: suggestion.track,
    stages: suggestion.stages,
  }
}
