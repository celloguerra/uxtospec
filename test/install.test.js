import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const dirs = []

function tmp() {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-test-'))
  dirs.push(dir)
  return dir
}

function run(dir, ...args) {
  return spawnSync(process.execPath, [BIN, ...args, '--dir', dir], { encoding: 'utf8' })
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
  it('cria a estrutura do método numa pasta vazia', () => {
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
      assert.ok(existsSync(join(dir, path)), `faltou ${path}`)
    }

    // A estrutura nasce com o trabalho: nada de fontes nem fatias ainda.
    assert.ok(!existsSync(join(dir, 'discover/sources')))
    assert.ok(!existsSync(join(dir, 'validate')), 'validate/ mora dentro do ciclo')
  })

  it('grava a triagem no config.yaml e no cycle.yaml', () => {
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

  it('greenfield usa as fontes equivalentes e abre o ciclo como produto novo', () => {
    const dir = tmp()
    const r = run(dir, 'install', '--yes', '--terrain', 'greenfield', '--project-type', 'e-commerce')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, '.uxtospec/config.yaml'), /^sources: \[interviews, documentation, constraints, reviews, competitors, current-solution\]$/m)
    const cycles = execFileSync('ls', [join(dir, 'cycles')], { encoding: 'utf8' }).trim()
    assert.match(cycles, /^\d{4}-\d{2}-\d{2}-new-product$/)
  })

  it('recusa combinações que não se aplicam e slugs inválidos', () => {
    let r = run(tmp(), 'install', '--yes', '--project-type', 'site', '--demand', 'full-redesign')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /não se aplica/)

    r = run(tmp(), 'install', '--yes', '--cycle', 'Redesenho Completo')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Slug de ciclo inválido/)

    r = run(tmp(), 'install', '--yes', '--terrain', 'greenfield', '--demand', 'adjustment')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /greenfield/)
  })

  it('sem terminal e sem --yes, pede as flags em vez de travar', () => {
    const r = run(tmp(), 'install')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /--yes/)
  })

  it('é idempotente: rodar de novo não duplica nem apaga nada', () => {
    const dir = tmp()
    installBrownfield(dir)
    const snapshot = ['.gitignore', 'CLAUDE.md', '.claude/settings.json', '.uxtospec/manifest.json'].map((p) => read(dir, p))

    const r = run(dir, 'install')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /Nada a fazer/)
    assert.deepEqual(['.gitignore', 'CLAUDE.md', '.claude/settings.json', '.uxtospec/manifest.json'].map((p) => read(dir, p)), snapshot)
  })

  it('preserva o que o projeto já tinha e o que o usuário editou', () => {
    const dir = tmp()
    writeFileSync(join(dir, '.gitignore'), 'node_modules/\n')
    writeFileSync(join(dir, 'CLAUDE.md'), '# Regras do meu projeto\n\nNão apague isto.\n')
    mkdirSync(join(dir, '.claude'))
    writeFileSync(join(dir, '.claude/settings.json'), JSON.stringify({ permissions: { allow: ['Bash(npm test)'] }, model: 'x' }))
    installBrownfield(dir)

    assert.match(read(dir, '.gitignore'), /^node_modules\/$/m)
    assert.match(read(dir, 'CLAUDE.md'), /Não apague isto\./)
    assert.match(read(dir, 'CLAUDE.md'), /@\.uxtospec\/AGENTS\.md/)
    const settings = JSON.parse(read(dir, '.claude/settings.json'))
    assert.deepEqual(settings.permissions.allow, ['Bash(npm test)'])
    assert.equal(settings.model, 'x')
    assert.ok(settings.permissions.deny.includes('Edit(**/raw/**)'))
    assert.equal(settings.hooks.PreToolUse.length, 1)

    // O usuário edita a config e um arquivo do método; a reinstalação respeita os dois.
    writeFileSync(join(dir, '.uxtospec/config.yaml'), read(dir, '.uxtospec/config.yaml') + '# nota minha\n')
    writeFileSync(join(dir, '.uxtospec/AGENTS.md'), 'versão local\n')
    const r = run(dir, 'install')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, '.uxtospec/config.yaml'), /# nota minha/)
    assert.equal(read(dir, '.uxtospec/AGENTS.md'), 'versão local\n')
    assert.match(r.stdout, /mantido \(editado localmente\)/)
  })

  it('mantém raw/ e .uxtospec/local/ fora do Git', () => {
    const dir = tmp()
    installBrownfield(dir)
    execFileSync('git', ['init', '-q'], { cwd: dir })
    const raw = join(dir, 'discover/sources/interviews/raw')
    mkdirSync(raw, { recursive: true })
    writeFileSync(join(raw, '.gitkeep'), '')
    writeFileSync(join(raw, '2026-11-03_interview_U-04.md'), 'transcrição com nomes reais')
    mkdirSync(join(dir, 'discover/sources/interviews/processed'))
    writeFileSync(join(dir, 'discover/sources/interviews/processed/f.md'), 'achado')

    const ignored = (p) => spawnSync('git', ['check-ignore', '-q', p], { cwd: dir }).status === 0
    assert.ok(ignored('discover/sources/interviews/raw/2026-11-03_interview_U-04.md'))
    assert.ok(ignored('.uxtospec/local/participants.csv'))
    assert.ok(!ignored('discover/sources/interviews/raw/.gitkeep'))
    assert.ok(!ignored('discover/sources/interviews/processed/f.md'))
    assert.ok(!ignored('.uxtospec/config.yaml'))
  })
})
