import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { accessSync, chmodSync, constants, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { check } from '../src/check.js'
import { LOCK_SUPPORTED } from '../src/raw.js'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const dirs = []

after(() => {
  for (const d of dirs) {
    // raw/ stays locked: give write access back before deleting.
    spawnSync('chmod', ['-R', 'u+w', d])
    rmSync(d, { recursive: true, force: true })
  }
})

function tmp(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  dirs.push(dir)
  return dir
}

function cli(dir, args, env = {}) {
  return spawnSync(process.execPath, [BIN, ...args, '--dir', dir], { encoding: 'utf8', env: { ...process.env, ...env } })
}

function project(terrain = 'brownfield') {
  const dir = tmp('uxtospec-import-')
  const r = cli(dir, ['install', '--yes', '--terrain', terrain, '--lang', 'en'])
  assert.equal(r.status, 0, r.stderr)
  return dir
}

function input(name, content = 'content') {
  const dir = tmp('uxtospec-in-')
  const path = join(dir, name)
  writeFileSync(path, content)
  return path
}

const ok = (r) => assert.equal(r.status, 0, r.stderr + r.stdout)
// Paths of the project's work are relative to uxtospec/.
const W = 'uxtospec/'
const read = (dir, p) => readFileSync(join(dir, p.startsWith('.') ? p : W + p), 'utf8')
const writable = (p) => {
  try {
    accessSync(p, constants.W_OK)
    return true
  } catch {
    return false
  }
}
const isRoot = process.getuid?.() === 0

describe('uxtospec import', () => {
  it('imports the interview with the participant code, without the name in the path', () => {
    const dir = project()
    ok(cli(dir, ['import', input('meeting with Ana Souza.md', 'Ana Souza: I redo everything'), '--source', 'interviews',
      '--new-participant', 'user', '--name', 'Ana Souza', '--date', '2026-11-03', '--consent', 'internal use']))

    const raw = 'discover/sources/interviews/raw/2026-11-03_interview_U-01.md'
    assert.equal(read(dir, raw), 'Ana Souza: I redo everything')
    assert.match(read(dir, '.uxtospec/local/participants.csv'), /^U-01,user,Ana Souza,,internal use,$/m)
    assert.ok(!existsSync(join(dir, W + 'discover/sources/interviews/raw/.gitkeep')))
    for (const p of ['INSTRUCTIONS.md', 'raw', 'processed/.gitkeep']) {
      assert.ok(existsSync(join(dir, W + 'discover/sources/interviews', p)), p)
    }
    assert.match(read(dir, 'discover/sources/interviews/INSTRUCTIONS.md'), /^# .*: interviews$/m)
    // The name is in the raw/ content (allowed), but in no path: the check passes.
    assert.deepEqual(check(dir).errors, [])
  })

  it('numbers participants per type and accepts those already registered', () => {
    const dir = project()
    ok(cli(dir, ['import', input('a.md'), '--source', 'interviews', '--new-participant', 'user', '--name', 'Person One', '--date', '2026-11-01']))
    ok(cli(dir, ['import', input('b.md'), '--source', 'interviews', '--new-participant', 'stakeholder', '--name', 'Person Two', '--date', '2026-11-02']))
    ok(cli(dir, ['import', input('c.md'), '--source', 'interviews', '--new-participant', 'user', '--name', 'Person Three', '--date', '2026-11-03']))
    ok(cli(dir, ['import', input('d.md'), '--source', 'interviews', '--participant', 'u-01', '--kind', 'follow-up', '--date', '2026-11-20']))

    for (const f of ['2026-11-01_interview_U-01.md', '2026-11-02_interview_S-01.md', '2026-11-03_interview_U-02.md', '2026-11-20_follow-up_U-01.md']) {
      assert.ok(existsSync(join(dir, W + 'discover/sources/interviews/raw', f)), f)
    }
  })

  it('refuses what does not fit, without writing anything', () => {
    const dir = project()
    const cases = [
      [['import', input('a.md'), '--source', 'competitors'], /is not active/],
      [['import', input('a.md'), '--source', 'interviews', '--participant', 'U-09'], /is not in the local key/],
      [['import', input('a.md'), '--source', 'interviews', '--new-participant', 'user'], /Give the person's name/],
      [['import', input('a.md'), input('b.md'), '--source', 'interviews', '--new-participant', 'user', '--name', 'X Y'], /one file at a time/],
      [['import', '/does/not/exist.md', '--source', 'documentation'], /File not found/],
      [['import', input('a.md'), '--source', 'documentation', '--date', '03/11/2026'], /Invalid date/],
    ]
    for (const [args, msg] of cases) {
      const r = cli(dir, args)
      assert.equal(r.status, 1, args.join(' '))
      assert.match(r.stderr, msg)
    }
    assert.ok(!existsSync(join(dir, W + 'discover/sources')), 'nothing should have been created')
  })

  it('does not overwrite raw material that already exists', () => {
    const dir = project()
    const f = input('manual.md')
    ok(cli(dir, ['import', f, '--source', 'documentation']))
    const r = cli(dir, ['import', f, '--source', 'documentation'])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Nothing was overwritten/)
  })

  it('locks raw/ against writes and unlocks it only during the import', { skip: !LOCK_SUPPORTED || isRoot }, () => {
    const dir = project()
    ok(cli(dir, ['import', input('a.md'), '--source', 'documentation']))
    const raw = join(dir, W + 'discover/sources/documentation/raw')
    assert.ok(!writable(raw), 'the raw/ folder should be locked')
    assert.ok(!writable(join(raw, 'a.md')), 'the file should be locked')
    ok(cli(dir, ['import', input('b.md'), '--source', 'documentation']))
    assert.ok(existsSync(join(raw, 'b.md')))
    assert.ok(!writable(raw))
  })

  it('converts with markitdown when it exists, and warns when there is no converter', () => {
    const dir = project()
    const bin = tmp('uxtospec-bin-')
    writeFileSync(join(bin, 'markitdown'), '#!/bin/sh\necho "# Converted manual"\n')
    chmodSync(join(bin, 'markitdown'), 0o755)

    const withTool = cli(dir, ['import', input('manual.pdf', '%PDF'), '--source', 'documentation'], { PATH: `${bin}:${process.env.PATH}` })
    ok(withTool)
    const converted = read(dir, 'discover/sources/documentation/raw/_converted/manual.md')
    assert.match(converted, /Converted from \.\.\/manual\.pdf with markitdown/)
    assert.match(converted, /# Converted manual/)

    const empty = tmp('uxtospec-nobin-')
    const without = cli(dir, ['import', input('other.docx', 'x'), '--source', 'documentation'], { PATH: empty })
    ok(without)
    assert.match(without.stdout, /no converter/)
  })

  it('records links in raw/links.md with the access date', () => {
    const dir = project()
    ok(cli(dir, ['import', '--source', 'documentation', '--link', 'https://example.com/a', '--link', 'https://example.com/b', '--note', 'help']))
    const links = read(dir, 'discover/sources/documentation/raw/links.md')
    assert.match(links, /^- https:\/\/example\.com\/a \(accessed \d{4}-\d{2}-\d{2}\) — help$/m)
    assert.match(links, /example\.com\/b/)
    assert.equal(cli(dir, ['import', '--source', 'documentation', '--link', 'ftp://x']).status, 1)
  })

  it('greenfield imports into the equivalent sources', () => {
    const dir = project('greenfield')
    ok(cli(dir, ['import', input('competitor.md'), '--source', 'competitors']))
    assert.ok(existsSync(join(dir, W + 'discover/sources/competitors/raw/competitor.md')))
    assert.equal(cli(dir, ['import', input('x.md'), '--source', 'support-tickets']).status, 1)
  })
})

describe('uxtospec source update code', () => {
  function remote() {
    const dir = tmp('uxtospec-remote-')
    const git = (...a) => execFileSync('git', ['-c', 'user.email=t@t', '-c', 'user.name=t', ...a], { cwd: dir })
    git('init', '-q', '-b', 'main')
    writeFileSync(join(dir, 'service.js'), 'export const rule = 1\n')
    git('add', '.')
    git('commit', '-q', '-m', 'one')
    return { dir, commit: (file) => { writeFileSync(join(dir, file), 'x\n'); git('add', '.'); git('commit', '-q', '-m', file) } }
  }

  it('clones, records the SHA in source.yaml and updates later', () => {
    const dir = project()
    const repo = remote()
    ok(cli(dir, ['source', 'update', 'code', '--repo', repo.dir, '--as', 'backend']))

    const yaml = () => read(dir, 'discover/sources/code/source.yaml')
    const sha = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo.dir, encoding: 'utf8' }).trim()
    assert.ok(existsSync(join(dir, W + 'discover/sources/code/raw/backend/service.js')))
    assert.match(yaml(), new RegExp(`backend:\\n    url: .+\\n    branch: main\\n    sha: ${sha()}`))

    repo.commit('new.js')
    const r = cli(dir, ['source', 'update', 'code'])
    ok(r)
    assert.match(r.stdout, /SHA [0-9a-f]{7} → [0-9a-f]{7}/)
    assert.ok(existsSync(join(dir, W + 'discover/sources/code/raw/backend/new.js')))
    assert.match(yaml(), new RegExp(`sha: ${sha()}`))
  })

  it('refuses with no registered repository and in a project without the code source', () => {
    assert.match(cli(project(), ['source', 'update', 'code']).stderr, /No repository registered/)
    assert.match(cli(project('greenfield'), ['source', 'update', 'code', '--repo', '/x']).stderr, /is not active/)
  })
})

describe('skills install and draft rule', () => {
  it('installs the Claude Code skills and the discovery procedures', () => {
    const dir = project()
    for (const p of [
      '.claude/skills/uxtospec-discover/SKILL.md',
      '.claude/skills/uxtospec-process-source/SKILL.md',
      '.claude/skills/uxtospec-define/SKILL.md',
      '.uxtospec/agents/define/define.md',
      '.uxtospec/templates/decision.md',
      '.claude/skills/uxtospec-prototype/SKILL.md',
      '.uxtospec/agents/prototype/prototype.md',
      '.claude/skills/uxtospec-validate/SKILL.md',
      '.uxtospec/agents/validate/validate.md',
      '.claude/skills/uxtospec-specify/SKILL.md',
      '.uxtospec/agents/specify/specify.md',
      '.uxtospec/templates/specify/spec-delta.md',
      '.uxtospec/templates/specify/content-spec.md',
      '.uxtospec/templates/define/user-flow.md',
      '.uxtospec/templates/discover/business-goals.md',
      '.uxtospec/templates/waivers.md',
      '.uxtospec/templates/prototype/app/package.json',
      '.uxtospec/agents/discover/discover.md',
      '.uxtospec/agents/discover/process-source.md',
      '.uxtospec/agents/discover/sources/interviews.md',
      '.uxtospec/templates/discover/discovery-report.md',
    ]) {
      assert.ok(existsSync(join(dir, p)), p)
    }
    const manifest = JSON.parse(read(dir, '.uxtospec/manifest.json'))
    assert.ok(manifest.files['.claude/skills/uxtospec-discover/SKILL.md'])
    assert.ok(manifest.files['.uxtospec/AGENTS.md'])
  })

  it('updates M1 projects, whose manifest had no .uxtospec/ prefix', () => {
    const dir = project()
    const manifestPath = join(dir, '.uxtospec/manifest.json')
    const m = JSON.parse(readFileSync(manifestPath, 'utf8'))
    const old = Object.fromEntries(Object.entries(m.files).filter(([k]) => k.startsWith('.uxtospec/')).map(([k, v]) => [k.slice('.uxtospec/'.length), v]))
    writeFileSync(manifestPath, JSON.stringify({ uxtospec: '0.1.0', files: old }))
    writeFileSync(join(dir, '.uxtospec/constitution.md'), 'old version of the method\n')
    // The old constitution, recorded in the old manifest, is updated (not mistaken for a local edit).
    const oldHash = execFileSync('sha256sum', [join(dir, '.uxtospec/constitution.md')], { encoding: 'utf8' }).split(' ')[0]
    writeFileSync(manifestPath, JSON.stringify({ uxtospec: '0.1.0', files: { ...old, 'constitution.md': oldHash } }))
    const r = cli(dir, ['install'])
    ok(r)
    assert.match(r.stdout, /updated\s+\.uxtospec\/ \(1 method file\)/)
    assert.equal(read(dir, '.uxtospec/constitution.md') !== 'old version of the method\n', true)
  })

  it('warns when a problem or the report cites a finding still in draft', () => {
    const dir = project()
    const w = (p, c) => { mkdirSync(join(dir, W + p, '..'), { recursive: true }); writeFileSync(join(dir, W + p), c) }
    w('discover/sources/interviews/processed/a.md', '### F-INT-001 — X\n\nStatus: draft\nOrigin: discover/sources/interviews/raw/a.md\n')
    w('define/problem-statements.md', '### P-01 — Y\n\nOrigin: F-INT-001\n')
    w('discover/sources/interviews/processed/b.md', '### F-INT-002 — Z\n\nStatus: draft\nOrigin: discover/sources/interviews/raw/b.md\n')
    w('discover/discovery-report.md', '# Report\n\n1. Strong pain. Evidence: F-INT-001\n2. Another. Evidence: F-INT-001, F-INT-002\n')
    const warnings = check(dir).warnings
    const msgs = warnings.map((x) => `${x.path}: ${x.message}`).join('\n')
    // One warning per file of running text, listing each draft item once.
    assert.equal(warnings.filter((x) => x.path === 'discover/discovery-report.md').length, 1)
    assert.match(msgs, /discovery-report\.md: cites 2 item\(s\) still in draft \(not reviewed by the designer\): F-INT-001, F-INT-002/)
    assert.match(msgs, /problem-statements\.md: P-01 cites 1 item\(s\) still in draft \(not reviewed by the designer\): F-INT-001/)
  })
})
