import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { CLI, migrateConfig, VERSION } from '../src/install.js'
import { menuLines, move } from '../src/prompt.js'
import { defaultLanguage, hasCode, languageFromName, resolveAnswers } from '../src/triage.js'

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
  const r = run(dir, 'install', '--yes', '--terrain', 'brownfield', '--type', 'application', '--lang', 'en', ...extra)
  assert.equal(r.status, 0, r.stderr + r.stdout)
  return r
}

const read = (dir, path) => readFileSync(join(dir, path), 'utf8')

after(() => {
  for (const d of dirs) {
    spawnSync('chmod', ['-R', 'u+w', d])
    rmSync(d, { recursive: true, force: true })
  }
})

describe('uxtospec install', () => {
  it('creates only the configuration and the method, with no empty folders and no cycle', () => {
    const dir = tmp()
    const r = installBrownfield(dir)

    for (const path of [
      'uxtospec/config.yaml',
      '.uxtospec/constitution.md',
      '.uxtospec/AGENTS.md',
      '.uxtospec/scripts/guard-raw.mjs',
      '.uxtospec/manifest.json',
      '.uxtospec/local/participants.csv',
      '.claude/skills/uxtospec/SKILL.md',
      '.claude/skills/uxtospec-discover/SKILL.md',
      '.gitignore',
      'CLAUDE.md',
      '.claude/settings.json',
    ]) {
      assert.ok(existsSync(join(dir, path)), `missing ${path}`)
    }
    // The structure is born with the work, in Claude.
    assert.deepEqual(readdirSync(join(dir, 'uxtospec')), ['config.yaml'])
    for (const old of ['discover', 'define', 'cycles', '.uxtospec/config.yaml']) assert.ok(!existsSync(join(dir, old)), `${old} should not exist`)
    // One next step, and no commit asked.
    assert.match(r.stdout, /Type:\s+\/uxtospec/)
    assert.doesNotMatch(r.stdout, /[Cc]ommit/)
  })

  it('writes config.yaml in the documented schema', () => {
    const dir = tmp()
    installBrownfield(dir, '--scope', 'part', '--focus', 'checkout')
    const config = read(dir, 'uxtospec/config.yaml')
    assert.match(config, /^version: 1$/m)
    assert.match(config, /^terrain: brownfield\s/m)
    assert.match(config, /^scope: part\s/m)
    assert.match(config, /^scope_focus: "checkout"\s/m)
    assert.match(config, /^project_type: application\s/m)
    assert.match(config, /^spec_target: dev-team\s/m)
    assert.match(config, /^language: en\s/m)
    assert.doesNotMatch(config, /^(sources|target|created_with|agents):/m)
  })

  it('greenfield skips the scope and defaults to a website', () => {
    const dir = tmp()
    const r = run(dir, 'install', '--yes', '--terrain', 'greenfield', '--lang', 'en')
    assert.equal(r.status, 0, r.stderr)
    const config = read(dir, 'uxtospec/config.yaml')
    assert.match(config, /^scope: whole\s/m)
    assert.match(config, /^scope_focus: null\s/m)
    assert.match(config, /^project_type: website\s/m)
  })

  it('accepts the 0.4 flags --project-type and --language', () => {
    const dir = tmp()
    const r = run(dir, 'install', '--yes', '--project-type', 'ecommerce', '--language', 'pt-BR')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, 'uxtospec/config.yaml'), /^project_type: website\s/m) // an e-commerce is a website
    assert.match(read(dir, 'uxtospec/config.yaml'), /^language: pt-BR\s/m)
  })

  it('refuses a "coming soon" target, a missing focus and an invalid language', () => {
    let r = run(tmp(), 'install', '--yes', '--target', 'lovable')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Lovable is coming soon/)
    r = run(tmp(), 'install', '--yes', '--scope', 'part')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /which part/)
    r = run(tmp(), 'install', '--yes', '--lang', 'english language')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Invalid content language/)
  })

  it('takes the default language from the environment', () => {
    let dir = tmp()
    let r = runEnv({ LC_ALL: '', LANG: 'pt_BR.UTF-8' }, dir, 'install', '--yes')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, 'uxtospec/config.yaml'), /^language: pt-BR\s/m)
    dir = tmp()
    r = runEnv({ LC_ALL: '', LANG: 'es_AR.UTF-8' }, dir, 'install', '--yes')
    assert.match(read(dir, 'uxtospec/config.yaml'), /^language: es\s/m)

    assert.equal(defaultLanguage({ LANG: 'pt_BR.UTF-8' }), 'pt-BR')
    assert.equal(defaultLanguage({ LC_ALL: 'en_US.UTF-8', LANG: 'pt_BR.UTF-8' }), 'en')
    assert.equal(defaultLanguage({}, 'pt-BR'), 'pt-BR')
    assert.equal(defaultLanguage({ LANG: 'C' }, 'de-DE'), 'en')
  })

  it('maps a language name to its tag, for "Other…"', () => {
    assert.equal(languageFromName('German'), 'de')
    assert.equal(languageFromName('Deutsch'), 'de')
    assert.equal(languageFromName('italiano'), 'it')
    assert.equal(languageFromName('Français'), 'fr')
    assert.equal(languageFromName('fr-CA'), 'fr-CA')
    assert.equal(languageFromName('Klingonese'), null)
    const base = { terrain: 'brownfield', scope: 'whole', projectType: 'application', specTarget: 'dev-team' }
    assert.equal(resolveAnswers({ ...base, language: 'PT-br' }).language, 'pt-BR')
  })

  it('hints at brownfield when the folder has code', () => {
    const dir = tmp()
    assert.equal(hasCode(dir), false)
    writeFileSync(join(dir, 'package.json'), '{}')
    assert.equal(hasCode(dir), true)
  })

  it('the menu skips "coming soon" options and dims them', () => {
    const options = [{ value: 'a', label: 'A' }, { value: 'b', label: 'B', disabled: true }, { value: 'c', label: 'C' }]
    assert.equal(move(options, 0, 1), 2)
    assert.equal(move(options, 2, 1), 0)
    assert.equal(move(options, 0, -1), 2)
    const lines = menuLines(options, 0)
    assert.match(lines[0], /❯ A/)
    assert.match(lines[1], /B {2}\(coming soon\)/)
  })

  it('without a terminal and without --yes, asks for the flags instead of hanging', () => {
    const r = run(tmp(), 'install')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /--yes/)
  })

  it('updates an existing setup without questions, and duplicates or deletes nothing', () => {
    const dir = tmp()
    installBrownfield(dir)
    const files = ['.gitignore', 'CLAUDE.md', '.claude/settings.json', '.uxtospec/manifest.json', 'uxtospec/config.yaml']
    const snapshot = files.map((p) => read(dir, p))
    const r = run(dir, 'install', '--yes')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /already set up/)
    assert.match(r.stdout, /up to date/)
    assert.deepEqual(files.map((p) => read(dir, p)), snapshot)
  })

  it('keeps what the project already had and what the user edited', () => {
    const dir = tmp()
    writeFileSync(join(dir, '.gitignore'), 'node_modules/\n')
    writeFileSync(join(dir, 'CLAUDE.md'), '# My project rules\n\nDo not delete this.\n')
    mkdirSync(join(dir, '.claude'))
    writeFileSync(join(dir, '.claude/settings.json'), JSON.stringify({ permissions: { allow: ['Bash(npm test)'] }, model: 'x' }))
    installBrownfield(dir)

    assert.match(read(dir, '.gitignore'), /^node_modules\/$/m)
    const claude = read(dir, 'CLAUDE.md')
    assert.match(claude, /Do not delete this\./)
    assert.match(claude, /start with `\/uxtospec`/)
    // The block is short: the method's rules load with the skills, not in every session.
    assert.doesNotMatch(claude, /@\.uxtospec\//)
    const settings = JSON.parse(read(dir, '.claude/settings.json'))
    assert.deepEqual(settings.permissions.allow, ['Bash(npm test)'])
    assert.equal(settings.model, 'x')
    assert.ok(settings.permissions.deny.includes('Edit(uxtospec/**/raw/**)'))
    assert.equal(settings.hooks.PreToolUse.length, 1)

    writeFileSync(join(dir, 'uxtospec/config.yaml'), read(dir, 'uxtospec/config.yaml') + '# my note\n')
    writeFileSync(join(dir, '.uxtospec/AGENTS.md'), 'local version\n')
    const r = run(dir, 'install', '--yes')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, 'uxtospec/config.yaml'), /# my note/)
    assert.equal(read(dir, '.uxtospec/AGENTS.md'), 'local version\n')
    assert.match(r.stdout, /kept \(edited locally\)/)
  })

  it('hides the stage skills from the / menu and keeps the router visible', () => {
    const dir = tmp()
    installBrownfield(dir)
    assert.doesNotMatch(read(dir, '.claude/skills/uxtospec/SKILL.md'), /user-invocable/)
    for (const s of ['discover', 'process-source', 'define', 'prototype', 'validate', 'specify']) {
      const skill = read(dir, `.claude/skills/uxtospec-${s}/SKILL.md`)
      assert.match(skill, /^user-invocable: false$/m, s)
      assert.match(skill, /Read `\.uxtospec\/AGENTS\.md` and `\.uxtospec\/constitution\.md` first/, s)
    }
  })

  it('pins the CLI in the method files to the installed version, and moves the pin on update', () => {
    const dir = tmp()
    installBrownfield(dir)
    assert.equal(CLI, `npx -y uxtospec@${VERSION}`)
    const router = '.claude/skills/uxtospec/SKILL.md'
    assert.ok(read(dir, router).includes(`${CLI} status`))
    assert.ok(read(dir, '.uxtospec/AGENTS.md').includes(`${CLI} <command>`))
    const leftovers = spawnSync('grep', ['-rl', '{{cli}}', join(dir, '.uxtospec'), join(dir, '.claude')], { encoding: 'utf8' }).stdout
    assert.equal(leftovers, '', 'no placeholder left')

    // A project installed by an older version: its pin is replaced, not mistaken for a local edit.
    const old = read(dir, router).replaceAll(CLI, 'npx -y uxtospec@0.0.1')
    writeFileSync(join(dir, router), old)
    const manifestPath = join(dir, '.uxtospec/manifest.json')
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
    manifest.files[router] = createHash('sha256').update(old).digest('hex')
    writeFileSync(manifestPath, JSON.stringify(manifest))
    const r = run(dir, 'install', '--yes')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /updated\s+\.claude\/skills\/ \(1 skill file\)/)
    assert.ok(read(dir, router).includes(`${CLI} status`))
  })

  it('keeps raw/ and .uxtospec/local/ out of Git', () => {
    const dir = tmp()
    installBrownfield(dir)
    execFileSync('git', ['init', '-q'], { cwd: dir })
    const raw = join(dir, 'uxtospec/discover/sources/interviews/raw')
    mkdirSync(raw, { recursive: true })
    writeFileSync(join(raw, '2026-11-03_interview_U-04.md'), 'transcript with real names')
    mkdirSync(join(dir, 'uxtospec/discover/sources/interviews/processed'))
    writeFileSync(join(dir, 'uxtospec/discover/sources/interviews/processed/f.md'), 'finding')

    const ignored = (p) => spawnSync('git', ['check-ignore', '-q', p], { cwd: dir }).status === 0
    assert.ok(ignored('uxtospec/discover/sources/interviews/raw/2026-11-03_interview_U-04.md'))
    assert.ok(ignored('.uxtospec/local/participants.csv'))
    assert.ok(!ignored('uxtospec/discover/sources/interviews/processed/f.md'))
    assert.ok(!ignored('uxtospec/config.yaml'))
  })
})

describe('migration from 0.4', () => {
  /** A 0.4 project: config in .uxtospec/, work at the root, raw/ locked, committed in Git. */
  function legacyProject() {
    const dir = tmp()
    mkdirSync(join(dir, '.uxtospec'))
    writeFileSync(join(dir, '.uxtospec/config.yaml'), 'created_with: 0.4.0\nlanguage: pt-BR\nterrain: brownfield\nscope: feature\nproject_type: system\ntarget: vibe-coding\nagents: [claude-code]\nsources: [code]\n')
    const files = {
      'discover/sources/interviews/processed/f.md': '### F-INT-001 — X\n\nStatus: active\n\nOrigin: discover/sources/interviews/raw/2026-11-03_interview_U-01.md (00:01)\n',
      'define/.gitkeep': '',
      'decisions/.gitkeep': '',
      'cycles/2026-12-10-x/cycle.yaml': 'id: 2026-12-10-x\nstatus: active\n',
    }
    for (const [p, t] of Object.entries(files)) {
      mkdirSync(join(dir, p, '..'), { recursive: true })
      writeFileSync(join(dir, p), t)
    }
    const raw = join(dir, 'discover/sources/interviews/raw')
    mkdirSync(raw)
    writeFileSync(join(raw, '2026-11-03_interview_U-01.md'), 'raw')
    spawnSync('chmod', ['-R', 'a-w', raw])
    const git = (...a) => execFileSync('git', a, { cwd: dir, encoding: 'utf8' })
    git('init', '-q', '-b', 'main')
    git('add', '-A')
    git('-c', 'user.email=t@example.com', '-c', 'user.name=t', 'commit', '-q', '-m', 'v0.4')
    return { dir, git }
  }

  it('moves the work into uxtospec/ with git mv, rewrites config.yaml and changes no content', () => {
    const { dir, git } = legacyProject()
    const r = run(dir, '--yes')
    assert.equal(r.status, 0, r.stderr + r.stdout)
    assert.match(r.stdout, /older UXtoSpec layout/)

    assert.ok(existsSync(join(dir, 'uxtospec/discover/sources/interviews/raw/2026-11-03_interview_U-01.md')))
    assert.ok(existsSync(join(dir, 'uxtospec/cycles/2026-12-10-x/cycle.yaml')))
    assert.match(read(dir, 'uxtospec/discover/sources/interviews/processed/f.md'), /Origin: discover\/sources\/interviews\/raw\//)
    // Folders that only held a .gitkeep are gone: the structure grows with the work.
    assert.ok(!existsSync(join(dir, 'uxtospec/define')))
    for (const old of ['discover', 'cycles', '.uxtospec/config.yaml']) assert.ok(!existsSync(join(dir, old)), old)

    const config = read(dir, 'uxtospec/config.yaml')
    assert.match(config, /^scope: part\s/m)
    assert.match(config, /^project_type: application\s/m)
    assert.match(config, /^spec_target: lovable\s/m)
    assert.match(config, /^language: pt-BR\s/m)

    // Git sees renames, so history follows the files.
    const status = git('status', '--porcelain')
    assert.match(status, /^R {2}discover\/sources\/interviews\/processed\/f\.md -> uxtospec\/discover\/sources\/interviews\/processed\/f\.md$/m)
    // The rest of the CLI works on the new layout.
    const c = run(dir, 'check')
    assert.match(c.stdout, /0 error\(s\)/, c.stdout + c.stderr)
  })

  it('the other commands ask to migrate first', () => {
    const { dir } = legacyProject()
    const r = run(dir, 'check')
    assert.match(r.stderr + r.stdout, /layout of UXtoSpec 0\.4/)
  })

  it('maps the 0.4 config values', () => {
    assert.deepEqual(migrateConfig('terrain: greenfield\nscope: system\nproject_type: site\ntarget: dev-team\nlanguage: en\n'), {
      terrain: 'greenfield', scope: 'whole', scopeFocus: null, projectType: 'website', specTarget: 'dev-team', language: 'en',
    })
  })
})
