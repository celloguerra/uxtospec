// Installs UXtoSpec in a project.
//
// Golden rule: the user's work is never overwritten, and the product's source code is never touched.
// - Method files (.uxtospec/ and .claude/skills/uxtospec*) are replaced, unless they were
//   edited locally (detected through the manifest).
// - uxtospec/config.yaml and .uxtospec/local/ are only created when missing. Nothing else is
//   created in uxtospec/: stage folders and cycles appear as the work starts.
// - .gitignore and CLAUDE.md get a marked block; the rest of the file is left intact.
// - Projects laid out by 0.4 (work at the root) are moved into uxtospec/ by migrate().

import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installClaudeMd, installSettings } from './claude.js'
import { isLegacy, parseFlatYaml, work, WORK } from './config.js'
import { readText, replaceBlock, sha256, writeIfMissing } from './fsutil.js'
import { lock, unlock } from './raw.js'

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

export const VERSION = JSON.parse(readFileSync(join(PKG_ROOT, 'package.json'), 'utf8')).version

const GITIGNORE_BLOCK = `# UXtoSpec — raw research material and the participant key never leave this machine
${WORK}/**/raw/
.uxtospec/local/`

const PARTICIPANTS_HEADER = 'code,type,name,contact,consent,discard_by\n'

/** raw/.gitkeep files left by versions before 0.3.0, in discovery sources and validation rounds. */
function legacyRawKeeps(root) {
  const out = []
  const sub = (...p) => {
    const dir = join(work(root), ...p)
    return existsSync(dir) ? readdirSync(dir) : []
  }
  for (const s of sub('discover', 'sources')) out.push(join('discover', 'sources', s, 'raw', '.gitkeep'))
  for (const c of sub('cycles')) {
    for (const sl of sub('cycles', c, 'validate')) {
      for (const r of sub('cycles', c, 'validate', sl)) out.push(join('cycles', c, 'validate', sl, r, 'sessions', 'raw', '.gitkeep'))
    }
  }
  return out.filter((p) => existsSync(join(work(root), p))).map((p) => join(WORK, p))
}

export function isInstalled(root) {
  return existsSync(join(work(root), 'config.yaml'))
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

/**
 * The method's commands are pinned to the version that installed them, so the method files
 * and the CLI the agent runs always match, whatever else is installed on the machine.
 */
export const CLI = `npx -y uxtospec@${VERSION}`
const render = (text) => text.replaceAll('{{cli}}', CLI)

/** Copies the method files into the project, respecting local edits. */
function installManaged(root, report) {
  const manifestPath = join(root, '.uxtospec', 'manifest.json')
  const known = readManifest(manifestPath)
  const files = {}

  for (const group of MANAGED) {
    for (const src of listFiles(group.from)) {
      const rel = `${group.to}/${relative(group.from, src).split('\\').join('/')}`
      const dest = join(root, rel)
      const content = render(readFileSync(src, 'utf8'))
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

const yamlText = (v) => (v === null || v === undefined ? 'null' : JSON.stringify(String(v).replace(/\s+/g, ' ').trim()))

export function configYaml(a) {
  return `# UXtoSpec project configuration: the installer's answers.
# It belongs to the project: updating the method never changes it.
version: 1
terrain: ${a.terrain.padEnd(17)}# brownfield | greenfield
scope: ${a.scope.padEnd(19)}# whole | part
scope_focus: ${yamlText(a.scopeFocus).padEnd(13)}# free text when scope = part
project_type: ${a.projectType.padEnd(12)}# application | website | ecommerce   TODO(decision): taxonomy
${a.tier ? `tier: ${a.tier.padEnd(20)}# core | extended | complete: the default for new cycles\n` : ''}spec_target: ${a.specTarget.padEnd(13)}# dev-team | lovable | openspec | spec-kit | bmad
language: ${a.language.padEnd(16)}# BCP 47: language of the project content
`
}

/** Adds the tier to the config of a project set up before tiers existed. Returns false when it already has one. */
export function setConfigTier(root, tier) {
  const path = join(work(root), 'config.yaml')
  const text = readFileSync(path, 'utf8')
  if (/^tier:/m.test(text)) return false
  const line = `tier: ${tier.padEnd(20)}# core | extended | complete: the default for new cycles`
  const next = /^project_type:.*$/m.test(text) ? text.replace(/^(project_type:.*)$/m, `$1\n${line}`) : `${text.trimEnd()}\n${line}\n`
  writeFileSync(path, next)
  return true
}

/**
 * Installs or updates UXtoSpec in `root`.
 * @param {object} opts
 * @param {string} opts.root project folder
 * @param {object|null} opts.answers resolved triage answers (null when already set up)
 * @returns {Array<[string, string]>} report: [action, path]
 */
export function install({ root, answers }) {
  const report = []
  const fresh = !isInstalled(root)
  if (fresh && !answers) throw new Error('New project: the triage is required.')
  if (isLegacy(root)) throw new Error('This project uses the layout of UXtoSpec 0.4: migrate it first.')

  installManaged(root, report)

  if (fresh) {
    mkdirSync(work(root), { recursive: true })
    writeIfMissing(join(work(root), 'config.yaml'), configYaml(answers))
    report.push(['created', `${WORK}/config.yaml`])
  }

  if (writeIfMissing(join(root, '.uxtospec', 'local', 'participants.csv'), PARTICIPANTS_HEADER)) {
    report.push(['created (local)', '.uxtospec/local/participants.csv'])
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

// ── Migration from 0.4: the project's work moves from the root into uxtospec/ ──

const LEGACY_DIRS = ['discover', 'define', 'prototype', 'specify', 'decisions', 'cycles']

/** What migrate() would move, for the confirmation screen. */
export function legacyPlan(root) {
  return LEGACY_DIRS.filter((d) => existsSync(join(root, d)))
}

const OLD_VALUES = {
  scope: { system: 'whole', feature: 'part' },
  project_type: { system: 'application', site: 'website', 'e-commerce': 'ecommerce' },
  target: { 'vibe-coding': 'lovable' },
}

/** The 0.4 config.yaml in the new schema (docs/folder-structure.md, migration notes). */
export function migrateConfig(oldText) {
  const old = parseFlatYaml(oldText)
  const map = (key, value) => OLD_VALUES[key]?.[value] ?? value
  return {
    terrain: old.terrain ?? 'brownfield',
    scope: map('scope', old.scope ?? 'system'),
    scopeFocus: null,
    projectType: map('project_type', old.project_type ?? 'system'),
    specTarget: map('target', old.target ?? 'dev-team'),
    language: old.language ?? 'en',
  }
}

function inGit(root) {
  return spawnSync('git', ['rev-parse', '--show-toplevel'], { cwd: root, encoding: 'utf8' }).status === 0
}

function tracked(root, rel) {
  const r = spawnSync('git', ['ls-files', '--', rel], { cwd: root, encoding: 'utf8' })
  return r.status === 0 && r.stdout.trim() !== ''
}

/**
 * Moves a 0.4 project into the 0.5 layout. File contents do not change: their paths were
 * relative to the project's work, and now are relative to uxtospec/. Moves go through
 * git mv when the folder is tracked, so history follows the files. Nothing is committed.
 */
export function migrate(root) {
  if (!isLegacy(root)) throw new Error('Nothing to migrate: this is not a UXtoSpec 0.4 project.')
  const w = work(root)
  if (existsSync(w) && readdirSync(w).length) throw new Error(`${WORK}/ already exists and is not empty. Move it aside, then run again.`)
  mkdirSync(w, { recursive: true })
  const git = inGit(root)
  const report = []
  for (const dir of legacyPlan(root)) {
    if (git && tracked(root, dir)) {
      const r = spawnSync('git', ['mv', dir, join(WORK, dir)], { cwd: root, encoding: 'utf8' })
      if (r.status !== 0) throw new Error(`git mv ${dir} failed:\n${r.stderr.trim()}`)
    } else {
      renameSync(join(root, dir), join(w, dir))
    }
    report.push(['moved', `${dir}/ → ${WORK}/${dir}/`])
  }
  // Empty stage folders left by 0.4 only held a .gitkeep: the structure now grows with the work.
  for (const dir of LEGACY_DIRS) {
    const path = join(w, dir)
    if (existsSync(path) && readdirSync(path).every((f) => f === '.gitkeep')) {
      if (git && tracked(root, join(WORK, dir))) spawnSync('git', ['rm', '-q', '-r', '--', join(WORK, dir)], { cwd: root })
      rmSync(path, { recursive: true, force: true })
      report.push(['removed (empty)', `${WORK}/${dir}/`])
    }
  }
  const oldPath = join(root, '.uxtospec', 'config.yaml')
  writeFileSync(join(w, 'config.yaml'), configYaml(migrateConfig(readFileSync(oldPath, 'utf8'))))
  if (git && tracked(root, '.uxtospec/config.yaml')) spawnSync('git', ['rm', '-q', '--', '.uxtospec/config.yaml'], { cwd: root })
  rmSync(oldPath, { force: true })
  report.push(['moved', `.uxtospec/config.yaml → ${WORK}/config.yaml (new schema)`])
  return report
}
