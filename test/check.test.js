import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { check, matrix } from '../src/check.js'
import { nextId, parseMarkdown } from '../src/ids.js'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const dirs = []
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

// Projeto fictício com a cadeia completa: raw → F → D → P → V → R.
const VALID = {
  'discover/sources/interviews/raw/2026-11-03_interview_U-04.md': 'Ana Souza: eu refaço a aprovação toda vez.',
  'discover/sources/interviews/processed/2026-11-03-interview-u-04.md': `# Entrevista U-04

### F-INT-001 — Aprovação refeita quando o pedido muda de centro de custo

Participante: U-04 (usuário, analista financeiro)
Status: active

Origem: discover/sources/interviews/raw/2026-11-03_interview_U-04.md (12:40–14:05)
`,
  'discover/sources/support-tickets/processed/tickets.md': `### F-SUP-001 — Tickets de aprovação duplicada

Origem: discover/sources/support-tickets/raw/export.csv (linhas 10–42)
`,
  'discover/divergence-map.md': `### D-001 — Reaprovação não documentada

Classe: hidden-rule
Origem: F-INT-001, F-SUP-001
`,
  'define/problem-statements.md': `### P-01 — Analistas refazem aprovações

Origem: F-INT-001, D-001
`,
  'cycles/2026-12-10-full-redesign/validate/orders/round-01/findings.md': `### V-001 — Aprovação preservada ao trocar o centro de custo

Origem: cycles/2026-12-10-full-redesign/validate/orders/round-01/sessions/processed/s1.md
`,
  'specify/orders/spec.md': `### R-001 — Manter a aprovação ao mudar o centro de custo

Origem: P-01, V-001

\`\`\`markdown
Exemplo de formato (não é referência real): ### F-INT-999 — título
\`\`\`
`,
  'decisions/0001-cycle-scope.md': '# Escopo do ciclo\n\nCita P-01.\n',
}

function project(files = VALID, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-check-'))
  dirs.push(dir)
  for (const [path, content] of Object.entries({ ...files, ...extra })) {
    if (content === null) continue
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    writeFileSync(join(dir, path), content)
  }
  return dir
}

const messages = (list) => list.map((e) => `${e.path}: ${e.message}`).join('\n')

describe('uxtospec check', () => {
  it('aceita uma cadeia completa sem erros nem avisos', () => {
    const r = check(project())
    assert.deepEqual(r.errors, [], messages(r.errors))
    assert.deepEqual(r.warnings, [], messages(r.warnings))
    assert.equal(r.stats.ids, 7) // F×2, D, P, V, R, DEC
  })

  it('ignora exemplos dentro de blocos de código', () => {
    const r = check(project())
    assert.ok(!r.items.has('F-INT-999'))
    assert.ok(!r.errors.some((e) => e.message.includes('F-INT-999')))
  })

  it('detecta ID duplicado (colisão entre branches)', () => {
    const r = check(project(VALID, {
      'discover/sources/interviews/processed/outra.md': '### F-INT-001 — Outro achado\n\nOrigem: discover/sources/interviews/raw/x.md\n',
    }))
    assert.match(messages(r.errors), /F-INT-001 definido mais de uma vez/)
  })

  it('aceita o mesmo requisito no spec-delta do ciclo e na spec canônica', () => {
    const r = check(project(VALID, {
      'cycles/2026-12-10-full-redesign/spec-delta/orders/spec.md': '### R-001 — Manter a aprovação\n\nOrigem: P-01, V-001\n',
    }))
    assert.deepEqual(r.errors, [], messages(r.errors))
  })

  it('detecta referência a ID que não existe', () => {
    const r = check(project(VALID, { 'define/problem-statements.md': '### P-01 — X\n\nOrigem: F-INT-001, F-COD-404\n' }))
    assert.match(messages(r.errors), /F-COD-404 citado, mas não definido/)
  })

  it('exige origem em raw/ para achados', () => {
    let r = check(project(VALID, { 'discover/sources/support-tickets/processed/tickets.md': '### F-SUP-001 — Sem origem\n' }))
    assert.match(messages(r.errors), /F-SUP-001 sem linha "Origem:"/)
    r = check(project(VALID, { 'discover/sources/support-tickets/processed/tickets.md': '### F-SUP-001 — X\n\nOrigem: conversa no corredor\n' }))
    assert.match(messages(r.errors), /F-SUP-001: a origem precisa apontar um caminho em raw\//)
  })

  it('exige classe válida nas divergências', () => {
    const r = check(project(VALID, { 'discover/divergence-map.md': '### D-001 — X\n\nClasse: talvez\nOrigem: F-INT-001\n' }))
    assert.match(messages(r.errors), /D-001 sem classe válida/)
  })

  it('exige evidência nos problemas', () => {
    const r = check(project(VALID, { 'define/problem-statements.md': '### P-01 — Achismo\n\nOrigem: reunião\n' }))
    assert.match(messages(r.errors), /P-01 não cita nenhum achado/)
  })

  it('requisito: sem P nem V é erro; com só um é aviso (TODO(decisão))', () => {
    let r = check(project(VALID, { 'specify/orders/spec.md': '### R-001 — X\n\nOrigem: protótipo\n' }))
    assert.match(messages(r.errors), /R-001 não cita problema \(P\) nem achado de validação \(V\)/)
    r = check(project(VALID, { 'specify/orders/spec.md': '### R-001 — X\n\nOrigem: P-01\n' }))
    assert.deepEqual(r.errors.filter((e) => e.message.startsWith('R-001')), [])
    assert.match(messages(r.warnings), /R-001 cita só o problema \(P\)/)
  })

  it('avisa quando um item nasce fora do lugar do contrato', () => {
    const r = check(project(VALID, {
      'define/problem-statements.md': null,
      'define/problems.md': '### P-01 — X\n\nOrigem: F-INT-001\n',
    }))
    assert.match(messages(r.warnings), /P-01 \(problema\) fora do lugar esperado/)
  })

  it('avisa quando um item ativo cita um item deprecated', () => {
    const r = check(project(VALID, {
      'discover/sources/support-tickets/processed/tickets.md': '### F-SUP-001 — X\n\nStatus: deprecated\nOrigem: discover/sources/support-tickets/raw/a.csv\n',
    }))
    assert.match(messages(r.warnings), /D-001 cita F-SUP-001, que está deprecated/)
  })

  it('acusa nomes da chave local no processado e em caminhos, sem repetir o nome', () => {
    const r = check(project(VALID, {
      '.uxtospec/local/participants.csv': 'code,type,name,contact,consent,discard_by\nU-04,user,Ana Souza,,sim,2027-06-01\nS-02,stakeholder,João Pereira,,sim,2027-06-01\n',
      'discover/sources/interviews/processed/sem-acento.md': '### F-INT-003 — X\n\nSegundo joao pereira…\nOrigem: discover/sources/interviews/raw/b.md\n',
      'discover/sources/interviews/processed/vazou.md': '### F-INT-002 — X\n\nA ana souza disse que…\nOrigem: discover/sources/interviews/raw/a.md\n',
      'discover/sources/interviews/raw/entrevista-ana-souza.md': 'x',
    }))
    const out = messages(r.errors)
    assert.match(out, /vazou\.md: nome do participante U-04 no texto/)
    assert.match(out, /sem-acento\.md: nome do participante S-02 no texto/)
    // O raw/ pode ter o nome no conteúdo, mas nunca no nome do arquivo.
    assert.doesNotMatch(out, /2026-11-03_interview_U-04\.md/)
    assert.match(out, /entrevista-ana-souza\.md: caminho contém o nome do participante U-04/)
    assert.doesNotMatch(out, /Ana Souza/i)
  })

  it('gera a matriz de rastreabilidade', () => {
    const m = matrix(check(project()).items)
    assert.match(m, /\| R-001 \| P-01 \| V-001 \| F-INT-001, F-SUP-001 \|/)
    assert.match(m, /raw\/2026-11-03_interview_U-04\.md/)
  })

  it('pela CLI: código 1 com erro, 0 sem erro', () => {
    const ok = spawnSync(process.execPath, [BIN, 'check', '--dir', project()], { encoding: 'utf8' })
    assert.equal(ok.status, 0, ok.stdout)
    assert.match(ok.stdout, /0 erro\(s\), 0 aviso\(s\)/)
    const bad = spawnSync(process.execPath, [BIN, 'check', '--dir', project(VALID, { 'define/problem-statements.md': '### P-01 — X\n' })], { encoding: 'utf8' })
    assert.equal(bad.status, 1)
  })
})

describe('IDs', () => {
  it('lê título, campos e referências de um item', () => {
    const { items, refs } = parseMarkdown('x.md', '## P-07 — Título\n\n**Origem:** F-INT-012, D-004\nStatus: active\n\n## Outro\n\nCita P-07.\n')
    assert.equal(items.length, 1)
    assert.equal(items[0].title, 'Título')
    assert.equal(items[0].fields.origin, 'F-INT-012, D-004')
    assert.deepEqual(items[0].refs, ['F-INT-012', 'D-004'])
    assert.equal(refs.find((r) => r.id === 'P-07').from, null)
  })

  it('não confunde prefixos parecidos nem pedaços de palavras', () => {
    const { refs } = parseMarkdown('x.md', 'PER-01, P-02, HMW-03, H-04, DEC-0005, D-006, COVID-190, XP-07a\n')
    assert.deepEqual(refs.map((r) => r.id), ['PER-01', 'P-02', 'HMW-03', 'H-04', 'DEC-0005', 'D-006'])
  })

  it('calcula o próximo ID livre por prefixo', () => {
    const ids = ['F-INT-001', 'F-INT-012', 'F-COD-003', 'P-07', 'PER-09', 'DEC-0002']
    assert.equal(nextId('F-INT', ids), 'F-INT-013')
    assert.equal(nextId('F-SUP', ids), 'F-SUP-001')
    assert.equal(nextId('P', ids), 'P-08')
    assert.equal(nextId('DEC', ids), 'DEC-0003')
    assert.throws(() => nextId('F', ids), /código de fonte/i)
    assert.throws(() => nextId('X', ids), /Prefixo desconhecido/)
  })
})
