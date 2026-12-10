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
    // O raw/ fica travado: devolve a escrita antes de apagar.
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
  const r = cli(dir, ['install', '--yes', '--terrain', terrain, '--project-type', 'system', '--demand', terrain === 'greenfield' ? 'new-product' : 'full-redesign'])
  assert.equal(r.status, 0, r.stderr)
  return dir
}

function input(name, content = 'conteúdo') {
  const dir = tmp('uxtospec-in-')
  const path = join(dir, name)
  writeFileSync(path, content)
  return path
}

const ok = (r) => assert.equal(r.status, 0, r.stderr + r.stdout)
const read = (dir, p) => readFileSync(join(dir, p), 'utf8')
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
  it('importa a entrevista com o código do participante, sem o nome no caminho', () => {
    const dir = project()
    ok(cli(dir, ['import', input('reunião com Ana Souza.md', 'Ana Souza: eu refaço tudo'), '--source', 'interviews',
      '--new-participant', 'user', '--name', 'Ana Souza', '--date', '2026-11-03', '--consent', 'uso interno']))

    const raw = 'discover/sources/interviews/raw/2026-11-03_interview_U-01.md'
    assert.equal(read(dir, raw), 'Ana Souza: eu refaço tudo')
    assert.match(read(dir, '.uxtospec/local/participants.csv'), /^U-01,user,Ana Souza,,uso interno,$/m)
    for (const p of ['INSTRUCTIONS.md', 'raw/.gitkeep', 'processed/.gitkeep']) {
      assert.ok(existsSync(join(dir, 'discover/sources/interviews', p)), p)
    }
    assert.match(read(dir, 'discover/sources/interviews/INSTRUCTIONS.md'), /# Fonte: interviews/)
    // O nome está no conteúdo do raw/ (permitido), mas em nenhum caminho: o check passa.
    assert.deepEqual(check(dir).errors, [])
  })

  it('numera participantes por tipo e aceita quem já está registrado', () => {
    const dir = project()
    ok(cli(dir, ['import', input('a.md'), '--source', 'interviews', '--new-participant', 'user', '--name', 'Pessoa Um', '--date', '2026-11-01']))
    ok(cli(dir, ['import', input('b.md'), '--source', 'interviews', '--new-participant', 'stakeholder', '--name', 'Pessoa Dois', '--date', '2026-11-02']))
    ok(cli(dir, ['import', input('c.md'), '--source', 'interviews', '--new-participant', 'user', '--name', 'Pessoa Três', '--date', '2026-11-03']))
    ok(cli(dir, ['import', input('d.md'), '--source', 'interviews', '--participant', 'u-01', '--kind', 'follow-up', '--date', '2026-11-20']))

    for (const f of ['2026-11-01_interview_U-01.md', '2026-11-02_interview_S-01.md', '2026-11-03_interview_U-02.md', '2026-11-20_follow-up_U-01.md']) {
      assert.ok(existsSync(join(dir, 'discover/sources/interviews/raw', f)), f)
    }
  })

  it('recusa o que não fecha, sem escrever nada', () => {
    const dir = project()
    const cases = [
      [['import', input('a.md'), '--source', 'competitors'], /não está ativa/],
      [['import', input('a.md'), '--source', 'interviews', '--participant', 'U-09'], /não está na chave local/],
      [['import', input('a.md'), '--source', 'interviews', '--new-participant', 'user'], /Informe o nome/],
      [['import', input('a.md'), input('b.md'), '--source', 'interviews', '--new-participant', 'user', '--name', 'X Y'], /um arquivo por vez/],
      [['import', '/nao/existe.md', '--source', 'documentation'], /Arquivo não encontrado/],
      [['import', input('a.md'), '--source', 'documentation', '--date', '03/11/2026'], /Data inválida/],
    ]
    for (const [args, msg] of cases) {
      const r = cli(dir, args)
      assert.equal(r.status, 1, args.join(' '))
      assert.match(r.stderr, msg)
    }
    assert.ok(!existsSync(join(dir, 'discover/sources')), 'nada deveria ter sido criado')
  })

  it('não sobrescreve um bruto que já existe', () => {
    const dir = project()
    const f = input('manual.md')
    ok(cli(dir, ['import', f, '--source', 'documentation']))
    const r = cli(dir, ['import', f, '--source', 'documentation'])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Nada foi sobrescrito/)
  })

  it('trava o raw/ contra escrita e destrava só durante a importação', { skip: !LOCK_SUPPORTED || isRoot }, () => {
    const dir = project()
    ok(cli(dir, ['import', input('a.md'), '--source', 'documentation']))
    const raw = join(dir, 'discover/sources/documentation/raw')
    assert.ok(!writable(raw), 'a pasta raw/ deveria estar travada')
    assert.ok(!writable(join(raw, 'a.md')), 'o arquivo deveria estar travado')
    ok(cli(dir, ['import', input('b.md'), '--source', 'documentation']))
    assert.ok(existsSync(join(raw, 'b.md')))
    assert.ok(!writable(raw))
  })

  it('converte com markitdown quando ele existe, e avisa quando não há conversor', () => {
    const dir = project()
    const bin = tmp('uxtospec-bin-')
    writeFileSync(join(bin, 'markitdown'), '#!/bin/sh\necho "# Manual convertido"\n')
    chmodSync(join(bin, 'markitdown'), 0o755)

    const withTool = cli(dir, ['import', input('manual.pdf', '%PDF'), '--source', 'documentation'], { PATH: `${bin}:${process.env.PATH}` })
    ok(withTool)
    const converted = read(dir, 'discover/sources/documentation/raw/_converted/manual.md')
    assert.match(converted, /Convertido de \.\.\/manual\.pdf com markitdown/)
    assert.match(converted, /# Manual convertido/)

    const empty = tmp('uxtospec-nobin-')
    const without = cli(dir, ['import', input('outro.docx', 'x'), '--source', 'documentation'], { PATH: empty })
    ok(without)
    assert.match(without.stdout, /sem conversor/)
  })

  it('registra links em raw/links.md com a data de acesso', () => {
    const dir = project()
    ok(cli(dir, ['import', '--source', 'documentation', '--link', 'https://example.com/a', '--link', 'https://example.com/b', '--note', 'ajuda']))
    const links = read(dir, 'discover/sources/documentation/raw/links.md')
    assert.match(links, /^- https:\/\/example\.com\/a \(acesso em \d{4}-\d{2}-\d{2}\) — ajuda$/m)
    assert.match(links, /example\.com\/b/)
    assert.equal(cli(dir, ['import', '--source', 'documentation', '--link', 'ftp://x']).status, 1)
  })

  it('greenfield importa nas fontes equivalentes', () => {
    const dir = project('greenfield')
    ok(cli(dir, ['import', input('concorrente.md'), '--source', 'competitors']))
    assert.ok(existsSync(join(dir, 'discover/sources/competitors/raw/concorrente.md')))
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
    git('commit', '-q', '-m', 'um')
    return { dir, commit: (file) => { writeFileSync(join(dir, file), 'x\n'); git('add', '.'); git('commit', '-q', '-m', file) } }
  }

  it('clona, grava o SHA no source.yaml e atualiza depois', () => {
    const dir = project()
    const repo = remote()
    ok(cli(dir, ['source', 'update', 'code', '--repo', repo.dir, '--as', 'backend']))

    const yaml = () => read(dir, 'discover/sources/code/source.yaml')
    const sha = () => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: repo.dir, encoding: 'utf8' }).trim()
    assert.ok(existsSync(join(dir, 'discover/sources/code/raw/backend/service.js')))
    assert.match(yaml(), new RegExp(`backend:\\n    url: .+\\n    branch: main\\n    sha: ${sha()}`))

    repo.commit('novo.js')
    const r = cli(dir, ['source', 'update', 'code'])
    ok(r)
    assert.match(r.stdout, /SHA [0-9a-f]{7} → [0-9a-f]{7}/)
    assert.ok(existsSync(join(dir, 'discover/sources/code/raw/backend/novo.js')))
    assert.match(yaml(), new RegExp(`sha: ${sha()}`))
  })

  it('recusa sem repositório registrado e em projeto sem a fonte de código', () => {
    assert.match(cli(project(), ['source', 'update', 'code']).stderr, /Nenhum repositório registrado/)
    assert.match(cli(project('greenfield'), ['source', 'update', 'code', '--repo', '/x']).stderr, /não está ativa/)
  })
})

describe('instalação das skills e regra de draft', () => {
  it('instala as skills do Claude Code e os procedimentos da descoberta', () => {
    const dir = project()
    for (const p of [
      '.claude/skills/uxtospec-discover/SKILL.md',
      '.claude/skills/uxtospec-process-source/SKILL.md',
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

  it('atualiza projetos do M1, cujo manifesto não tinha o prefixo .uxtospec/', () => {
    const dir = project()
    const manifestPath = join(dir, '.uxtospec/manifest.json')
    const m = JSON.parse(readFileSync(manifestPath, 'utf8'))
    const old = Object.fromEntries(Object.entries(m.files).filter(([k]) => k.startsWith('.uxtospec/')).map(([k, v]) => [k.slice('.uxtospec/'.length), v]))
    writeFileSync(manifestPath, JSON.stringify({ uxtospec: '0.1.0', files: old }))
    writeFileSync(join(dir, '.uxtospec/constitution.md'), 'versão antiga do método\n')
    // A constituição antiga, registrada no manifesto antigo, é atualizada (não confundida com edição local).
    const oldHash = execFileSync('sha256sum', [join(dir, '.uxtospec/constitution.md')], { encoding: 'utf8' }).split(' ')[0]
    writeFileSync(manifestPath, JSON.stringify({ uxtospec: '0.1.0', files: { ...old, 'constitution.md': oldHash } }))
    const r = cli(dir, ['install'])
    ok(r)
    assert.match(r.stdout, /atualizado\s+\.uxtospec\/constitution\.md/)
  })

  it('avisa quando um problema ou o relatório cita achado ainda em draft', () => {
    const dir = project()
    const w = (p, c) => { mkdirSync(join(dir, p, '..'), { recursive: true }); writeFileSync(join(dir, p), c) }
    w('discover/sources/interviews/processed/a.md', '### F-INT-001 — X\n\nStatus: draft\nOrigem: discover/sources/interviews/raw/a.md\n')
    w('define/problem-statements.md', '### P-01 — Y\n\nOrigem: F-INT-001\n')
    w('discover/discovery-report.md', '# Relatório\n\n1. Dor forte. Evidência: F-INT-001\n')
    const msgs = check(dir).warnings.map((x) => `${x.path}: ${x.message}`).join('\n')
    assert.match(msgs, /problem-statements\.md: P-01 cita F-INT-001, ainda em draft/)
    assert.match(msgs, /discovery-report\.md: cita F-INT-001, ainda em draft/)
  })
})
