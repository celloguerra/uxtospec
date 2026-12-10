import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { defaultLanguage, resolveAnswers } from '../src/triage.js'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const dirs = []

function tmp() {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-test-'))
  dirs.push(dir)
  return dir
}

function run(dir, ...args) {
  return runEnv({}, dir, ...args)
}

function runEnv(env, dir, ...args) {
  return spawnSync(process.execPath, [BIN, ...args, '--dir', dir], { encoding: 'utf8', env: { ...process.env, ...env } })
}

function installBrownfield(dir, ...extra) {
  const r = run(dir, 'install', '--yes', '--terrain', 'brownfield', '--project-type', 'system',
    '--demand', 'full-redesign', '--cycle', '2026-12-10-full-redesign', ...extra)
  assert.equal(r.status, 0, r.stderr + r.stdout)
  return r
}

const read = (dir, path) => readFileSync(join(dir, path), 'utf8')

after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

describe('uxtospec install', () => {
  it('creates the method structure in an empty folder', () => {
    const dir = tmp()
    installBrownfield(dir)

    for (const path of [
      '.uxtospec/config.yaml',
      '.uxtospec/constitution.md',
      '.uxtospec/AGENTS.md',
      '.uxtospec/scripts/guard-raw.mjs',
      '.uxtospec/manifest.json',
      '.uxtospec/local/participants.csv',
      'discover/.gitkeep',
      'define/.gitkeep',
      'prototype/.gitkeep',
      'specify/.gitkeep',
      'decisions/.gitkeep',
      'cycles/2026-12-10-full-redesign/cycle.yaml',
      '.gitignore',
      'CLAUDE.md',
      '.claude/settings.json',
    ]) {
      assert.ok(existsSync(join(dir, path)), `missing ${path}`)
    }

    // The structure is born with the work: no sources or slices yet.
    assert.ok(!existsSync(join(dir, 'discover/sources')))
    assert.ok(!existsSync(join(dir, 'validate')), 'validate/ lives inside the cycle')
  })

  it('writes the triage to config.yaml and cycle.yaml', () => {
    const dir = tmp()
    installBrownfield(dir)
    const config = read(dir, '.uxtospec/config.yaml')
    assert.match(config, /^terrain: brownfield\s/m)
    assert.match(config, /^project_type: system\s/m)
    assert.match(config, /^target: dev-team\s/m)
    assert.match(config, /^sources: \[code, documentation, interviews, support-tickets, heuristic-evaluation, usage-data\]$/m)

    const cycle = read(dir, 'cycles/2026-12-10-full-redesign/cycle.yaml')
    assert.match(cycle, /^demand: full-redesign\s/m)
    assert.match(cycle, /^track: full\s/m)
    assert.match(cycle, /^stages: \[discover, define, prototype, validate, specify\]$/m)
    assert.match(cycle, /^status: active\s/m)
  })

  it('writes the content language from --language or from the environment', () => {
    let dir = tmp()
    installBrownfield(dir, '--language', 'pt-BR')
    assert.match(read(dir, '.uxtospec/config.yaml'), /^language: pt-BR\s/m)

    dir = tmp()
    let r = runEnv({ LC_ALL: '', LANG: 'pt_BR.UTF-8' }, dir, 'install', '--yes')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, '.uxtospec/config.yaml'), /^language: pt-BR\s/m)

    dir = tmp()
    r = runEnv({ LC_ALL: '', LANG: 'C.UTF-8' }, dir, 'install', '--yes')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, '.uxtospec/config.yaml'), /^language: en\s/m)

    r = run(tmp(), 'install', '--yes', '--language', 'english')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Invalid content language/)
  })

  it('derives the default language from LC_ALL or LANG', () => {
    assert.equal(defaultLanguage({ LANG: 'pt_BR.UTF-8' }), 'pt-BR')
    assert.equal(defaultLanguage({ LC_ALL: 'pt_PT.UTF-8', LANG: 'en_US.UTF-8' }), 'pt-BR')
    assert.equal(defaultLanguage({ LC_ALL: 'en_US.UTF-8', LANG: 'pt_BR.UTF-8' }), 'en')
    assert.equal(defaultLanguage({}), 'en')
    const base = { terrain: 'brownfield', scope: 'system', projectType: 'system', target: 'dev-team', demand: 'adjustment' }
    assert.equal(resolveAnswers({ ...base, language: 'es' }).language, 'es')
    assert.throws(() => resolveAnswers({ ...base, language: 'pt_BR' }), /Invalid content language/)
  })

  it('greenfield uses the equivalent sources and opens the cycle as a new product', () => {
    const dir = tmp()
    const r = run(dir, 'install', '--yes', '--terrain', 'greenfield', '--project-type', 'e-commerce')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, '.uxtospec/config.yaml'), /^sources: \[interviews, documentation, constraints, reviews, competitors, current-solution\]$/m)
    const cycles = execFileSync('ls', [join(dir, 'cycles')], { encoding: 'utf8' }).trim()
    assert.match(cycles, /^\d{4}-\d{2}-\d{2}-new-product$/)
  })

  it('refuses combinations that do not apply and invalid slugs', () => {
    let r = run(tmp(), 'install', '--yes', '--project-type', 'site', '--demand', 'full-redesign')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /does not apply/)

    r = run(tmp(), 'install', '--yes', '--cycle', 'Full Redesign')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Invalid cycle slug/)

    r = run(tmp(), 'install', '--yes', '--terrain', 'greenfield', '--demand', 'adjustment')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /greenfield/)
  })

  it('without a terminal and without --yes, asks for the flags instead of hanging', () => {
    const r = run(tmp(), 'install')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /--yes/)
  })

  it('is idempotent: running again duplicates or deletes nothing', () => {
    const dir = tmp()
    installBrownfield(dir)
    const snapshot = ['.gitignore', 'CLAUDE.md', '.claude/settings.json', '.uxtospec/manifest.json'].map((p) => read(dir, p))

    const r = run(dir, 'install')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /Nothing to do/)
    assert.deepEqual(['.gitignore', 'CLAUDE.md', '.claude/settings.json', '.uxtospec/manifest.json'].map((p) => read(dir, p)), snapshot)
  })

  it('keeps what the project already had and what the user edited', () => {
    const dir = tmp()
    writeFileSync(join(dir, '.gitignore'), 'node_modules/\n')
    writeFileSync(join(dir, 'CLAUDE.md'), '# My project rules\n\nDo not delete this.\n')
    mkdirSync(join(dir, '.claude'))
    writeFileSync(join(dir, '.claude/settings.json'), JSON.stringify({ permissions: { allow: ['Bash(npm test)'] }, model: 'x' }))
    installBrownfield(dir)

    assert.match(read(dir, '.gitignore'), /^node_modules\/$/m)
    assert.match(read(dir, 'CLAUDE.md'), /Do not delete this\./)
    assert.match(read(dir, 'CLAUDE.md'), /@\.uxtospec\/AGENTS\.md/)
    const settings = JSON.parse(read(dir, '.claude/settings.json'))
    assert.deepEqual(settings.permissions.allow, ['Bash(npm test)'])
    assert.equal(settings.model, 'x')
    assert.ok(settings.permissions.deny.includes('Edit(**/raw/**)'))
    assert.equal(settings.hooks.PreToolUse.length, 1)

    // The user edits the config and a method file; the reinstall respects both.
    writeFileSync(join(dir, '.uxtospec/config.yaml'), read(dir, '.uxtospec/config.yaml') + '# my note\n')
    writeFileSync(join(dir, '.uxtospec/AGENTS.md'), 'local version\n')
    const r = run(dir, 'install')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, '.uxtospec/config.yaml'), /# my note/)
    assert.equal(read(dir, '.uxtospec/AGENTS.md'), 'local version\n')
    assert.match(r.stdout, /kept \(edited locally\)/)
  })

  it('removes raw/.gitkeep left by earlier versions, so a locked raw/ never blocks a branch switch', () => {
    const dir = tmp()
    installBrownfield(dir)
    const raw = join(dir, 'discover/sources/interviews/raw')
    mkdirSync(raw, { recursive: true })
    writeFileSync(join(raw, '.gitkeep'), '')
    writeFileSync(join(raw, 'notes.md'), 'raw')
    spawnSync('chmod', ['-R', 'a-w', raw])
    const r = spawnSync(process.execPath, [BIN, 'install', '--yes', '--dir', dir], { encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /removed \(raw\/ is out of Git\)\s+discover\/sources\/interviews\/raw\/\.gitkeep/)
    assert.ok(!existsSync(join(raw, '.gitkeep')))
    assert.ok(existsSync(join(raw, 'notes.md')))
    spawnSync('chmod', ['-R', 'u+w', raw])
  })

  it('keeps raw/ and .uxtospec/local/ out of Git', () => {
    const dir = tmp()
    installBrownfield(dir)
    execFileSync('git', ['init', '-q'], { cwd: dir })
    const raw = join(dir, 'discover/sources/interviews/raw')
    mkdirSync(raw, { recursive: true })
    writeFileSync(join(raw, '.gitkeep'), '')
    writeFileSync(join(raw, '2026-11-03_interview_U-04.md'), 'transcript with real names')
    mkdirSync(join(dir, 'discover/sources/interviews/processed'))
    writeFileSync(join(dir, 'discover/sources/interviews/processed/f.md'), 'finding')

    const ignored = (p) => spawnSync('git', ['check-ignore', '-q', p], { cwd: dir }).status === 0
    assert.ok(ignored('discover/sources/interviews/raw/2026-11-03_interview_U-04.md'))
    assert.ok(ignored('.uxtospec/local/participants.csv'))
    assert.ok(ignored('discover/sources/interviews/raw/.gitkeep'))
    assert.ok(!ignored('discover/sources/interviews/processed/f.md'))
    assert.ok(!ignored('.uxtospec/config.yaml'))
  })
})
