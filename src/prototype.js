// uxtospec prototype init and uxtospec publish.
//
// init copies the prototype app template (.uxtospec/templates/prototype/app/) to
// uxtospec/prototype/app/, once: from then on the app belongs to the project.
//
// publish builds one slice into a single prototype.html and saves it in a new
// validation round: uxtospec/cycles/<cycle>/validate/<slice>/round-NN/. It tags the commit
// (proto/<cycle>/<slice>/rNN) and writes round.yaml, so the spec can say exactly
// which version was tested.

import { spawnSync } from 'node:child_process'
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parseFlatYaml, readConfig, work, WORK } from './config.js'
import { today } from './triage.js'

const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/
const APP = join('prototype', 'app')

/** The cycle with status: active. Exactly one must exist. */
export function activeCycle(root) {
  const dir = join(work(root), 'cycles')
  const active = (existsSync(dir) ? readdirSync(dir) : []).filter((c) => {
    const file = join(dir, c, 'cycle.yaml')
    return existsSync(file) && parseFlatYaml(readFileSync(file, 'utf8')).status === 'active'
  })
  if (active.length !== 1) {
    throw new Error(active.length ? `More than one active cycle: ${active.join(', ')}.` : 'No active cycle in cycles/. Open one with a cycles/<slug>/cycle.yaml that has status: active.')
  }
  return active[0]
}

export function initPrototype(root) {
  readConfig(root)
  const template = join(root, '.uxtospec', 'templates', 'prototype', 'app')
  const target = join(work(root), APP)
  if (!existsSync(template)) throw new Error('Prototype template not found. Run "uxtospec install" to update the method files.')
  if (existsSync(join(target, 'package.json'))) throw new Error(`${WORK}/${APP}/ already exists. It belongs to the project: edit it there.`)
  mkdirSync(target, { recursive: true })
  cpSync(template, target, { recursive: true })
  // npm does not ship files named .gitignore, so the template carries it as _gitignore.
  if (existsSync(join(target, '_gitignore'))) renameSync(join(target, '_gitignore'), join(target, '.gitignore'))
  return [['created', `${WORK}/${APP}/`]]
}

function run(cmd, args, opts) {
  const r = spawnSync(cmd, args, { stdio: 'inherit', shell: process.platform === 'win32', ...opts })
  if (r.error) throw new Error(`${cmd} not found.`)
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed.`)
}

function git(args, cwd) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (r.error) throw new Error('git not found. publish needs Git: the tested version is a commit.')
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} failed:\n${r.stderr.trim()}`)
  return r.stdout.trim()
}

function nextRound(dir) {
  const rounds = (existsSync(dir) ? readdirSync(dir) : [])
    .map((d) => d.match(/^round-(\d{2})$/)?.[1])
    .filter(Boolean)
    .map(Number)
  return rounds.length ? Math.max(...rounds) + 1 : 1
}

export function publish(root, slice, { round } = {}) {
  readConfig(root)
  if (!slice || !SLUG_RE.test(slice)) throw new Error('Give the slice slug. E.g.: uxtospec publish orders')
  const cycle = activeCycle(root)
  const sliceDoc = join(WORK, 'cycles', cycle, 'slices', `${slice}.md`)
  if (!existsSync(join(root, sliceDoc))) throw new Error(`${sliceDoc} not found. Each slice is planned before it is published.`)
  const appRel = join(WORK, APP)
  const app = join(root, appRel)
  if (!existsSync(join(app, 'package.json'))) throw new Error(`${appRel}/ not found. Run "uxtospec prototype init" first.`)

  // The tested version must be a commit, so the spec can point to it.
  git(['rev-parse', '--git-dir'], root)
  const dirty = git(['status', '--porcelain', '--', appRel], root)
  if (dirty) throw new Error(`${appRel}/ has uncommitted changes. Commit them first: the tested version must be a commit.`)
  const sha = git(['rev-parse', 'HEAD'], root)

  const roundsDir = join(work(root), 'cycles', cycle, 'validate', slice)
  const n = round ? Number(round) : nextRound(roundsDir)
  if (!Number.isInteger(n) || n < 1 || n > 99) throw new Error('--round must be a number from 1 to 99.')
  const nn = String(n).padStart(2, '0')
  const dir = join(roundsDir, `round-${nn}`)
  if (existsSync(join(dir, 'prototype.html'))) throw new Error(`Round ${nn} of ${slice} was already published. Rounds are never overwritten.`)
  const tag = `proto/${cycle}/${slice}/r${nn}`
  if (git(['tag', '--list', tag], root)) throw new Error(`Tag ${tag} already exists.`)

  if (!existsSync(join(app, 'node_modules'))) run('npm', ['install'], { cwd: app })
  run('npm', ['run', 'build'], { cwd: app, env: { ...process.env, VITE_ENTRY: `/${slice}` } })
  const built = join(app, 'dist', 'index.html')
  if (!existsSync(built)) throw new Error(`The build did not produce ${appRel}/dist/index.html.`)

  mkdirSync(dir, { recursive: true })
  copyFileSync(built, join(dir, 'prototype.html'))
  const roundYaml = join(dir, 'round.yaml')
  if (!existsSync(roundYaml)) {
    writeFileSync(roundYaml, `# Validation round. Generated by "uxtospec publish"; fill in the dates and participants.
slice: ${slice}
round: ${nn}
file: prototype.html            # the tested prototype, single file
link:                           # optional: where it was hosted, if anywhere
commit: ${sha}
tag: ${tag}
published: ${today()}
sessions: []                    # session dates
participants: []                # U-NN codes
`)
  }
  git(['tag', tag, sha], root)
  const rel = relative(root, dir)
  return [
    ['built', `${rel}/prototype.html`],
    ['recorded', `${rel}/round.yaml`],
    ['tagged', `${tag} (${sha.slice(0, 7)})`],
  ]
}
