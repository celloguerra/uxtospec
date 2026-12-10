// Installs UXtoSpec in a project.
//
// Golden rule: the user's work is never overwritten.
// - Method files (.uxtospec/constitution.md, AGENTS.md, scripts/) are
//   replaced, unless they were edited locally (detected through the manifest).
// - config.yaml, local/, cycle.yaml and the stage folders are only created when missing.
// - .gitignore and CLAUDE.md get a marked block; the rest of the file is left intact.

import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installClaudeMd, installSettings } from './claude.js'
import { ensureKeptDir, readText, replaceBlock, sha256, writeIfMissing } from './fsutil.js'
import { lock, unlock } from './raw.js'
import { today } from './triage.js'

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

export const VERSION = JSON.parse(readFileSync(join(PKG_ROOT, 'package.json'), 'utf8')).version

const STAGE_DIRS = ['discover', 'define', 'prototype', 'specify', 'decisions']

const GITIGNORE_BLOCK = `# Raw material: stays only on the machine of whoever works on the project
**/raw/
# Participant key and other local method files
.uxtospec/local/`

const PARTICIPANTS_HEADER = 'code,type,name,contact,consent,discard_by\n'

/** raw/.gitkeep files left by versions before 0.3.0, in discovery sources and validation rounds. */
function legacyRawKeeps(root) {
  const out = []
  const sub = (...p) => {
    const dir = join(root, ...p)
    return existsSync(dir) ? readdirSync(dir) : []
  }
  for (const s of sub('discover', 'sources')) out.push(join('discover', 'sources', s, 'raw', '.gitkeep'))
  for (const c of sub('cycles')) {
    for (const sl of sub('cycles', c, 'validate')) {
      for (const r of sub('cycles', c, 'validate', sl)) out.push(join('cycles', c, 'validate', sl, r, 'sessions', 'raw', '.gitkeep'))
    }
  }
  return out.filter((p) => existsSync(join(root, p)))
}

export function isInstalled(root) {
  return existsSync(join(root, '.uxtospec', 'config.yaml'))
}

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? listFiles(path) : [path]
  })
}

// Method files and where each group is installed in the project.
const MANAGED = [
  { from: join(PKG_ROOT, 'core'), to: '.uxtospec' },
  { from: join(PKG_ROOT, 'claude', 'skills'), to: '.claude/skills' },
]

function readManifest(path) {
  if (!existsSync(path)) return {}
  const { files = {} } = JSON.parse(readFileSync(path, 'utf8'))
  // M1 manifests stored paths relative to .uxtospec/; today they are relative to the project.
  return Object.fromEntries(
    Object.entries(files).map(([k, v]) => [k.startsWith('.uxtospec/') || k.startsWith('.claude/') ? k : `.uxtospec/${k}`, v]),
  )
}

/** Copies the method files into the project, respecting local edits. */
function installManaged(root, report) {
  const manifestPath = join(root, '.uxtospec', 'manifest.json')
  const known = readManifest(manifestPath)
  const files = {}

  for (const group of MANAGED) {
    for (const src of listFiles(group.from)) {
      const rel = `${group.to}/${relative(group.from, src).split('\\').join('/')}`
      const dest = join(root, rel)
      const content = readFileSync(src, 'utf8')
      const current = readText(dest)

      if (current === null) {
        mkdirSync(dirname(dest), { recursive: true })
        writeFileSync(dest, content)
        report.push(['created', rel])
        files[rel] = sha256(content)
      } else if (current === content) {
        files[rel] = sha256(content)
      } else if (!known[rel] || sha256(current) !== known[rel]) {
        // Edited locally since the last install (or created outside the installer): do not overwrite.
        report.push(['kept (edited locally)', rel])
        if (known[rel]) files[rel] = known[rel]
      } else {
        writeFileSync(dest, content)
        report.push(['updated', rel])
        files[rel] = sha256(content)
      }
    }
  }

  mkdirSync(dirname(manifestPath), { recursive: true })
  const next = JSON.stringify({ uxtospec: VERSION, files }, null, 2) + '\n'
  if (readText(manifestPath) !== next) writeFileSync(manifestPath, next)
}

function configYaml(a) {
  return `# UXtoSpec project configuration.
# This file belongs to the project: the method updater never changes it.
created_with: ${VERSION}       # UXtoSpec version that created the project
language: ${a.language.padEnd(22)}# language of the project content (BCP 47 tag)
terrain: ${a.terrain.padEnd(23)}# greenfield | brownfield
scope: ${a.scope.padEnd(25)}# system | feature  (TODO(decision): scope on the project or on the cycle)
project_type: ${a.projectType.padEnd(18)}# site | e-commerce | system  (TODO(decision): taxonomy)
target: ${a.target.padEnd(24)}# dev-team | openspec | spec-kit | bmad | vibe-coding
agents: [claude-code]
sources: [${a.sources.join(', ')}]
`
}

function cycleYaml(a) {
  return `# UXtoSpec cycle: one demand. Once closed (status: closed), the folder is no longer edited.
id: ${a.cycle}
opened: ${today()}
demand: ${a.demand.padEnd(22)}# adjustment | new-feature | new-product | full-redesign
track: ${a.track.padEnd(23)}# suggested by project × demand; changing it needs a decision in decisions/
stages: [${a.stages.join(', ')}]
slices: []
status: active                # active | closed
`
}

/**
 * Installs or updates UXtoSpec in `root`.
 * @param {object} opts
 * @param {string} opts.root project folder
 * @param {object|null} opts.answers resolved triage answers (null when already installed)
 * @returns {Array<[string, string]>} report: [action, path]
 */
export function install({ root, answers }) {
  const report = []
  const fresh = !isInstalled(root)
  if (fresh && !answers) throw new Error('New project: the triage is required.')

  installManaged(root, report)

  if (fresh) {
    writeIfMissing(join(root, '.uxtospec', 'config.yaml'), configYaml(answers))
    report.push(['created', '.uxtospec/config.yaml'])
  }

  if (writeIfMissing(join(root, '.uxtospec', 'local', 'participants.csv'), PARTICIPANTS_HEADER)) {
    report.push(['created (local)', '.uxtospec/local/participants.csv'])
  }

  for (const dir of STAGE_DIRS) {
    if (ensureKeptDir(join(root, dir))) report.push(['created', `${dir}/`])
  }

  if (fresh) {
    const path = join(root, 'cycles', answers.cycle, 'cycle.yaml')
    if (writeIfMissing(path, cycleYaml(answers))) report.push(['created', `cycles/${answers.cycle}/cycle.yaml`])
  }

  const gitignorePath = join(root, '.gitignore')
  const gitignore = readText(gitignorePath) ?? ''
  const nextGitignore = replaceBlock(gitignore, GITIGNORE_BLOCK, { start: '# uxtospec:start', end: '# uxtospec:end' })
  if (nextGitignore !== gitignore) {
    writeFileSync(gitignorePath, nextGitignore)
    report.push([gitignore ? 'updated' : 'created', '.gitignore'])
  }

  // Before 0.3.0, raw/ folders kept a .gitkeep in Git. With raw/ locked, Git could not
  // remove it when switching branches. raw/ is now fully out of Git: drop the old ones.
  for (const rel of legacyRawKeeps(root)) {
    const dir = dirname(join(root, rel))
    unlock(dir)
    rmSync(join(root, rel), { force: true })
    lock(dir)
    report.push(['removed (raw/ is out of Git)', rel])
  }

  const claudeMd = installClaudeMd(root)
  if (claudeMd) report.push([claudeMd, 'CLAUDE.md (uxtospec block)'])
  const settings = installSettings(root)
  if (settings) report.push([settings, '.claude/settings.json (raw/ protection)'])

  return report
}
