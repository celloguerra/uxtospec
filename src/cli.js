// CLI do UXtoSpec.

import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { install, isInstalled, VERSION } from './install.js'
import { createPrompter } from './prompt.js'
import { defaultCycleSlug, isSlug, QUESTIONS, resolveAnswers } from './triage.js'

const HELP = `uxtospec ${VERSION}: do processo de UX à especificação rastreável

Uso:
  npx uxtospec install [opções]

Opções do install:
  --dir <pasta>            pasta do projeto (padrão: a pasta atual)
  --terrain <valor>        brownfield | greenfield
  --scope <valor>          system | feature
  --project-type <valor>   site | e-commerce | system
  --target <valor>         dev-team | openspec | spec-kit | bmad | vibe-coding
  --demand <valor>         adjustment | new-feature | new-product | full-redesign
  --cycle <slug>           slug do primeiro ciclo (padrão: <data>-<demanda>)
  --yes                    não perguntar nada: usa as flags e, onde faltar, o padrão

  -h, --help               esta ajuda
  -v, --version            versão
`

const FLAG_FOR = { terrain: 'terrain', scope: 'scope', projectType: 'project-type', target: 'target', demand: 'demand' }

async function triage(flags) {
  const given = {}
  for (const [key, flag] of Object.entries(FLAG_FOR)) if (flags[flag]) given[key] = flags[flag]
  if (flags.cycle) given.cycle = flags.cycle

  if (flags.yes) {
    const answers = {}
    for (const q of QUESTIONS) answers[q.key] = given[q.key] ?? q.options[0].value
    // No greenfield, o primeiro ciclo é sempre produto novo.
    if (answers.terrain === 'greenfield' && !given.demand) answers.demand = 'new-product'
    answers.cycle = given.cycle
    return resolveAnswers(answers)
  }

  if (!process.stdin.isTTY) {
    throw new Error('Sem terminal interativo. Passe as respostas por flags e use --yes (veja --help).')
  }

  const p = createPrompter()
  try {
    console.log('Triagem do UXtoSpec. Enter aceita o padrão.')
    const answers = { ...given }
    for (const q of QUESTIONS) {
      if (answers[q.key]) continue
      if (q.key === 'demand' && answers.terrain === 'greenfield') {
        answers.demand = 'new-product'
        console.log('\nNo greenfield, o primeiro ciclo é sempre "produto novo".')
        continue
      }
      answers[q.key] = await p.choose(q.text, q.options)
    }
    answers.cycle ??= await p.ask(
      'Slug do primeiro ciclo (inglês, kebab-case)',
      defaultCycleSlug(answers.demand),
      (v) => (isSlug(v) ? null : 'Use minúsculas, números e hífens (ex.: 2026-12-10-orders-redesign).'),
    )

    const resolved = resolveAnswers(answers)
    console.log(`\nTrilha sugerida: ${resolved.track} (${resolved.stages.join(' → ')})`)
    console.log(`Fontes: ${resolved.sources.join(', ')}`)
    if (!(await p.confirm('Criar a estrutura com essas respostas?'))) {
      console.log('Nada foi criado.')
      return null
    }
    return resolved
  } finally {
    p.close()
  }
}

async function runInstall(flags) {
  const root = resolve(flags.dir ?? process.cwd())
  let answers = null

  if (isInstalled(root)) {
    console.log('UXtoSpec já instalado aqui: atualizando os arquivos do método. config.yaml e ciclos não são tocados.')
  } else {
    answers = await triage(flags)
    if (!answers) return 0
  }

  const report = install({ root, answers })
  console.log('')
  if (report.length === 0) console.log('Nada a fazer: tudo já está em dia.')
  for (const [action, path] of report) console.log(`  ${action.padEnd(30)} ${path}`)

  if (answers) {
    if (answers.target !== 'dev-team') {
      console.log(`\nAviso: o adaptador "${answers.target}" ainda não existe. A spec canônica em markdown é gerada normalmente; a conversão vem depois.`)
    }
    console.log(`
Pronto. Próximos passos:
  1. Faça o commit da estrutura (o .gitignore já mantém raw/ e .uxtospec/local/ fora do Git).
  2. Abra o Claude Code nesta pasta: ele carrega o método pelo bloco uxtospec do CLAUDE.md.
  3. Ciclo ativo: cycles/${answers.cycle}/cycle.yaml`)
  }
  return 0
}

export async function main(argv) {
  let parsed
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        dir: { type: 'string' },
        terrain: { type: 'string' },
        scope: { type: 'string' },
        'project-type': { type: 'string' },
        target: { type: 'string' },
        demand: { type: 'string' },
        cycle: { type: 'string' },
        yes: { type: 'boolean', short: 'y' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    })
  } catch (err) {
    console.error(err.message)
    console.error('Veja: uxtospec --help')
    return 1
  }

  const { values: flags, positionals } = parsed
  if (flags.version) {
    console.log(VERSION)
    return 0
  }
  const [command] = positionals
  if (flags.help || !command) {
    console.log(HELP)
    return 0
  }

  try {
    if (command === 'install') return await runInstall(flags)
    console.error(`Comando desconhecido: ${command}\n`)
    console.log(HELP)
    return 1
  } catch (err) {
    console.error(`Erro: ${err.message}`)
    return 1
  }
}
