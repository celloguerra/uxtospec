import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { check, itemIndex, matrix } from '../src/check.js'
import { nextId, parseMarkdown } from '../src/ids.js'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const dirs = []
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

// Fictional project with the full chain: raw → F → D → P → V → R.
const VALID = {
  'discover/sources/interviews/raw/2026-11-03_interview_U-04.md': 'Ana Souza: I redo the approval every time.',
  'discover/sources/interviews/processed/2026-11-03-interview-u-04.md': `# Interview U-04

### F-INT-001 — Approval redone when the order changes cost center

Participant: U-04 (user, financial analyst)
Status: active

Origin: discover/sources/interviews/raw/2026-11-03_interview_U-04.md (12:40–14:05)
`,
  'discover/sources/support-tickets/processed/tickets.md': `### F-SUP-001 — Duplicate approval tickets

Origin: discover/sources/support-tickets/raw/export.csv (lines 10–42)
`,
  'discover/divergence-map.md': `### D-001 — Undocumented re-approval

Class: hidden-rule
Origin: F-INT-001, F-SUP-001
`,
  'define/problem-statements.md': `### P-01 — Analysts redo approvals

Origin: F-INT-001, D-001
`,
  'cycles/2026-12-10-full-redesign/validate/orders/round-01/findings.md': `### V-001 — Approval kept when changing the cost center

Origin: cycles/2026-12-10-full-redesign/validate/orders/round-01/sessions/processed/s1.md
`,
  'specify/orders/spec.md': `### R-001 — Keep the approval when the cost center changes

Origin: P-01, V-001

\`\`\`markdown
Format example (not a real reference): ### F-INT-999 — title
\`\`\`
`,
  'decisions/0001-cycle-scope.md': '# Cycle scope\n\nCites P-01.\n',
}

function project(files = VALID, extra = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-check-'))
  dirs.push(dir)
  // The project's work lives in uxtospec/; the participant key stays in .uxtospec/local/.
  for (const [path, content] of Object.entries({ ...files, ...extra })) {
    if (content === null) continue
    const target = path.startsWith('.uxtospec/') ? join(dir, path) : join(dir, 'uxtospec', path)
    mkdirSync(dirname(target), { recursive: true })
    writeFileSync(target, content)
  }
  return dir
}

const messages = (list) => list.map((e) => `${e.path}: ${e.message}`).join('\n')

describe('uxtospec check', () => {
  it('accepts a full chain with no errors or warnings', () => {
    const r = check(project())
    assert.deepEqual(r.errors, [], messages(r.errors))
    assert.deepEqual(r.warnings, [], messages(r.warnings))
    assert.equal(r.stats.ids, 7) // F×2, D, P, V, R, DEC
  })

  it('ignores examples inside code blocks', () => {
    const r = check(project())
    assert.ok(!r.items.has('F-INT-999'))
    assert.ok(!r.errors.some((e) => e.message.includes('F-INT-999')))
  })

  it('detects a duplicate ID (collision between branches)', () => {
    const r = check(project(VALID, {
      'discover/sources/interviews/processed/other.md': '### F-INT-001 — Another finding\n\nOrigin: discover/sources/interviews/raw/x.md\n',
    }))
    assert.match(messages(r.errors), /F-INT-001 defined more than once/)
  })

  it('accepts the same requirement in the cycle spec-delta and in the canonical spec', () => {
    const r = check(project(VALID, {
      'cycles/2026-12-10-full-redesign/spec-delta/orders/spec.md': '### R-001 — Keep the approval\n\nOrigin: P-01, V-001\n',
    }))
    assert.deepEqual(r.errors, [], messages(r.errors))
  })

  it('detects a reference to an ID that does not exist', () => {
    const r = check(project(VALID, { 'define/problem-statements.md': '### P-01 — X\n\nOrigin: F-INT-001, F-COD-404\n' }))
    assert.match(messages(r.errors), /F-COD-404 cited, but not defined/)
  })

  it('requires an origin in raw/ for findings', () => {
    let r = check(project(VALID, { 'discover/sources/support-tickets/processed/tickets.md': '### F-SUP-001 — No origin\n' }))
    assert.match(messages(r.errors), /F-SUP-001 has no "Origin:" line/)
    r = check(project(VALID, { 'discover/sources/support-tickets/processed/tickets.md': '### F-SUP-001 — X\n\nOrigin: hallway chat\n' }))
    assert.match(messages(r.errors), /F-SUP-001: the origin must point to a path in raw\//)
  })

  it('requires a valid class on divergences', () => {
    const r = check(project(VALID, { 'discover/divergence-map.md': '### D-001 — X\n\nClass: maybe\nOrigin: F-INT-001\n' }))
    assert.match(messages(r.errors), /D-001 has no valid class/)
  })

  it('requires evidence on problems', () => {
    const r = check(project(VALID, { 'define/problem-statements.md': '### P-01 — Hunch\n\nOrigin: meeting\n' }))
    assert.match(messages(r.errors), /P-01 cites no finding/)
  })

  it('accepts a problem revealed in user testing, citing the validation finding', () => {
    const r = check(project(VALID, { 'define/problem-statements.md': '### P-01 — X\n\nOrigin: F-INT-001\n\n### P-02 — From the test\n\nOrigin: V-001\n' }))
    assert.deepEqual(r.errors.filter((e) => e.message.startsWith('P-02')), [])
  })

  it('requirement: P is required; V is required unless a justified exception is given', () => {
    let r = check(project(VALID, { 'specify/orders/spec.md': '### R-001 — X\n\nOrigin: V-001\n' }))
    assert.match(messages(r.errors), /R-001 cites no problem \(P\)/)
    r = check(project(VALID, { 'specify/orders/spec.md': '### R-001 — X\n\nOrigin: P-01\n' }))
    assert.match(messages(r.errors), /R-001 cites no validation finding \(V\)/)
    r = check(project(VALID, { 'specify/orders/spec.md': '### R-001 — X\n\nOrigin: P-01\nUnvalidated: legal rule\n' }))
    assert.deepEqual(r.errors.filter((e) => e.message.startsWith('R-001')), [])
    assert.match(messages(r.warnings), /R-001 is not validated \(legal rule\)/)
    assert.match(matrix(r.items), /\| R-001 \| P-01 \| not validated: legal rule \|/)
  })

  it('warns when an item is born outside the place in the contract', () => {
    const r = check(project(VALID, {
      'define/problem-statements.md': null,
      'define/problems.md': '### P-01 — X\n\nOrigin: F-INT-001\n',
    }))
    assert.match(messages(r.warnings), /P-01 \(problem\) outside the place expected/)
  })

  it('user flow: cites framing, never a requirement, and lives in define/user-flows/', () => {
    const ok = check(project(VALID, {
      'define/user-flows/uf-01-approve.md': '# User flow: approve\n\n### UF-01 — Analyst approves an order\n\nStatus: active\nOrigin: P-01\n',
    }))
    assert.deepEqual(ok.errors, [], messages(ok.errors))
    assert.deepEqual(ok.warnings, [], messages(ok.warnings))
    assert.equal(ok.items.get('UF-01')[0].type, 'UF')

    const bad = check(project(VALID, {
      'define/user-flows/uf-01-approve.md': '### UF-01 — No framing\n\nOrigin: F-INT-001\n\n### UF-02 — Cites a requirement\n\nOrigin: P-01, R-001\n\n### UF-03 — No origin\n',
      'define/process-map/fl-01-orders.md': '### FL-01 — Orders\n\nOrigin: D-001\n',
      'define/flows.md': '### UF-04 — Elsewhere\n\nOrigin: P-01\n',
    }))
    const w = messages(bad.warnings)
    assert.match(w, /UF-01 \(user flow\) cites no framing item \(P, M, XP, HMW\)/)
    assert.match(w, /UF-02 \(user flow\) cites R-001\. A solution cites framing, never a requirement/)
    assert.match(w, /UF-03 has no "Origin:" line/)
    assert.match(w, /FL-01 \(process flow\) cites no framing item/)
    assert.match(w, /UF-04 \(user flow\) outside the place expected/)
    assert.deepEqual(bad.errors, [], messages(bad.errors))
  })

  it('priority of a requirement and confidence of a persona take a closed set of values', () => {
    const r = check(project(VALID, {
      'specify/orders/spec.md': '### R-001 — Keep\n\nPriority: must\nOrigin: P-01, V-001\n\n### R-002 — Other\n\nPriority: urgent\nOrigin: P-01, V-001\n',
      'discover/artifacts/personas/PER-01.md': '# PER-01 — Analyst\n\nConfidence: evidenced\nOrigin: F-INT-001\n',
      'discover/artifacts/personas/PER-02.md': '# PER-02 — Buyer\n\nConfidence: evidenced\nOrigin: P-01\n',
      'discover/artifacts/personas/PER-03.md': '# PER-03 — Guess\n\nConfidence: assumed\nOrigin: P-01\n',
      'discover/artifacts/personas/PER-04.md': '# PER-04 — Odd\n\nConfidence: maybe\nOrigin: F-INT-001\n',
    }))
    const e = messages(r.errors)
    assert.match(e, /R-002 has an invalid priority "urgent"\. Use "Priority: must \| should \| could"/)
    assert.match(e, /PER-04 has an invalid confidence "maybe"/)
    assert.doesNotMatch(e, /R-001|PER-01|PER-02|PER-03/)
    const w = messages(r.warnings)
    assert.match(w, /PER-02 is "evidenced" but cites no finding \(F\) or divergence \(D\)/)
    assert.doesNotMatch(w, /PER-03 is/)
    const idx = itemIndex(r.items).items
    assert.equal(idx.find((i) => i.id === 'R-001').priority, 'must')
    assert.equal(idx.find((i) => i.id === 'PER-03').confidence, 'assumed')
  })

  it('warns when an active item cites a deprecated item', () => {
    const r = check(project(VALID, {
      'discover/sources/support-tickets/processed/tickets.md': '### F-SUP-001 — X\n\nStatus: deprecated\nOrigin: discover/sources/support-tickets/raw/a.csv\n',
    }))
    assert.match(messages(r.warnings), /D-001 cites F-SUP-001, which is deprecated/)
  })

  it('flags names from the local key in processed files and in paths, without repeating the name', () => {
    const r = check(project(VALID, {
      '.uxtospec/local/participants.csv': 'code,type,name,contact,consent,discard_by\nU-04,user,Ana Souza,,yes,2027-06-01\nS-02,stakeholder,João Pereira,,yes,2027-06-01\n',
      'discover/sources/interviews/processed/no-accent.md': '### F-INT-003 — X\n\nAccording to joao pereira…\nOrigin: discover/sources/interviews/raw/b.md\n',
      'discover/sources/interviews/processed/leaked.md': '### F-INT-002 — X\n\nana souza said that…\nOrigin: discover/sources/interviews/raw/a.md\n',
      'discover/sources/interviews/raw/interview-ana-souza.md': 'x',
    }))
    const out = messages(r.errors)
    assert.match(out, /leaked\.md: name of participant U-04 in the text/)
    assert.match(out, /no-accent\.md: name of participant S-02 in the text/)
    // raw/ may have the name in the content, but never in the file name.
    assert.doesNotMatch(out, /2026-11-03_interview_U-04\.md/)
    assert.match(out, /interview-ana-souza\.md: path contains the name of participant U-04/)
    assert.doesNotMatch(out, /Ana Souza/i)
  })

  it('builds the traceability matrix', () => {
    const m = matrix(check(project()).items)
    assert.match(m, /\| R-001 \| P-01 \| V-001 \| F-INT-001, F-SUP-001 \|/)
    assert.match(m, /raw\/2026-11-03_interview_U-04\.md/)
  })

  it('builds the index of every item, canonical copy first', () => {
    const idx = itemIndex(check(project(VALID, {
      'cycles/2026-12-10-full-redesign/spec-delta/orders/spec.md': '### R-001 — Keep the approval\n\nOrigin: P-01, V-001\n',
    })).items)
    assert.equal(idx.format, 1)
    assert.deepEqual(idx.items.map((i) => i.id), ['D-001', 'DEC-0001', 'F-INT-001', 'F-SUP-001', 'P-01', 'R-001', 'V-001'])
    const r = idx.items.find((i) => i.id === 'R-001')
    assert.deepEqual(r, {
      id: 'R-001',
      type: 'R',
      label: 'requirement',
      title: 'Keep the approval when the cost center changes',
      status: null,
      origin: 'P-01, V-001',
      originIds: ['P-01', 'V-001'],
      priority: null,
      confidence: null,
      path: 'specify/orders/spec.md',
      line: 1,
      copies: ['cycles/2026-12-10-full-redesign/spec-delta/orders/spec.md'],
    })
    assert.equal(idx.items.find((i) => i.id === 'F-INT-001').status, 'active')
  })

  it('through the CLI, --index prints only JSON on stdout', () => {
    const r = spawnSync(process.execPath, [BIN, 'check', '--index', '--dir', project()], { encoding: 'utf8' })
    assert.equal(r.status, 0, r.stderr)
    assert.equal(JSON.parse(r.stdout).items.length, 7)
    assert.match(r.stderr, /0 error\(s\), 0 warning\(s\)/)
  })

  it('through the CLI: exit code 1 with an error, 0 without', () => {
    const ok = spawnSync(process.execPath, [BIN, 'check', '--dir', project()], { encoding: 'utf8' })
    assert.equal(ok.status, 0, ok.stdout)
    assert.match(ok.stdout, /0 error\(s\), 0 warning\(s\)/)
    const bad = spawnSync(process.execPath, [BIN, 'check', '--dir', project(VALID, { 'define/problem-statements.md': '### P-01 — X\n' })], { encoding: 'utf8' })
    assert.equal(bad.status, 1)
  })

  it('warns about a decision file named outside the folder contract', () => {
    const dir = project(VALID, { 'decisions/0001-cycle-scope.md': null, 'decisions/DEC-0001-cycle-scope.md': '# DEC-0001 — Cycle scope\n\nCites P-01.\n', 'decisions/notes.md': '# Notes\n' })
    const { warnings } = check(dir)
    const named = warnings.find((w) => w.path === 'decisions/DEC-0001-cycle-scope.md')
    assert.match(named?.message ?? '', /Rename it to decisions\/0001-cycle-scope\.md/)
    assert.match(warnings.find((w) => w.path === 'decisions/notes.md')?.message ?? '', /NNNN-<slug>\.md/)
    assert.equal(check(project()).warnings.length, 0)
  })
})

describe('project root', () => {
  const run = (cwd, ...args) => spawnSync(process.execPath, [BIN, ...args], { cwd, encoding: 'utf8' })

  it('next-id from uxtospec/ or deeper sees the whole project', () => {
    const dir = project(VALID, { 'config.yaml': 'language: en\n' })
    for (const cwd of [dir, join(dir, 'uxtospec'), join(dir, 'uxtospec', 'decisions')]) {
      const r = run(cwd, 'next-id', 'DEC')
      assert.equal(r.status, 0, r.stderr)
      assert.equal(r.stdout.trim(), 'DEC-0002')
    }
  })

  it('outside any project, next-id and check fail instead of starting from 0001', () => {
    const empty = mkdtempSync(join(tmpdir(), 'uxtospec-none-'))
    dirs.push(empty)
    for (const args of [['next-id', 'DEC'], ['check']]) {
      const r = run(empty, ...args)
      assert.equal(r.status, 1)
      assert.equal(r.stdout, '')
      assert.match(r.stderr, /No UXtoSpec project in this folder or above it/)
    }
  })
})

describe('IDs', () => {
  it('reads the title, fields and references of an item', () => {
    const { items, refs } = parseMarkdown('x.md', '## P-07 — Title\n\n**Origin:** F-INT-012, D-004\nStatus: active\n\n## Other\n\nCites P-07.\n')
    assert.equal(items.length, 1)
    assert.equal(items[0].title, 'Title')
    assert.equal(items[0].fields.origin, 'F-INT-012, D-004')
    assert.deepEqual(items[0].refs, ['F-INT-012', 'D-004'])
    assert.equal(refs.find((r) => r.id === 'P-07').from, null)
  })

  it('still accepts the legacy Portuguese field names Origem: and Classe:', () => {
    const { items } = parseMarkdown('x.md', '## D-001 — Legacy\n\nClasse: gap\n**Origem:** F-INT-001, F-SUP-001\n')
    assert.equal(items[0].fields.class, 'gap')
    assert.equal(items[0].fields.origin, 'F-INT-001, F-SUP-001')
  })

  it('does not confuse similar prefixes or pieces of words', () => {
    const { refs } = parseMarkdown('x.md', 'PER-01, P-02, HMW-03, H-04, DEC-0005, D-006, COVID-190, XP-07a, UF-08, UF-INT-001\n')
    assert.deepEqual(refs.map((r) => r.id), ['PER-01', 'P-02', 'HMW-03', 'H-04', 'DEC-0005', 'D-006', 'UF-08'])
  })

  it('computes the next free ID per prefix', () => {
    const ids = ['F-INT-001', 'F-INT-012', 'F-COD-003', 'P-07', 'PER-09', 'DEC-0002']
    assert.equal(nextId('F-INT', ids), 'F-INT-013')
    assert.equal(nextId('F-SUP', ids), 'F-SUP-001')
    assert.equal(nextId('P', ids), 'P-08')
    assert.equal(nextId('DEC', ids), 'DEC-0003')
    assert.equal(nextId('UF', ids), 'UF-01')
    assert.throws(() => nextId('F', ids), /source code/i)
    assert.throws(() => nextId('X', ids), /Unknown prefix/)
  })
})
