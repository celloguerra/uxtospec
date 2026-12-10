import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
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

function write(dir, rel, text) {
  mkdirSync(join(dir, rel, '..'), { recursive: true })
  writeFileSync(join(dir, rel), text)
}

/** An installed project with one specified slice and a spec delta for a new capability. */
function project({ status = 'specified' } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-cycle-'))
  dirs.push(dir)
  const r = cli(dir, 'install', '--yes', '--project-type', 'system', '--demand', 'new-feature', '--cycle', CYCLE)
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
    assert.match(r.stdout, /merged\s+cycles\/2026-12-10-test\/spec-delta\/orders\/ → specify\/orders\//)

    const spec = readFileSync(join(dir, 'specify/orders/spec.md'), 'utf8')
    assert.match(spec, /\[problem\]\(\.\.\/\.\.\/define\/problem-statements\.md#p-01\)/)
    assert.match(spec, /\[payments\]\(\.\.\/payments\/spec\.md\)/)
    assert.match(spec, /## History[\s\S]*\| 2026-12-10-test \| Created from the cycle's spec delta \|/)
    assert.match(readFileSync(join(dir, 'specify/orders/behavior-record.md'), 'utf8'), /\[Spec\]\(spec\.md#requirements\)/)
    assert.ok(existsSync(join(dir, 'specify/payments/spec.md')))
    // The delta stays in the cycle as an audit trail.
    assert.ok(existsSync(join(dir, `cycles/${CYCLE}/spec-delta/orders/spec.md`)))

    const yaml = readFileSync(join(dir, `cycles/${CYCLE}/cycle.yaml`), 'utf8')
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
    assert.match(readFileSync(join(dir, `cycles/${CYCLE}/cycle.yaml`), 'utf8'), /^status: active/m)
  })

  it('refuses a delta for a capability that already exists in specify/', () => {
    const dir = project()
    write(dir, 'specify/orders/spec.md', '# Spec: orders\n')
    const r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /specify\/ already has orders/)
    assert.ok(!existsSync(join(dir, 'specify/payments')))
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
