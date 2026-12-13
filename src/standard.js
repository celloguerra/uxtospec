// UXtoSpec Universal UX Standard: the 43 artifact types, machine-readable.
// Source of truth: docs/standard.md. test/standard.test.js keeps both in step.

export const KINDS = ['context', 'evidence', 'insight', 'framing', 'solution', 'validation']
export const TIERS = ['core', 'extended', 'complete']

// Brownfield adds these on any tier.
export const BROWNFIELD = ['current-journey', 'system-inventory', 'document-review', 'current-process', 'divergence-map']

// Extended recommends one of the two; Complete recommends both.
export const ALTERNATIVES = [['support-analysis', 'usage-data-report']]

// [type, kind, tier, stage, place, id, aliases, minimum fields]. place and id are null when the type has none yet.
const ROWS = [
  ['project-brief', 'context', 'core', 'discover', 'discover/briefing.md', null, ['kickoff', 'briefing'], ['Goal', 'scope', 'constraints', 'greenfield or brownfield', 'demand type', 'deadline']],
  ['stakeholder-map', 'context', 'extended', 'discover', null, null, ['stakeholder interviews'], ['Roles', 'interests', 'influence', 'decisions they own']],
  ['business-goals', 'context', 'core', 'discover', 'discover/business-goals.md', null, ['value proposition', 'strategy plane'], ['Objectives', 'value proposition', 'business metrics']],
  ['context-of-use', 'context', 'extended', 'discover', null, null, ['ISO context'], ['User groups', 'tasks', 'environment', 'devices', 'constraints']],
  ['system-inventory', 'context', 'complete', 'discover', 'discover/system-inventory.md', null, ['technical analysis'], ['Stack', 'modules', 'data entities', 'integrations', 'known limits']],
  ['competitive-analysis', 'context', 'complete', 'discover', 'discover/sources/competitors/', 'F-CMP', ['benchmark'], ['Products compared', 'criteria', 'strengths', 'gaps']],

  ['research-plan', 'evidence', 'extended', 'discover', null, null, ['protocol'], ['Research questions', 'method', 'participants', 'schedule']],
  ['interview-record', 'evidence', 'core', 'discover', 'discover/sources/interviews/', 'F-INT', ['transcript', 'user conversation'], ['Participant role', 'date', 'method', 'transcript or notes', 'locators']],
  ['field-observation', 'evidence', 'complete', 'discover', null, null, ['contextual inquiry'], ['Setting', 'observed tasks', 'breakdowns', 'artifacts used']],
  ['survey-result', 'evidence', 'complete', 'discover', null, null, ['questionnaire'], ['Questions', 'sample size', 'results']],
  ['usage-data-report', 'evidence', 'extended', 'discover', 'discover/sources/usage-data/', 'F-USE', ['analytics audit'], ['Source', 'period', 'metrics', 'observed patterns']],
  ['support-analysis', 'evidence', 'extended', 'discover', 'discover/sources/support-tickets/', 'F-SUP', ['tickets', 'feedback'], ['Source', 'period', 'categories', 'frequency', 'top pains']],
  ['document-review', 'evidence', 'complete', 'discover', 'discover/sources/documentation/', 'F-DOC', ['manuals', 'help', 'videos'], ['Documents reviewed', 'stated vs actual behavior']],
  ['expert-review', 'evidence', 'core', 'discover', 'discover/sources/heuristic-evaluation/', 'F-HEU', ['heuristic evaluation', 'cognitive walkthrough'], ['Method', 'heuristics or tasks', 'issues with severity and location']],
  ['content-audit', 'evidence', 'complete', 'discover', null, null, ['content inventory'], ['Items', 'owner', 'quality', 'keep / revise / remove']],

  ['synthesis', 'insight', 'extended', 'discover', 'discover/artifacts/affinity-map.md', null, ['affinity diagram', 'empathy map'], ['Themes', 'supporting notes with sources', 'gaps']],
  ['persona', 'insight', 'core', 'discover', 'discover/artifacts/personas/', 'PER', ['user role', 'archetype', 'proto-persona', 'work role'], ['Role', 'goals', 'tasks', 'pains', 'context', 'confidence']],
  ['job', 'insight', 'complete', 'discover', null, 'JOB', ['job to be done', 'job story'], ['Situation', 'motivation', 'desired outcome', 'forces']],
  ['current-journey', 'insight', 'extended', 'discover', 'discover/artifacts/current-journey.md', null, ['journey map (as-is)', 'experience map'], ['Actor', 'stages', 'actions', 'thoughts', 'emotions', 'pain points']],
  ['current-process', 'insight', 'complete', 'discover', null, null, ['work models', 'flow and sequence model'], ['Actors', 'steps', 'handoffs', 'breakdowns']],
  ['service-blueprint', 'insight', 'complete', 'discover', null, null, ['ecosystem map'], ['Customer actions', 'frontstage', 'backstage', 'support processes', 'evidence']],
  ['divergence-map', 'insight', 'complete', 'discover', 'discover/divergence-map.md', 'D', ['triangulation'], ['Claim', 'sources that agree', 'sources that disagree']],
  ['discovery-report', 'insight', 'extended', 'discover', 'discover/discovery-report.md', null, ['research findings report'], ['Key findings', 'prioritized pains', 'gaps', 'hypotheses']],

  ['problem-statement', 'framing', 'core', 'define', 'define/problem-statements.md', 'P', ['point of view'], ['Who', 'problem', 'why it matters', 'evidence']],
  ['opportunity', 'framing', 'complete', 'define', 'cycles/<cycle>/how-might-we.md', 'HMW', ['How Might We'], ['Question', 'problem it addresses']],
  ['hypothesis', 'framing', 'complete', 'discover', 'discover/discovery-report.md', 'H', ['assumption', 'Lean UX hypothesis'], ['We believe', 'for whom', 'outcome', 'how we will know']],
  ['experience-principles', 'framing', 'extended', 'define', 'define/experience-principles.md', 'XP', ['design principles'], ['Principle', 'rationale', 'example']],
  ['success-metrics', 'framing', 'core', 'define', 'cycles/<cycle>/metrics.md', 'M', ['HEART', 'KPIs', 'desired outcomes'], ['Goal', 'signal', 'metric', 'baseline', 'target']],
  ['prioritization', 'framing', 'extended', 'define', 'cycles/<cycle>/prioritization.md', null, ['impact × effort'], ['Items', 'criteria', 'ranking', 'decision']],
  ['requirement', 'framing', 'core', 'specify', 'specify/<capability>/spec.md', 'R', ['user requirement', 'user story', 'use case'], ['Statement', 'actor', 'acceptance criteria', 'priority']],

  ['future-journey', 'solution', 'complete', 'define', 'cycles/<cycle>/future-journey.md', null, ['to-be journey', 'storyboard'], ['Actor', 'stages', 'intended experience', 'changes vs current']],
  ['scenario', 'solution', 'complete', 'define', null, 'SC', ['context scenario', 'key-path scenario'], ['Persona', 'situation', 'steps', 'outcome']],
  ['information-architecture', 'solution', 'extended', 'define', null, null, ['site map', 'navigation', 'card sort result'], ['Hierarchy', 'labels', 'navigation model']],
  ['user-flow', 'solution', 'core', 'define', 'define/user-flows/', 'UF', ['task flow', 'flowchart'], ['Entry point', 'steps', 'decisions', 'exit points']],
  ['process-map', 'solution', 'extended', 'define', 'define/process-map/', 'FL', ['to-be process', 'business rules'], ['Steps', 'rules', 'states', 'transitions', 'exceptions']],
  ['prototype', 'solution', 'core', 'prototype', 'prototype/app/', null, ['wireframe', 'mockup', 'interactive prototype'], ['Slice', 'screens or routes', 'states covered', 'link or path']],
  ['design-system', 'solution', 'complete', 'prototype', 'prototype/app/src/design-system/', null, ['style guide', 'tokens'], ['Tokens', 'components', 'usage rules']],
  ['content-spec', 'solution', 'core', 'specify', 'specify/<capability>/content-spec.md', null, ['microcopy', 'UX writing'], ['Screen or component', 'text', 'tone', 'variants', 'errors']],
  ['accessibility-requirements', 'solution', 'extended', 'specify', null, null, ['WCAG'], ['Level target', 'criteria', 'component-specific rules']],
  ['behavior-spec', 'solution', 'extended', 'specify', 'specify/<capability>/behavior-record.md', null, ['functional spec', 'form and behavior'], ['Element', 'trigger', 'behavior', 'states', 'edge cases', 'data']],

  ['test-plan', 'validation', 'extended', 'validate', 'cycles/<cycle>/validate/<slice>/round-NN/test-protocol.md', null, ['usability test script'], ['Research questions', 'tasks', 'participants', 'protocol (for example think-aloud)']],
  ['test-session', 'validation', 'extended', 'validate', 'cycles/<cycle>/validate/<slice>/round-NN/sessions/processed/', null, ['session notes', 'recording'], ['Participant role', 'tasks', 'observations', 'quotes', 'locators']],
  ['test-report', 'validation', 'core', 'validate', 'cycles/<cycle>/validate/<slice>/round-NN/findings.md', 'V', ['usability report'], ['Findings', 'severity', 'metrics (task success, SUS)', 'decision: approve, revise, retest']],
]

// What a gap risks, in words (docs/standard.md#risk-of-a-gap).
export const RISKS = {
  'project-brief': 'No agreed goal and scope: the work can drift, and nothing says what is out.',
  'business-goals': 'Nothing ties the work to what the business needs: priorities rest on opinion.',
  'interview-record': "Fewer than 3 people heard: a pain may be one person's view, not a pattern.",
  'expert-review': 'Known usability problems of the current interface, or of the competitors, may be carried into the new one.',
  'persona': 'The solution is designed for nobody in particular: flows and copy may fit no real user.',
  'problem-statement': 'Requirements cannot point to a problem: the spec says what, never why.',
  'requirement': 'The dev team gets no testable behavior to build from.',
  'success-metrics': 'No way to tell, after release, whether the change worked.',
  'user-flow': 'Screens come before the path is agreed: steps, decisions and exits may be missing.',
  'prototype': 'Nothing for users to try: validation and the spec rest on descriptions.',
  'content-spec': 'Interface copy is left to whoever builds it: wording may be inconsistent or unclear.',
  'test-report': 'Nothing was tested with users: requirements reach no validation.',
}
export const GENERIC_RISK = 'Decisions in this area rest on assumptions, not on evidence.'

export const riskOf = (type) => RISKS[type] ?? GENERIC_RISK

/** The 43 artifact types, in the order of docs/standard.md. */
export const ARTIFACT_TYPES = ROWS.map(([type, kind, tier, stage, place, id, aliases, minimum]) => ({ type, kind, tier, stage, place, id, aliases, minimum }))

/**
 * Types a tier recommends, with the brownfield modifier. For a pair of alternatives,
 * Extended recommends either one: both are listed, and the pair is in `alternatives`.
 */
export function recommended(tier, { brownfield = false } = {}) {
  const upTo = TIERS.slice(0, TIERS.indexOf(tier) + 1)
  if (!upTo.length) throw new Error(`Unknown tier: ${tier}. Use: ${TIERS.join(', ')}`)
  const types = ARTIFACT_TYPES.filter((t) => upTo.includes(t.tier) || (brownfield && BROWNFIELD.includes(t.type))).map((t) => t.type)
  const alternatives = tier === 'extended' ? ALTERNATIVES : []
  return { types, alternatives }
}
