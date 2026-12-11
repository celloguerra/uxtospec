import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { relink } from '../src/cycle.js'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const CYCLE = '2026-12-10-test'
const dirs = []
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

const cli = (dir, ...args) => spawnSync(process.execPath, [BIN, ...args, '--dir', dir], { encoding: 'utf8' })

// The project's work lives in uxtospec/.
function write(dir, rel, text) {
  mkdirSync(join(dir, 'uxtospec', rel, '..'), { recursive: true })
  writeFileSync(join(dir, 'uxtospec', rel), text)
}

/** An installed project with one specified slice and a spec delta for a new capability. */
function project({ status = 'specified' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-cycle-'))
  dirs.push(dir)
  let r = cli(dir, 'install', '--yes', '--lang', 'en')
  assert.equal(r.status, 0, r.stderr)
  r = cli(dir, 'cycle', 'new', CYCLE, '--demand', 'new-feature')
  assert.equal(r.status, 0, r.stderr)
  const c = `cycles/${CYCLE}`
  write(dir, 'discover/sources/interviews/processed/f.md', '# F\n\n### F-INT-001 — Calls all day\n\nStatus: active\n\nOrigin: discover/sources/interviews/raw/2026-11-03_interview_U-01.md (00:01:00)\n')
  write(dir, 'define/problem-statements.md', '# Problems\n\n### P-01 — Calls\n\nStatus: active\n\nOrigin: F-INT-001\n')
  write(dir, `${c}/slices/demo.md`, `# Slice: demo\n\nStatus: ${status}\n`)
  write(dir, `${c}/validate/demo/round-01/findings.md`, '# Findings\n\n### V-001 — Works\n\nSeverity: 0\n\nOrigin: P-01\n')
  write(
    dir,
    `${c}/spec-delta/orders/spec.md`,
    '# Spec: orders\n\nSee the [problem](../../../../define/problem-statements.md#p-01) and [payments](../payments/spec.md).\n\n### R-001 — Order\n\nStatus: active\n\nOrigin: P-01, V-001\n\n### Q-01 — Channel?\n\nStatus: open\n\nOrigin: R-001\n',
  )
  write(dir, `${c}/spec-delta/orders/behavior-record.md`, '# Behavior record\n\n[Spec](spec.md#requirements)\n')
  write(dir, `${c}/spec-delta/payments/spec.md`, '# Spec: payments\n\n### R-002 — Pay\n\nStatus: active\nUnvalidated: legal rule\n\nOrigin: P-01\n')
  return dir
}

describe('uxtospec cycle close', () => {
  it('merges each new capability into specify/, fixes links and closes the cycle', () => {
    const dir = project()
    const r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /merged\s+uxtospec\/cycles\/2026-12-10-test\/spec-delta\/orders\/ → uxtospec\/specify\/orders\//)

    const spec = readFileSync(join(dir, 'uxtospec/specify/orders/spec.md'), 'utf8')
    assert.match(spec, /\[problem\]\(\.\.\/\.\.\/define\/problem-statements\.md#p-01\)/)
    assert.match(spec, /\[payments\]\(\.\.\/payments\/spec\.md\)/)
    assert.match(spec, /## History[\s\S]*\| 2026-12-10-test \| Created from the cycle's spec delta \|/)
    assert.match(readFileSync(join(dir, 'uxtospec/specify/orders/behavior-record.md'), 'utf8'), /\[Spec\]\(spec\.md#requirements\)/)
    assert.ok(existsSync(join(dir, 'uxtospec/specify/payments/spec.md')))
    // The delta stays in the cycle as an audit trail.
    assert.ok(existsSync(join(dir, `uxtospec/cycles/${CYCLE}/spec-delta/orders/spec.md`)))

    const yaml = readFileSync(join(dir, `uxtospec/cycles/${CYCLE}/cycle.yaml`), 'utf8')
    assert.match(yaml, /^status: closed/m)
    assert.match(yaml, /^closed: \d{4}-\d{2}-\d{2}$/m)

    // R and Q now appear in the delta and in specify/: not a duplicate.
    const c = cli(dir, 'check')
    assert.equal(c.status, 0, c.stdout + c.stderr)
    assert.match(c.stdout, /0 error\(s\)/)
    // Each rule is checked once, on the canonical copy.
    assert.doesNotMatch(c.stdout, /spec-delta/)

    // Nothing is active any more.
    const again = cli(dir, 'cycle', 'close')
    assert.equal(again.status, 1)
    assert.match(again.stderr, /No active cycle/)
  })

  it('refuses while a slice is not specified', () => {
    const dir = project({ status: 'validating' })
    const r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Not every slice is specified: demo \(validating\)/)
    assert.match(readFileSync(join(dir, `uxtospec/cycles/${CYCLE}/cycle.yaml`), 'utf8'), /^status: active/m)
  })

  it('refuses a delta for a capability that already exists in specify/', () => {
    const dir = project()
    write(dir, 'specify/orders/spec.md', '# Spec: orders\n')
    const r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /specify\/ already has orders/)
    assert.ok(!existsSync(join(dir, 'uxtospec/specify/payments')))
  })

  it('refuses while check finds errors', () => {
    const dir = project()
    write(dir, 'define/notes.md', '# Notes\n\nSee P-99.\n')
    const r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /check finds 1 error/)
  })

  it('a Q defined twice outside a merged spec is still a duplicate', () => {
    const dir = project()
    write(dir, 'define/questions.md', '# Q\n\n### Q-01 — Again\n\nStatus: open\n\nOrigin: P-01\n')
    const r = cli(dir, 'check')
    assert.equal(r.status, 1)
    assert.match(r.stdout, /Q-01 defined more than once/)
  })
})

describe('relink', () => {
  it('leaves absolute, external and anchor links alone', () => {
    const text = '[a](https://x.org) [b](#top) [c](/abs.md) [d](mailto:x@example.com)'
    assert.equal(relink(text, 'cycles/c/spec-delta/x', 'specify/x', 'cycles/c/spec-delta'), text)
  })
})

describe('uxtospec cycle new and status', () => {
  function fresh() {
    const dir = mkdtempSync(join(tmpdir(), 'uxtospec-status-'))
    dirs.push(dir)
    assert.equal(cli(dir, 'install', '--yes', '--lang', 'pt-BR').status, 0)
    return dir
  }

  it('opens one cycle at a time, with only its cycle.yaml', () => {
    const dir = fresh()
    let r = cli(dir, 'cycle', 'new', 'user-registration', '--demand', 'new-feature', '--title', 'Cadastro de usuário', '--goal', 'Trava no passo #2')
    assert.equal(r.status, 0, r.stderr)
    const id = readdirSync(join(dir, 'uxtospec/cycles'))[0]
    assert.match(id, /^\d{4}-\d{2}-\d{2}-user-registration$/)
    assert.deepEqual(readdirSync(join(dir, 'uxtospec/cycles', id)), ['cycle.yaml'])
    const yaml = readFileSync(join(dir, 'uxtospec/cycles', id, 'cycle.yaml'), 'utf8')
    assert.match(yaml, /^title: "Cadastro de usuário"$/m)
    assert.match(yaml, /^goal: "Trava no passo #2"$/m)
    assert.match(yaml, /^track: full\s/m)
    assert.match(yaml, /^status: active\s/m)

    r = cli(dir, 'cycle', 'new', 'other', '--demand', 'adjustment')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /still active/)
    assert.equal(cli(dir, 'cycle', 'new', 'Bad Slug', '--demand', 'adjustment').status, 1)
    assert.match(cli(dir, 'cycle', 'new', 'x').stderr, /--demand/)

    const green = mkdtempSync(join(tmpdir(), 'uxtospec-green-'))
    dirs.push(green)
    assert.equal(cli(green, 'install', '--yes', '--terrain', 'greenfield').status, 0)
    assert.match(cli(green, 'cycle', 'new', 'shop', '--demand', 'adjustment').stderr, /always a new product/)
    assert.equal(cli(green, 'cycle', 'new', 'shop', '--demand', 'new-product').status, 0)
  })

  it('reads the stage from the files, with no state file', () => {
    const dir = fresh()
    let r = cli(dir, 'status')
    assert.match(r.stdout, /Cycle {3}none active/)
    assert.match(r.stdout, /\/uxtospec new/)

    cli(dir, 'cycle', 'new', CYCLE, '--demand', 'full-redesign', '--title', 'Schedule')
    r = cli(dir, 'status')
    assert.match(r.stdout, /UXtoSpec · Existing system · whole system · web application/)
    assert.match(r.stdout, /Cycle {3}2026-12-10-test · Schedule \(full redesign\)/)
    assert.match(r.stdout, /Stage {3}● Discover → Define → Prototype → Validate → Specify/)

    // A placeholder is not a validation; a filled line is.
    write(dir, 'discover/discovery-report.md', '# Report\n\nValidated: <!-- YYYY-MM-DD by <role> -->\n')
    assert.match(cli(dir, 'status').stdout, /● Discover/)
    write(dir, 'discover/discovery-report.md', '# Report\n\nValidated: 2026-12-11 by designer\n')
    assert.match(cli(dir, 'status').stdout, /✔ Discover → ● Define/)

    write(dir, `cycles/${CYCLE}/definition.md`, '# Definition\n\nValidated: 2026-12-12 by designer\n')
    assert.match(cli(dir, 'status').stdout, /✔ Define → ● Prototype/)

    const plan = (a, b) => `# Slicing plan\n\n| # | Slice | Problems | Flows | Depends on | Status |\n| --- | --- | --- | --- | --- | --- |\n| 1 | [orders](slices/orders.md) | P-01 | FL-01 | — | ${a} |\n| 2 | [billing](slices/billing.md) | P-02 | FL-01 | orders | ${b} |\n`
    write(dir, `cycles/${CYCLE}/slicing-plan.md`, plan('validating', 'planned'))
    r = cli(dir, 'status')
    assert.match(r.stdout, /● Prototype/)
    assert.match(r.stdout, /Slices {2}orders \(validating\), billing \(planned\)/)
    write(dir, `cycles/${CYCLE}/slicing-plan.md`, plan('specified', 'approved'))
    assert.match(cli(dir, 'status').stdout, /✔ Validate → ● Specify/)
    write(dir, `cycles/${CYCLE}/slicing-plan.md`, plan('specified', 'specified'))
    r = cli(dir, 'status')
    assert.match(r.stdout, /✔ Specify/)
    assert.match(r.stdout, /close the cycle/)
  })
})
