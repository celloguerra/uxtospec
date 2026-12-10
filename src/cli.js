// UXtoSpec CLI.

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { showBanner } from './banner.js'
import { check, matrix } from './check.js'
import { closeCycle } from './cycle.js'
import { nextId } from './ids.js'
import { importFiles, importLinks } from './import.js'
import { initPrototype, publish } from './prototype.js'
import { LOCK_SUPPORTED } from './raw.js'
import { updateCode } from './source.js'
import { install, isInstalled, VERSION } from './install.js'
import { createPrompter } from './prompt.js'
import { defaultCycleSlug, defaultLanguage, isLanguage, isSlug, QUESTIONS, resolveAnswers } from './triage.js'

const HELP = `uxtospec ${VERSION}: from the UX process to a traceable spec

Usage:
  npx uxtospec [install] [options]  install or update the method in the project (the default command)
  npx uxtospec check [--matrix]     check IDs, origins and anonymization
  npx uxtospec next-id <prefix>     next free ID (e.g. F-INT, P, R, DEC)
  npx uxtospec import <file...> --source <source> [options]
                                    bring raw material into the source's raw/
  npx uxtospec source update code [--repo <url>]
                                    clone or update the analyzed code
  npx uxtospec prototype init       create the prototype app in prototype/app/
  npx uxtospec publish <slice> [--round <n>]
                                    build the slice into one prototype.html for a validation round
  npx uxtospec cycle close          merge the cycle's spec delta into specify/ and close the cycle

install options:
  --dir <folder>           project folder (default: current folder)
  --terrain <value>        brownfield | greenfield
  --scope <value>          system | feature
  --project-type <value>   site | e-commerce | system
  --target <value>         dev-team | openspec | spec-kit | bmad | vibe-coding
  --demand <value>         adjustment | new-feature | new-product | full-redesign
  --language <tag>         language of the project content (e.g. en, pt-BR; default: from the environment)
  --cycle <slug>           slug of the first cycle (default: <date>-<demand>)
  --yes                    ask nothing: use the flags and the defaults for the rest

import options:
  --source <source>        source active in config.yaml (interviews, documentation…)
  --round <slice>/<NN>     instead of --source: a validation session of a published round (e.g. orders/01)
  --new-participant <type> new person: user | stakeholder (gets U-NN or S-NN)
  --name "<name>"          the new person's name; stays only in the local key, out of Git
  --participant <code>     person already registered (e.g. U-04)
  --consent "<text>"       what the person authorized (local key)
  --discard-by <date>      planned discard date for the raw material (local key)
  --kind <kind>            material kind in the file name (default per source)
  --date <YYYY-MM-DD>      date of the material (default: file date)
  --link <url>             record a link in raw/links.md (repeatable)
  --note "<text>"          short note next to the links

source update code options:
  --repo <url>             repository to clone (without --repo, updates all registered ones)
  --as <name>              folder name in raw/ (default: repository name)
  --ref <branch|tag>       branch or tag to analyze

publish options:
  --round <n>              round number (default: the next one)

check options:
  --dir <folder>           project folder (default: current folder)
  --matrix                 print the traceability matrix in markdown

  -h, --help               this help
  -v, --version            version
`

const FLAG_FOR = { terrain: 'terrain', scope: 'scope', projectType: 'project-type', target: 'target', demand: 'demand' }

async function triage(flags) {
  const given = {}
  for (const [key, flag] of Object.entries(FLAG_FOR)) if (flags[flag]) given[key] = flags[flag]
  if (flags.cycle) given.cycle = flags.cycle
  if (flags.language) given.language = flags.language

  if (flags.yes) {
    const answers = {}
    for (const q of QUESTIONS) answers[q.key] = given[q.key] ?? q.options[0].value
    // In greenfield, the first cycle is always a new product.
    if (answers.terrain === 'greenfield' && !given.demand) answers.demand = 'new-product'
    answers.cycle = given.cycle
    answers.language = given.language ?? defaultLanguage()
    return resolveAnswers(answers)
  }

  if (!process.stdin.isTTY) {
    throw new Error('No interactive terminal. Pass the answers as flags and use --yes (see --help).')
  }

  const p = createPrompter()
  try {
    console.log('UXtoSpec triage. Enter accepts the default.')
    const answers = { ...given }
    for (const q of QUESTIONS) {
      if (answers[q.key]) continue
      if (q.key === 'demand' && answers.terrain === 'greenfield') {
        answers.demand = 'new-product'
        console.log('\nIn greenfield, the first cycle is always "new product".')
        continue
      }
      answers[q.key] = await p.choose(q.text, q.options)
    }
    answers.language ??= await p.ask(
      'Language of the project content (BCP 47 tag, e.g. en, pt-BR)',
      defaultLanguage(),
      (v) => (isLanguage(v) ? null : 'Use a language tag like en or pt-BR.'),
    )
    answers.cycle ??= await p.ask(
      'Slug of the first cycle (English, kebab-case)',
      defaultCycleSlug(answers.demand),
      (v) => (isSlug(v) ? null : 'Use lowercase letters, digits and hyphens (e.g. 2026-12-10-orders-redesign).'),
    )

    const resolved = resolveAnswers(answers)
    console.log(`\nSuggested track: ${resolved.track} (${resolved.stages.join(' → ')})`)
    console.log(`Sources: ${resolved.sources.join(', ')}`)
    if (!(await p.confirm('Create the structure with these answers?'))) {
      console.log('Nothing was created.')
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
  showBanner(VERSION)

  if (isInstalled(root)) {
    console.log('UXtoSpec is already installed here: updating the method files. config.yaml and cycles are not touched.')
  } else {
    answers = await triage(flags)
    if (!answers) return 0
  }

  const report = install({ root, answers })
  console.log('')
  if (report.length === 0) console.log('Nothing to do: everything is up to date.')
  for (const [action, path] of report) console.log(`  ${action.padEnd(30)} ${path}`)

  if (answers) {
    if (answers.target !== 'dev-team') {
      console.log(`\nWarning: the "${answers.target}" adapter does not exist yet. The canonical markdown spec is generated as usual; the conversion comes later.`)
    }
    console.log(`
Done. Next steps:
  1. Commit the structure (.gitignore already keeps raw/ and .uxtospec/local/ out of Git).
  2. Open Claude Code in this folder: it loads the method through the uxtospec block in CLAUDE.md.
  3. Active cycle: cycles/${answers.cycle}/cycle.yaml`)
  }
  return 0
}

function projectRoot(flags) {
  const root = resolve(flags.dir ?? process.cwd())
  if (!existsSync(root)) throw new Error(`Folder not found: ${root}`)
  return root
}

function runCheck(flags) {
  const root = projectRoot(flags)
  if (!isInstalled(root)) console.warn('Warning: this folder has no .uxtospec/config.yaml. Checking anyway.')
  const { errors, warnings, items, stats } = check(root)
  const fmt = (p) => `${p.path}${p.line ? `:${p.line}` : ''}: ${p.message}`

  for (const e of errors) console.log(`error   ${fmt(e)}`)
  for (const w of warnings) console.log(`warning ${fmt(w)}`)

  const types = Object.entries(stats.byType).map(([t, n]) => `${t} ${n}`).join(', ')
  console.log(`\n${stats.files} files, ${stats.ids} IDs${types ? ` (${types})` : ''}` +
    `${stats.participants ? `, ${stats.participants} participants in the local key` : ''}.`)
  console.log(`${errors.length} error(s), ${warnings.length} warning(s).`)

  if (flags.matrix) console.log(`\n${matrix(items)}`)
  return errors.length > 0 ? 1 : 0
}

function runNextId(flags, prefix) {
  if (!prefix) {
    console.error('Give the prefix. E.g.: uxtospec next-id F-INT')
    return 1
  }
  const { items } = check(projectRoot(flags))
  console.log(nextId(prefix.toUpperCase(), items.keys()))
  return 0
}

function printReport(report) {
  for (const [action, path] of report) console.log(`  ${action.padEnd(32)} ${path}`)
  if (!LOCK_SUPPORTED) console.log('\nWarning: on Windows, raw/ is not locked by the OS; the agent permission and the hook still apply.')
}

function runImport(flags, files) {
  const root = projectRoot(flags)
  const report = flags.link
    ? importLinks(root, flags.link, { source: flags.source, note: flags.note })
    : importFiles(root, files, {
        source: flags.source,
        round: flags.round,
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
  const next = flags.round ? 'process the session (skill uxtospec-validate)' : 'process the material (skill uxtospec-process-source)'
  console.log(`\nraw/ stays out of Git and locked against writes. Next step: ${next}.`)
  return 0
}

function runPrototype(flags, args) {
  if (args[0] !== 'init') throw new Error('Usage: uxtospec prototype init')
  printReport(initPrototype(projectRoot(flags)))
  console.log('\nNext: cd prototype/app && npm install && npm run dev')
  return 0
}

function runPublish(flags, slice) {
  printReport(publish(projectRoot(flags), slice, { round: flags.round }))
  console.log('\nCommit the round folder. Send prototype.html to the participants, or open it yourself: it runs from disk.')
  return 0
}

function runCycle(flags, args) {
  if (args[0] !== 'close') throw new Error('Usage: uxtospec cycle close')
  const { cycle, report } = closeCycle(projectRoot(flags))
  printReport(report)
  console.log(`\nCycle ${cycle} is closed: its folder is now an audit trail and is no longer edited. Commit the result.`)
  return 0
}

function runSource(flags, args) {
  const [action, source] = args
  if (action !== 'update' || source !== 'code') {
    throw new Error('Usage: uxtospec source update code [--repo <url>] [--as <name>] [--ref <branch>]')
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
        language: { type: 'string' },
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
        round: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
      },
    })
  } catch (err) {
    console.error(err.message)
    console.error('See: uxtospec --help')
    return 1
  }

  const { values: flags, positionals } = parsed
  if (flags.version) {
    console.log(VERSION)
    return 0
  }
  const [command] = positionals
  if (flags.help) {
    console.log(HELP)
    return 0
  }
  // With no command, uxtospec opens the install wizard, like "uxtospec install".
  if (!command) return await runInstall(flags)

  try {
    if (command === 'install') return await runInstall(flags)
    if (command === 'check') return runCheck(flags)
    if (command === 'next-id') return runNextId(flags, positionals[1])
    if (command === 'import') return runImport(flags, positionals.slice(1))
    if (command === 'source') return runSource(flags, positionals.slice(1))
    if (command === 'prototype') return runPrototype(flags, positionals.slice(1))
    if (command === 'publish') return runPublish(flags, positionals[1])
    if (command === 'cycle') return runCycle(flags, positionals.slice(1))
    console.error(`Unknown command: ${command}\n`)
    console.log(HELP)
    return 1
  } catch (err) {
    console.error(`Error: ${err.message}`)
    return 1
  }
}
