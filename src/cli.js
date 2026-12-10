// CLI do UXtoSpec.

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { check, matrix } from './check.js'
import { nextId } from './ids.js'
import { importFiles, importLinks } from './import.js'
import { LOCK_SUPPORTED } from './raw.js'
import { updateCode } from './source.js'
import { install, isInstalled, VERSION } from './install.js'
import { createPrompter } from './prompt.js'
import { defaultCycleSlug, isSlug, QUESTIONS, resolveAnswers } from './triage.js'

const HELP = `uxtospec ${VERSION}: do processo de UX à especificação rastreável

Uso:
  npx uxtospec install [opções]     instala ou atualiza o método no projeto
  npx uxtospec check [--matrix]     confere IDs, origens e anonimização
  npx uxtospec next-id <prefixo>    próximo ID livre (ex.: F-INT, P, R, DEC)
  npx uxtospec import <arquivo...> --source <fonte> [opções]
                                    traz material bruto para o raw/ da fonte
  npx uxtospec source update code [--repo <url>]
                                    clona ou atualiza o código analisado

Opções do install:
  --dir <pasta>            pasta do projeto (padrão: a pasta atual)
  --terrain <valor>        brownfield | greenfield
  --scope <valor>          system | feature
  --project-type <valor>   site | e-commerce | system
  --target <valor>         dev-team | openspec | spec-kit | bmad | vibe-coding
  --demand <valor>         adjustment | new-feature | new-product | full-redesign
  --cycle <slug>           slug do primeiro ciclo (padrão: <data>-<demanda>)
  --yes                    não perguntar nada: usa as flags e, onde faltar, o padrão

Opções do import:
  --source <fonte>         fonte ativa no config.yaml (interviews, documentation…)
  --new-participant <tipo> pessoa nova: user | stakeholder (recebe U-NN ou S-NN)
  --name "<nome>"          nome da pessoa nova; fica só na chave local, fora do Git
  --participant <código>   pessoa já registrada (ex.: U-04)
  --consent "<texto>"      o que a pessoa autorizou (chave local)
  --discard-by <data>      data prevista de descarte do bruto (chave local)
  --kind <tipo>            tipo do material no nome do arquivo (padrão pela fonte)
  --date <AAAA-MM-DD>      data do material (padrão: data do arquivo)
  --link <url>             registra um link em raw/links.md (pode repetir)
  --note "<texto>"         nota curta junto aos links

Opções do source update code:
  --repo <url>             repositório a clonar (sem --repo, atualiza todos os registrados)
  --as <nome>              nome da pasta em raw/ (padrão: nome do repositório)
  --ref <branch|tag>       branch ou tag a analisar

Opções do check:
  --dir <pasta>            pasta do projeto (padrão: a pasta atual)
  --matrix                 imprime a matriz de rastreabilidade em markdown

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

function projectRoot(flags) {
  const root = resolve(flags.dir ?? process.cwd())
  if (!existsSync(root)) throw new Error(`Pasta não encontrada: ${root}`)
  return root
}

function runCheck(flags) {
  const root = projectRoot(flags)
  if (!isInstalled(root)) console.warn('Aviso: esta pasta não tem .uxtospec/config.yaml. Conferindo assim mesmo.')
  const { errors, warnings, items, stats } = check(root)
  const fmt = (p) => `${p.path}${p.line ? `:${p.line}` : ''}: ${p.message}`

  for (const e of errors) console.log(`erro   ${fmt(e)}`)
  for (const w of warnings) console.log(`aviso  ${fmt(w)}`)

  const types = Object.entries(stats.byType).map(([t, n]) => `${t} ${n}`).join(', ')
  console.log(`\n${stats.files} arquivos, ${stats.ids} IDs${types ? ` (${types})` : ''}` +
    `${stats.participants ? `, ${stats.participants} participantes na chave local` : ''}.`)
  console.log(`${errors.length} erro(s), ${warnings.length} aviso(s).`)

  if (flags.matrix) console.log(`\n${matrix(items)}`)
  return errors.length > 0 ? 1 : 0
}

function runNextId(flags, prefix) {
  if (!prefix) {
    console.error('Informe o prefixo. Ex.: uxtospec next-id F-INT')
    return 1
  }
  const { items } = check(projectRoot(flags))
  console.log(nextId(prefix.toUpperCase(), items.keys()))
  return 0
}

function printReport(report) {
  for (const [action, path] of report) console.log(`  ${action.padEnd(32)} ${path}`)
  if (!LOCK_SUPPORTED) console.log('\nAviso: no Windows o raw/ não é travado pelo sistema; valem a permissão do agente e o hook.')
}

function runImport(flags, files) {
  const root = projectRoot(flags)
  const report = flags.link
    ? importLinks(root, flags.link, { source: flags.source, note: flags.note })
    : importFiles(root, files, {
        source: flags.source,
        kind: flags.kind,
        date: flags.date,
        participant: flags.participant?.toUpperCase(),
        newParticipant: flags['new-participant'],
        name: flags.name,
        contact: flags.contact,
        consent: flags.consent,
        discardBy: flags['discard-by'],
      })
  printReport(report)
  console.log('\nO raw/ continua fora do Git e travado contra escrita. Próximo passo: processar o material (skill uxtospec-process-source).')
  return 0
}

function runSource(flags, args) {
  const [action, source] = args
  if (action !== 'update' || source !== 'code') {
    throw new Error('Uso: uxtospec source update code [--repo <url>] [--as <nome>] [--ref <branch>]')
  }
  printReport(updateCode(projectRoot(flags), { repo: flags.repo, name: flags.as, ref: flags.ref }))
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
        matrix: { type: 'boolean' },
        source: { type: 'string' },
        'new-participant': { type: 'string' },
        name: { type: 'string' },
        participant: { type: 'string' },
        contact: { type: 'string' },
        consent: { type: 'string' },
        'discard-by': { type: 'string' },
        kind: { type: 'string' },
        date: { type: 'string' },
        link: { type: 'string', multiple: true },
        note: { type: 'string' },
        repo: { type: 'string' },
        as: { type: 'string' },
        ref: { type: 'string' },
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
    if (command === 'check') return runCheck(flags)
    if (command === 'next-id') return runNextId(flags, positionals[1])
    if (command === 'import') return runImport(flags, positionals.slice(1))
    if (command === 'source') return runSource(flags, positionals.slice(1))
    console.error(`Comando desconhecido: ${command}\n`)
    console.log(HELP)
    return 1
  } catch (err) {
    console.error(`Erro: ${err.message}`)
    return 1
  }
}
