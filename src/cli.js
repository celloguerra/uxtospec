// UXtoSpec CLI.

import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { showBanner } from './banner.js'
import { check, itemIndex, matrix } from './check.js'
import { coverage, coverageReport } from './coverage.js'
import { closeCycle, DEMANDS, newCycle, projectStatus, statusCard } from './cycle.js'
import { exportSpec } from './export.js'
import { findProjectRoot, isLegacy, readConfig, WORK } from './config.js'
import { nextId } from './ids.js'
import { importFiles, importLinks } from './import.js'
import { initPrototype, publish } from './prototype.js'
import { LOCK_SUPPORTED } from './raw.js'
import { setSliceStatus, SLICE_STATUSES, syncSlices } from './slices.js'
import { updateCode } from './source.js'
import { install, isInstalled, legacyPlan, migrate, setConfigTier, VERSION } from './install.js'
import { accent, bold, createPrompter, dim, ok } from './prompt.js'
import { isTier, recommendTier } from './tiers.js'
import { defaultFor, defaultLanguage, hasCode, languageFromName, languageLabel, LANGUAGES, QUESTIONS, resolveAnswers } from './triage.js'

const HELP = `uxtospec ${VERSION}: from the UX process to a traceable spec

Usage:
  npx uxtospec [install] [options]  set up UXtoSpec in the project, or update it (the default command)
  npx uxtospec status               where the project stands: active cycle, stage, slices
  npx uxtospec cycle new <slug> --demand <demand> [--tier <tier>] [--brownfield] [--title "…"] [--goal "…"]
                                    open a cycle (the /uxtospec router does it for you)
  npx uxtospec check [--matrix|--index]
                                    check IDs, origins and anonymization
  npx uxtospec next-id <prefix>     next free ID (e.g. F-INT, P, R, DEC)
  npx uxtospec import <file...> --source <source> [options]
                                    bring raw material into the source's raw/
  npx uxtospec source update code [--repo <url>]
                                    clone or update the analyzed code
  npx uxtospec prototype init       create the prototype app in uxtospec/prototype/app/
  npx uxtospec publish <slice> [--round <n>]
                                    build the slice into one prototype.html for a validation round
  npx uxtospec slice status <slice> <status> [--decision DEC-NNNN]
                                    set a slice's status and regenerate the slicing plan's table
  npx uxtospec slice sync           regenerate the slicing plan's table from the slice files
                                    (converts a plan whose table was written by hand)
  npx uxtospec cycle close          merge the cycle's spec delta into specify/ and close the cycle
  npx uxtospec export [--target <target>]
                                    generate the spec for the target in uxtospec/specify/exports/<target>/

install options:
  --dir <folder>           project folder (default: current folder)
  --terrain <value>        brownfield | greenfield
  --scope <value>          whole | part
  --focus "<text>"         which part, when --scope part (e.g. "checkout")
  --type <value>           application | website | other
  --tier <value>           core | extended | complete: the default tier of new cycles
  --target <value>         dev-team (lovable, openspec, spec-kit and bmad: coming soon)
  --lang <tag>             language of the project content (e.g. pt-BR, en, es; default: from the system)
  --yes                    ask nothing: use the flags and the defaults for the rest
                           (--project-type and --language still work)

import options:
  --source <source>        source active in config.yaml (interviews, documentation…)
  --round <slice>/<NN>     instead of --source: a validation session of a published round (e.g. orders/01)
  --cycle <id>             with --round: a round of another cycle (default: the active one)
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

slice status options:
  <status>                 ${SLICE_STATUSES.join(' | ')}
  --decision DEC-NNNN      the decision that defers the slice (only with deferred)

cycle new options:
  --demand <demand>        adjustment | new-feature | new-product | full-redesign
  --tier <value>           core | extended | complete (default: the project's tier in config.yaml)
  --brownfield             add the brownfield artifacts (default: on when the terrain is brownfield)

check options:
  --dir <folder>           project folder (default: current folder)
  --matrix                 print the traceability matrix in markdown
  --index                  print the index of every item in JSON; the report goes to stderr

  -h, --help               this help
  -v, --version            version
`

/** Answers given as flags. --project-type and --language are kept from 0.4. */
function givenAnswers(flags) {
  const given = {}
  for (const q of QUESTIONS) if (flags[q.flag]) given[q.key] = flags[q.flag]
  if (!given.projectType && flags['project-type']) given.projectType = flags['project-type']
  if (flags.focus) given.scopeFocus = flags.focus
  const lang = flags.lang ?? flags.language
  if (lang) given.language = lang
  return given
}

const SUMMARY = {
  terrain: { brownfield: 'Existing system', greenfield: 'New product' },
  scope: { whole: 'whole system', part: 'one part' },
  projectType: { application: 'application', website: 'website', other: 'other' },
  tier: { core: 'Core (12 artifacts)', extended: 'Extended (27 artifacts)', complete: 'Complete (43 artifacts)' },
  specTarget: { 'dev-team': 'Dev team (Markdown + prototype)' },
}

function summary(a) {
  const scope = a.terrain === 'greenfield' ? null : a.scope === 'part' ? `part: ${a.scopeFocus}` : SUMMARY.scope.whole
  const project = [SUMMARY.terrain[a.terrain], scope, SUMMARY.projectType[a.projectType]].filter(Boolean).join(' · ')
  return `
${bold("Here's your setup:")}

  Project   ${project}
  Tier      ${SUMMARY.tier[a.tier]}
  Spec for  ${SUMMARY.specTarget[a.specTarget] ?? a.specTarget}
  Language  ${languageLabel(a.language)}

I'll create these files. Your source code is not touched.

  ${WORK}/
  └── config.yaml      your answers
                       (research, decisions and cycles go here as you work, in Claude)
  .uxtospec/           the UXtoSpec method, updated by ${dim('npx uxtospec')}
  .claude/             the UXtoSpec skills for Claude Code, and protection for raw material
  CLAUDE.md            two lines that point Claude to /uxtospec
  .gitignore           keeps raw research material and the participant key off Git`
}

async function askAll(p, root, previous) {
  const answers = {}
  for (const q of QUESTIONS) {
    if (q.when && !q.when(answers)) continue
    const fallback = previous[q.key] ?? defaultFor(q, answers)
    let options = q.options
    // A hint for the terrain: the folder already has source code.
    if (q.key === 'terrain' && hasCode(root)) {
      options = options.map((o) => (o.value === 'brownfield' ? { ...o, hint: `${o.hint} ${dim('(code found in this folder)')}` } : o))
    }
    answers[q.key] = await p.choose(q.text, options, fallback)
    if (q.key === 'scope' && answers.scope === 'part') {
      answers.scopeFocus = await p.ask('Which part? (e.g. "checkout", "user registration")', previous.scopeFocus, (v) => (v.trim() ? null : 'Type the name of the part.'))
    }
  }
  const defaultLang = previous.language ?? defaultLanguage()
  const listed = LANGUAGES.some((l) => l.value === defaultLang)
  const lang = await p.choose('Language for the project content (research, specs, prototypes)?', LANGUAGES, listed ? defaultLang : 'other')
  if (lang === 'other') {
    let tag = null
    await p.ask('Which language? (e.g. "Deutsch", "Italiano", "fr")', listed ? undefined : languageLabel(defaultLang), (v) => {
      tag = languageFromName(v)
      return tag ? null : 'Language not recognized. Try its name in English, or a tag like de or fr-CA.'
    })
    answers.language = tag
  } else {
    answers.language = lang
  }
  return answers
}

async function triage(root, flags) {
  const given = givenAnswers(flags)
  if (flags.yes) {
    const answers = { ...given }
    for (const q of QUESTIONS) if (!(q.when && !q.when(answers))) answers[q.key] ??= defaultFor(q, answers)
    answers.language ??= defaultLanguage()
    return resolveAnswers(answers)
  }
  if (!process.stdin.isTTY) {
    throw new Error('No interactive terminal. Pass the answers as flags and use --yes (see --help).')
  }

  const p = createPrompter()
  console.log(`\nLet's set up UXtoSpec for this project.\n${dim('Up to 6 quick questions. Press Enter to accept the default.')}`)
  let previous = given
  for (;;) {
    const answers = resolveAnswers(await askAll(p, root, previous))
    console.log(summary(answers))
    if (await p.confirm('Create?')) return answers
    console.log(dim('\nNo problem: the questions again, with your answers as defaults.'))
    previous = answers
  }
}

function done() {
  console.log(`
${ok('✔')} ${bold('UXtoSpec is ready.')}

Next:
  1. Open Claude Code in this folder:   ${accent('claude')}
  2. Type:                               ${accent('/uxtospec')}

UXtoSpec will ask what you want to solve first and guide you from there.`)
}

/**
 * The method's own files (.uxtospec/ and the skills) are summed up per folder: a person needs to
 * know they were installed, not each template. Files edited locally are listed one by one.
 */
export function groupReport(report) {
  const groups = new Map()
  const rest = []
  for (const [action, path] of report) {
    const managed = (path.startsWith('.uxtospec/') && !path.startsWith('.uxtospec/local/')) || path.startsWith('.claude/skills/')
    if (!managed || action.startsWith('kept')) {
      rest.push([action, path])
      continue
    }
    const group = path.startsWith('.claude/skills/') ? '.claude/skills/' : '.uxtospec/'
    const key = `${action}\t${group}`
    groups.set(key, (groups.get(key) ?? 0) + 1)
  }
  const summed = [...groups].map(([key, n]) => {
    const [action, group] = key.split('\t')
    const noun = group === '.uxtospec/' ? 'method file' : 'skill file'
    return [action, `${group} (${n} ${noun}${n === 1 ? '' : 's'})`]
  })
  return [...summed, ...rest]
}

function printInstallReport(report) {
  if (!report.length) return
  console.log('')
  for (const [action, path] of groupReport(report)) console.log(dim(`  ${action.padEnd(30)} ${path}`))
}

/**
 * A project set up before tiers has none: the update asks once (or takes --tier).
 * Without a terminal and without --tier, nothing changes: no tier, no coverage score.
 */
async function askTierOnce(root, flags, report) {
  const config = readConfig(root)
  if (isTier(config.tier)) return
  let tier = flags.tier
  if (tier !== undefined && !isTier(tier)) throw new Error(`Invalid tier: ${tier}. Use: core | extended | complete.`)
  if (!tier && !flags.yes && process.stdin.isTTY) {
    const q = QUESTIONS.find((x) => x.key === 'tier')
    console.log(dim('\nUXtoSpec now recommends artifacts by tier. Your project has none yet.'))
    tier = await createPrompter().choose(q.text, q.options, recommendTier(config.project_type, 'new-product') ?? 'extended')
  }
  if (tier && setConfigTier(root, tier)) report.push([`set tier: ${tier}`, `${WORK}/config.yaml`])
}

async function runInstall(flags) {
  // From a subfolder of a project, the update goes to that project: never a new project nested inside it.
  const found = flags.dir ? null : findProjectRoot(process.cwd())
  const root = resolve(flags.dir ?? found ?? process.cwd())
  showBanner(VERSION)
  if (found && found !== resolve(process.cwd())) console.log(dim(`\nProject found in ${found}`))
  try {
    if (isLegacy(root)) {
      // Screen 1, for a 0.4 project: the work moves into uxtospec/.
      const dirs = legacyPlan(root)
      console.log(`\nThis folder uses an older UXtoSpec layout. Your work moves into ${WORK}/:`)
      console.log(dim(`  ${[...dirs.map((d) => `${d}/`), '.uxtospec/config.yaml'].join(', ')} → ${WORK}/`))
      console.log(dim('  Contents and IDs stay the same. Nothing is committed.'))
      if (!flags.yes) {
        if (!process.stdin.isTTY) throw new Error('No interactive terminal. To move the work into uxtospec/, run again with --yes.')
        const p = createPrompter()
        const choice = await p.choose('Move it and update the method files?', [
          { value: 'migrate', label: 'Move and update', hint: 'keeps your work and settings' },
          { value: 'cancel', label: 'Cancel' },
        ], 'migrate')
        if (choice === 'cancel') return 0
      }
      printInstallReport([...migrate(root), ...install({ root, answers: null })])
      done()
      return 0
    }

    if (isInstalled(root)) {
      // Screen 1: already set up.
      console.log('\nUXtoSpec is already set up in this folder.')
      // Without a terminal, the update runs without asking: it never touches the project's work.
      if (!flags.yes && process.stdin.isTTY) {
        const p = createPrompter()
        const choice = await p.choose('What do you want to do?', [
          { value: 'update', label: 'Update method files', hint: 'keeps your work and settings' },
          { value: 'cancel', label: 'Cancel' },
        ], 'update')
        if (choice === 'cancel') return 0
      }
      const report = install({ root, answers: null })
      await askTierOnce(root, flags, report)
      if (!report.length) console.log(dim('\nEverything is up to date.'))
      printInstallReport(report)
      done()
      return 0
    }

    const answers = await triage(root, flags)
    printInstallReport(install({ root, answers }))
    done()
    return 0
  } catch (err) {
    if (err.code === 'CANCELLED') {
      console.log(dim('\nCancelled. Nothing was created.'))
      return 130
    }
    throw err
  }
}

/**
 * With --dir, that folder, as given. Without it, the project that contains the current folder:
 * a command run from uxtospec/ or deeper must see the whole project, never an empty one.
 */
function projectRoot(flags) {
  if (flags.dir) {
    const root = resolve(flags.dir)
    if (!existsSync(root)) throw new Error(`Folder not found: ${root}`)
    return root
  }
  const root = findProjectRoot(process.cwd())
  if (!root) throw new Error(`No UXtoSpec project in this folder or above it (${WORK}/config.yaml). Run the command from the project, or set it up with "npx uxtospec".`)
  return root
}

function runCheck(flags) {
  const root = projectRoot(flags)
  if (isLegacy(root)) throw new Error('This project uses the layout of UXtoSpec 0.4. Run "npx uxtospec" to move it into uxtospec/.')
  if (!isInstalled(root)) console.warn(`Warning: this folder has no ${WORK}/config.yaml. Checking anyway.`)
  const { errors, warnings, items, stats } = check(root)
  // Coverage, when the active cycle has a tier: guidance, so it adds warnings and never errors.
  let covered = null
  if (isInstalled(root)) {
    const s = projectStatus(root)
    if (s.cycle && s.tier) {
      covered = coverage({ root, items, cycle: { id: s.cycle.id, tier: s.tier, brownfield: s.brownfield }, stages: s.stages })
      warnings.push(...covered.warnings)
    }
  }
  // Paths in the project's files are relative to uxtospec/; on screen they start from the project folder.
  const fmt = (p) => `${WORK}/${p.path}${p.line ? `:${p.line}` : ''}: ${p.message}`

  // With --index, stdout holds only the JSON, so tools can read it; the report goes to stderr.
  const say = flags.index ? console.error : console.log
  for (const e of errors) say(`error   ${fmt(e)}`)
  for (const w of warnings) say(`warning ${fmt(w)}`)

  const types = Object.entries(stats.byType).map(([t, n]) => `${t} ${n}`).join(', ')
  say(`\n${stats.files} files, ${stats.ids} IDs${types ? ` (${types})` : ''}` +
    `${stats.participants ? `, ${stats.participants} participants in the local key` : ''}.`)
  say(`${errors.length} error(s), ${warnings.length} warning(s).`)
  if (covered) say(`\n${coverageReport(covered)}`)

  if (flags.matrix) say(`\n${matrix(items)}`)
  if (flags.index) console.log(JSON.stringify(itemIndex(items), null, 2))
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
        cycle: flags.cycle,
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
  console.log(`\nNext: cd ${WORK}/prototype/app && npm install && npm run dev`)
  return 0
}

function runPublish(flags, slice) {
  printReport(publish(projectRoot(flags), slice, { round: flags.round }))
  console.log('\nCommit the round folder. Send prototype.html to the participants, or open it yourself: it runs from disk.')
  console.log(`Then mark the slice as in validation: uxtospec slice status ${slice} validating`)
  return 0
}

function runExport(flags) {
  const { dir, report, delta } = exportSpec(projectRoot(flags), { target: flags.target })
  console.log(`\nExported ${report.length} file(s) to ${dir}`)
  if (delta) console.log('It includes the active cycle\'s spec delta, which is not closed yet.')
  console.log('Generated files: never edit them. Commit them, so the change shows in review.')
  return 0
}

function runStatus(flags) {
  console.log(statusCard(projectStatus(projectRoot(flags))))
  return 0
}

function runCycle(flags, args) {
  if (args[0] === 'new') {
    const { id, tier, brownfield, notes, backlog, report } = newCycle(projectRoot(flags), {
      slug: args[1], demand: flags.demand, title: flags.title, goal: flags.goal, tier: flags.tier, brownfield: flags.brownfield || undefined,
    })
    printReport(report)
    if (tier) console.log(`\nTier: ${tier}${brownfield ? ' + brownfield' : ''}.`)
    for (const n of notes) console.log(n)
    if (backlog.length) {
      console.log(`\nBacklog from ${backlog[0].from} (waived artifacts and deferred slices):`)
      for (const b of backlog) console.log(`  ${b.type}${b.reason ? `: ${b.reason}` : ''}`)
    }
    console.log(`\nCycle ${id} is open. Next: Discover.`)
    return 0
  }
  if (args[0] !== 'close') throw new Error(`Usage: uxtospec cycle new <slug> --demand ${DEMANDS.join('|')} | uxtospec cycle close`)
  const { cycle, report } = closeCycle(projectRoot(flags))
  printReport(report)
  console.log(`\nCycle ${cycle} is closed: its folder is now an audit trail and is no longer edited. Commit the result.`)
  return 0
}

function runSlice(flags, args) {
  const [action, slice, status] = args
  if (action === 'status') {
    printReport(setSliceStatus(projectRoot(flags), slice, status, { decision: flags.decision }))
    return 0
  }
  if (action === 'sync') {
    printReport(syncSlices(projectRoot(flags)))
    return 0
  }
  throw new Error(`Usage: uxtospec slice status <slice> <${SLICE_STATUSES.join('|')}> [--decision DEC-NNNN] | uxtospec slice sync`)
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
        type: { type: 'string' },
        lang: { type: 'string' },
        focus: { type: 'string' },
        title: { type: 'string' },
        goal: { type: 'string' },
        target: { type: 'string' },
        demand: { type: 'string' },
        tier: { type: 'string' },
        brownfield: { type: 'boolean' },
        cycle: { type: 'string' },
        language: { type: 'string' },
        yes: { type: 'boolean', short: 'y' },
        matrix: { type: 'boolean' },
        index: { type: 'boolean' },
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
        decision: { type: 'string' },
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
    if (command === 'export') return runExport(flags)
    if (command === 'check') return runCheck(flags)
    if (command === 'next-id') return runNextId(flags, positionals[1])
    if (command === 'import') return runImport(flags, positionals.slice(1))
    if (command === 'source') return runSource(flags, positionals.slice(1))
    if (command === 'prototype') return runPrototype(flags, positionals.slice(1))
    if (command === 'publish') return runPublish(flags, positionals[1])
    if (command === 'cycle') return runCycle(flags, positionals.slice(1))
    if (command === 'slice') return runSlice(flags, positionals.slice(1))
    if (command === 'status') return runStatus(flags)
    console.error(`Unknown command: ${command}\n`)
    console.log(HELP)
    return 1
  } catch (err) {
    console.error(`Error: ${err.message}`)
    return 1
  }
}
