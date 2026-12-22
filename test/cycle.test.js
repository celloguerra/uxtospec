import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { relink } from '../src/cycle.js'
import { addHistory, applyDelta, deltaRequirements } from '../src/delta.js'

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

/** Lists the slices in the cycle's cycle.yaml, in order (decision #46). */
function listSlices(dir, ...slugs) {
  const path = join(dir, 'uxtospec', 'cycles', CYCLE, 'cycle.yaml')
  writeFileSync(path, readFileSync(path, 'utf8').replace(/^slices:.*$/m, `slices: [${slugs.join(', ')}]`))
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
  listSlices(dir, 'demo')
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

const CANONICAL = `# Spec: orders

## Context and problem

See P-01.

## Requirements and acceptance criteria

### R-001 — Order placed by phone

Status: active

Origin: P-01, V-001

### R-003 — Fax orders

Status: active

Origin: P-01, V-001

## Business rules

1. Untouched rule.

## States and exceptions

Old states.

## History

| Date | Cycle | Change |
| --- | --- | --- |
| 2026-11-01 | 2026-11-01-first | Created from the cycle's spec delta |
`

const DELTA = `# Spec delta: orders

Cycle: ${CYCLE}. Delta type: changes to an existing capability

## Added requirements

### R-004 — Cancel an order

Status: active

Origin: P-01, V-001

## Modified requirements

### R-001 — Order with delivery date

Status: active

Origin: P-01, V-001

## Removed requirements

### R-003 — Fax orders

Reason: no one uses fax (V-001)

## States and exceptions

New states. See the [problem](../../../../define/problem-statements.md#p-01).
`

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

  it('a deferred slice leaves the cycle through a decision, and becomes the next cycle\'s backlog', () => {
    const dir = project()
    listSlices(dir, 'demo', 'later')
    write(dir, `cycles/${CYCLE}/slices/later.md`, '# Slice: later\n\nStatus: deferred\n\nDeferred by DEC-0001, in prose.\n')
    let r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Deferred slice without a decision: later\. Add "Deferred by: DEC-NNNN"/)

    write(dir, 'decisions/0001-defer-later.md', '# Defer the later slice\n\nStatus: accepted\n')
    write(dir, `cycles/${CYCLE}/slices/later.md`, '# Slice: later\n\nStatus: deferred\nDeferred by: DEC-0001\n')
    r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 0, r.stderr)
    // The plan's table is regenerated before the folder freezes.
    assert.match(r.stdout, /regenerated the table\s+uxtospec\/cycles\/2026-12-10-test\/slicing-plan\.md/)
    const plan = readFileSync(join(dir, `uxtospec/cycles/${CYCLE}/slicing-plan.md`), 'utf8')
    assert.match(plan, /\| 1 \| \[demo\]\(slices\/demo\.md\) \| — \| — \| — \| specified \|\n\| 2 \| \[later\]\(slices\/later\.md\) \| — \| — \| — \| deferred \(DEC-0001\) \|/)
    r = cli(dir, 'cycle', 'new', 'next', '--demand', 'adjustment')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, new RegExp(`Backlog from ${CYCLE} \\(waived artifacts and deferred slices\\):\\n  slice later: deferred`))
  })

  it('refuses while a slice has no valid status, and with a plan in the old format', () => {
    const dir = project({ status: 'aprovado' })
    let r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Not every slice is specified: demo \(planned: invalid status "aprovado"\)/)

    write(dir, `cycles/${CYCLE}/slices/demo.md`, '# Slice: demo\n\nStatus: specified\n')
    write(dir, `cycles/${CYCLE}/slicing-plan.md`, '# Plan\n\n| Order | Slice | Status |\n| --- | --- | --- |\n| 1 | demo | specified |\n')
    r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /old format \(a table written by hand\)\. Run uxtospec slice sync first/)
    // Nothing was merged.
    assert.ok(!existsSync(join(dir, 'uxtospec/specify/orders')))
  })

  it('applies a delta to an existing capability: added, modified, removed and replaced sections', () => {
    const dir = project()
    write(dir, 'specify/orders/spec.md', CANONICAL)
    write(dir, 'specify/orders/behavior-record.md', '# Behavior record\n\n## States\n\n| Scenario | What the person sees |\n| --- | --- |\n| empty | Nothing yet |\n\n## Interface copy\n\nOld copy.\n')
    write(dir, `cycles/${CYCLE}/spec-delta/orders/spec.md`, DELTA)
    write(dir, `cycles/${CYCLE}/spec-delta/orders/behavior-record.md`, '# Behavior record\n\n## States\n\n| Scenario | What the person sees |\n| --- | --- |\n| empty | An empty list and a button |\n')

    const before = cli(dir, 'check')
    assert.equal(before.status, 0, before.stdout + before.stderr)

    const r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /specify\/orders\/ \(1 added, 1 modified, 1 removed; replaced: States and exceptions\)/)

    const spec = readFileSync(join(dir, 'uxtospec/specify/orders/spec.md'), 'utf8')
    // Modified: the whole block is replaced.
    assert.match(spec, /### R-001 — Order with delivery date\n\nStatus: active\n\nOrigin: P-01, V-001\n/)
    assert.doesNotMatch(spec, /Order placed by phone/)
    // Removed: kept, deprecated, with the reason.
    assert.match(spec, /### R-003 — Fax orders\n\nStatus: deprecated\nReason: no one uses fax \(V-001\)\n\nOrigin: P-01, V-001\n/)
    // Added: at the end of the requirements section, before the next section.
    assert.match(spec, /Fax orders[\s\S]*### R-004 — Cancel an order[\s\S]*Origin: P-01, V-001\n\n## Business rules\n\n1\. Untouched rule\.\n/)
    // Replaced section, and the section absent from the delta stays.
    assert.match(spec, /## States and exceptions\n\nNew states\. /)
    assert.doesNotMatch(spec, /Old states/)
    // Link rewritten for the new depth.
    assert.match(spec, /\[problem\]\(\.\.\/\.\.\/define\/problem-statements\.md#p-01\)/)
    // History: the first row stays, the new one says what changed.
    assert.match(spec, /\| 2026-11-01 \| 2026-11-01-first \| Created from the cycle's spec delta \|\n\| \d{4}-\d{2}-\d{2} \| 2026-12-10-test \| 1 added, 1 modified, 1 removed; replaced: States and exceptions \|/)
    assert.doesNotMatch(spec, /Added requirements|Spec delta/)

    const record = readFileSync(join(dir, 'uxtospec/specify/orders/behavior-record.md'), 'utf8')
    assert.match(record, /An empty list and a button/)
    assert.match(record, /## Interface copy\n\nOld copy\./)
    // The new capability in the same cycle is still copied whole.
    assert.ok(existsSync(join(dir, 'uxtospec/specify/payments/spec.md')))

    const after = cli(dir, 'check')
    assert.equal(after.status, 0, after.stdout + after.stderr)
    assert.doesNotMatch(after.stdout, /spec-delta/)
  })

  it('a content spec delta replaces only the screens that change', () => {
    const dir = project()
    write(dir, 'specify/orders/spec.md', CANONICAL)
    write(dir, 'specify/orders/content-spec.md', '# Content spec: orders\n\n## Tone\n\nPlain.\n\n## Order list\n\n| Element | Text |\n| --- | --- |\n| title | Orders |\n\n## Order detail\n\n| Element | Text |\n| --- | --- |\n| title | Order |\n')
    write(dir, `cycles/${CYCLE}/spec-delta/orders/spec.md`, '# Spec delta: orders\n\n## Business rules\n\n1. Untouched rule.\n')
    write(dir, `cycles/${CYCLE}/spec-delta/orders/content-spec.md`, '# Content spec delta: orders\n\n## Order detail\n\n| Element | Text |\n| --- | --- |\n| title | Order details |\n')
    const r = cli(dir, 'cycle', 'close')
    assert.equal(r.status, 0, r.stderr)
    const copy = readFileSync(join(dir, 'uxtospec/specify/orders/content-spec.md'), 'utf8')
    assert.match(copy, /## Tone\n\nPlain\.\n\n## Order list\n[\s\S]*\| title \| Orders \|\n\n## Order detail\n[\s\S]*\| title \| Order details \|\n$/)
    assert.doesNotMatch(copy, /Content spec delta|\| title \| Order \|/)
  })

  it('check: a delta for an existing capability must place and point every requirement', () => {
    const dir = project()
    write(dir, 'specify/orders/spec.md', CANONICAL)
    write(
      dir,
      `cycles/${CYCLE}/spec-delta/orders/spec.md`,
      '# Spec delta: orders\n\n### R-005 — Loose\n\nStatus: active\n\nOrigin: P-01, V-001\n\n## Added requirements\n\n### R-001 — Again\n\nStatus: active\n\nOrigin: P-01, V-001\n\n## Modified requirements\n\n### R-002 — Not in orders\n\nStatus: active\n\nOrigin: P-01, V-001\n\n## Removed requirements\n\n### R-003 — Fax orders\n\nStatus: active\n\n## Requisitos adicionados\n\n### R-006 — Translated title\n\nStatus: active\n\nOrigin: P-01, V-001\n',
    )
    const r = cli(dir, 'check')
    assert.equal(r.status, 1)
    assert.match(r.stdout, /R-005 sits outside any section\. .*"## Added requirements", "## Modified requirements" or "## Removed requirements", in English/)
    assert.match(r.stdout, /R-006 sits under "## Requisitos adicionados"/)
    // The section with requirements is an error already: no warning on top of it.
    assert.doesNotMatch(r.stdout, /Requisitos adicionados" does not exist/)
    assert.match(r.stdout, /R-001 is under Added requirements, but specify\/orders\/spec\.md already defines it/)
    assert.match(r.stdout, /R-002 is under Modified requirements, but specify\/orders\/spec\.md does not define it/)
    assert.match(r.stdout, /R-003 is under Removed requirements without "Reason: <why>"/)
    // A removed requirement needs no P or V of its own.
    assert.doesNotMatch(r.stdout, /R-003 cites no/)

    const close = cli(dir, 'cycle', 'close')
    assert.equal(close.status, 1)
    assert.match(close.stderr, /check finds 5 error/)
    assert.doesNotMatch(readFileSync(join(dir, 'uxtospec/specify/orders/spec.md'), 'utf8'), /Again/)
  })

  it('check: warns when a delta section matches no canonical section', () => {
    const dir = project()
    write(dir, 'specify/orders/spec.md', CANONICAL)
    write(dir, `cycles/${CYCLE}/spec-delta/orders/spec.md`, '# Spec delta: orders\n\n## States and exception\n\nTypo in the title.\n\n## Business rules\n\n1. Same title.\n')
    const r = cli(dir, 'check')
    assert.equal(r.status, 0, r.stdout + r.stderr)
    assert.match(r.stdout, /spec-delta\/orders\/spec\.md:3.*section "## States and exception" does not exist in specify\/orders\/spec\.md: at cycle close it is added, and replaces nothing/)
    assert.doesNotMatch(r.stdout, /"## Business rules" does not exist/)
  })

  it('check: the active delta of a modified requirement is checked, not hidden by the canonical copy', () => {
    const dir = project()
    write(dir, 'specify/orders/spec.md', CANONICAL)
    write(dir, `cycles/${CYCLE}/spec-delta/orders/spec.md`, '# Spec delta: orders\n\n## Modified requirements\n\n### R-001 — No origin\n\nStatus: active\n')
    const r = cli(dir, 'check')
    assert.equal(r.status, 1)
    assert.match(r.stdout, /spec-delta\/orders\/spec\.md.*R-001 cites no problem/)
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

describe('spec delta', () => {
  it('ignores IDs and headings inside code blocks', () => {
    const delta = '## Added requirements\n\n```markdown\n### R-009 — Example\n## Removed requirements\n```\n\n### R-004 — Real\n\nOrigin: P-01\n'
    assert.deepEqual(deltaRequirements(delta).map((r) => [r.id, r.kind]), [['R-004', 'added']])
  })

  it('accepts the OpenSpec spelling of the section names', () => {
    const delta = '## ADDED Requirements\n\n### R-004 — A\n\n## REMOVED Requirements\n\n### R-001 — B\n\nReason: gone\n'
    assert.deepEqual(deltaRequirements(delta).map((r) => [r.id, r.kind, r.reason]), [['R-004', 'added', ''], ['R-001', 'removed', 'gone']])
  })

  it('refuses to modify a requirement the canonical spec does not have', () => {
    assert.throws(() => applyDelta('# Spec\n\n## Requirements\n\n### R-001 — A\n', '## Modified requirements\n\n### R-002 — B\n'), /R-002 is under Modified requirements/)
  })

  it('creates the History section when the spec has none', () => {
    assert.equal(addHistory('# Spec\n', '| d | c | x |'), '# Spec\n\n## History\n\n| Date | Cycle | Change |\n| --- | --- | --- |\n| d | c | x |\n')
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
    // The tier comes from the project (application → complete); the table suggests extended for a new feature.
    assert.match(yaml, /^tier: complete\s/m)
    assert.match(yaml, /^brownfield: true\s/m)
    assert.doesNotMatch(yaml, /^track:/m)
    assert.match(r.stdout, /The extended tier is recommended for new-feature on this kind of project\. To use it: --tier extended\./)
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

  it('reads the stage from the files, with no state file (project without a tier)', () => {
    const dir = fresh()
    // A project set up before tiers: no tier, no coverage, the gates of before.
    const config = join(dir, 'uxtospec/config.yaml')
    writeFileSync(config, readFileSync(config, 'utf8').replace(/^tier:.*\n/m, ''))
    let r = cli(dir, 'status')
    assert.match(r.stdout, /Cycle {3}none active/)
    assert.match(r.stdout, /\/uxtospec new/)

    cli(dir, 'cycle', 'new', CYCLE, '--demand', 'full-redesign', '--title', 'Schedule')
    r = cli(dir, 'status')
    assert.match(r.stdout, /UXtoSpec · Existing system · whole system · application/)
    assert.match(r.stdout, /Cycle {3}2026-12-10-test · Schedule \(full redesign\)/)
    assert.match(r.stdout, /Stage {3}● Discover → Define → Prototype → Validate → Specify/)

    // A placeholder is not a validation; a filled line is.
    write(dir, 'discover/discovery-report.md', '# Report\n\nValidated: <!-- YYYY-MM-DD by <role> -->\n')
    assert.match(cli(dir, 'status').stdout, /● Discover/)
    write(dir, 'discover/discovery-report.md', '# Report\n\nValidated: 2026-12-11 by designer\n')
    assert.match(cli(dir, 'status').stdout, /✔ Discover → ● Define/)

    write(dir, `cycles/${CYCLE}/definition.md`, '# Definition\n\nValidated: 2026-12-12 by designer\n')
    assert.match(cli(dir, 'status').stdout, /✔ Define → ● Prototype/)

    // Statuses come from the slice files, in the order of "slices:" in cycle.yaml (decision #46).
    const slices = (a, b) => {
      listSlices(dir, 'orders', 'billing')
      write(dir, `cycles/${CYCLE}/slices/orders.md`, `# Slice: orders\n\nStatus: ${a}\n`)
      write(dir, `cycles/${CYCLE}/slices/billing.md`, `# Slice: billing\n\nStatus: ${b}\n`)
    }
    slices('validating', 'planned')
    r = cli(dir, 'status')
    assert.match(r.stdout, /● Prototype/)
    assert.match(r.stdout, /Slices {2}orders \(validating\), billing \(planned\)/)
    assert.match(r.stdout, /Plan {4}no table yet: run uxtospec slice sync/)
    slices('specified', 'approved')
    assert.match(cli(dir, 'status').stdout, /✔ Validate → ● Specify/)
    slices('specified', 'specified')
    r = cli(dir, 'status')
    assert.match(r.stdout, /✔ Specify/)
    assert.match(r.stdout, /close the cycle/)
    // A deferred slice does not hold the cycle back.
    slices('deferred', 'approved')
    assert.match(cli(dir, 'status').stdout, /● Specify/)
    slices('specified', 'deferred')
    assert.match(cli(dir, 'status').stdout, /close the cycle/)

    // A hand-written table never changes the answer: the slice files do.
    slices('validating', '**Approved.**')
    write(dir, `cycles/${CYCLE}/slicing-plan.md`, '# Plan\n\n| # | Slice | Status |\n| --- | --- | --- |\n| 1 | orders | specified |\n| 2 | billing | specified |\n')
    r = cli(dir, 'status')
    assert.match(r.stdout, /● Validate/)
    assert.match(r.stdout, /Slices {2}orders \(validating\), billing \(approved\)/)
    assert.match(r.stdout, /Plan {4}old format: run uxtospec slice sync/)
    // Doubt holds the cycle back: no file, or no valid status, counts as planned.
    listSlices(dir, 'orders', 'billing', 'refunds')
    r = cli(dir, 'status')
    assert.match(r.stdout, /● Prototype/)
    assert.match(r.stdout, /refunds \(planned: no file\)/)
  })
})
