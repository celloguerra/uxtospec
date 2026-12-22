import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { cells, planState, readSlice, setField, setYamlList, statusOf, tableBlock, upToDate } from '../src/slices.js'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const CYCLE = '2026-12-22-test'
const C = `cycles/${CYCLE}`
const dirs = []
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

const cli = (dir, ...args) => spawnSync(process.execPath, [BIN, ...args, '--dir', dir], { encoding: 'utf8' })
const read = (dir, rel) => readFileSync(join(dir, 'uxtospec', rel), 'utf8')
function write(dir, rel, text) {
  mkdirSync(join(dir, 'uxtospec', rel, '..'), { recursive: true })
  writeFileSync(join(dir, 'uxtospec', rel), text)
}
function listSlices(dir, ...slugs) {
  write(dir, `${C}/cycle.yaml`, read(dir, `${C}/cycle.yaml`).replace(/^slices:.*$/m, `slices: [${slugs.join(', ')}]`))
}
const slice = (slug, fields = 'Status: planned') => `# Slice: ${slug}\n\n${fields}\n\n## Goal\n\nSolve it.\n`

/** An installed project with an open cycle, and slices orders and billing. */
function project() {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-slices-'))
  dirs.push(dir)
  assert.equal(cli(dir, 'install', '--yes', '--lang', 'en').status, 0)
  assert.equal(cli(dir, 'cycle', 'new', CYCLE, '--demand', 'new-feature').status, 0)
  write(dir, 'discover/sources/interviews/processed/f.md', '### F-INT-001 — Calls\n\nStatus: active\nOrigin: discover/sources/interviews/raw/2026-11-03_interview_U-01.md (00:01)\n')
  write(dir, 'define/problem-statements.md', '### P-01 — Calls\n\nStatus: active\nOrigin: F-INT-001\n\n### P-02 — Bills\n\nStatus: active\nOrigin: F-INT-001\n')
  write(dir, 'define/process-map/orders.md', '### FL-01 — Order\n\nOrigin: P-01\n')
  listSlices(dir, 'orders', 'billing')
  write(dir, `${C}/slices/orders.md`, slice('orders', 'Status: planned\nProblem: P-01\nFlows: FL-01\nDepends on: —'))
  write(dir, `${C}/slices/billing.md`, slice('billing', 'Status: planned\nProblem: P-02\nDepends on: orders'))
  return dir
}

const checkOut = (dir) => {
  const r = cli(dir, 'check')
  return r.stdout + r.stderr
}

describe('reading a slice file', () => {
  it('tolerates bold, case and punctuation in the status, and reports the form', () => {
    assert.equal(readSlice('# S\n\n**Status:** Approved.\n').status, 'approved')
    assert.equal(readSlice('# S\n\n**Status**: validating\n').status, 'validating')
    assert.equal(readSlice('# S\n\nStatus: deferred (see below)\n').status, 'deferred')
    assert.equal(readSlice('# S\n\nStatus: approved\n').canonical, true)
    assert.equal(readSlice('# S\n\nstatus: approved\n').canonical, false)
  })

  it('does not take a placeholder, a translation or a later line as the status', () => {
    assert.equal(readSlice('# S\n\nStatus: <!-- planned | prototyping -->\n').status, null)
    assert.equal(statusOf('aprovado'), null)
    assert.equal(readSlice('# S\n\n## Goal\n\nStatus: approved\n').status, null)
    assert.equal(readSlice('# S\n\nStatus: planned\n\n## Notes\n\nStatus: approved\n').statusLines, 2)
  })

  it('reads "Deferred by" only as a field', () => {
    assert.equal(readSlice('# S\n\nStatus: deferred\nDeferred by: DEC-0004\n').deferredBy, 'DEC-0004')
    assert.equal(readSlice('# S\n\nStatus: deferred\n\nDeferred by DEC-0004.\n').deferredBy, null)
  })

  it('sets a field in place, at the end of the block, or right after the title', () => {
    assert.equal(setField('# S\n\nStatus: planned\nProblem: P-01\n\n## Goal\n', 'status', 'validating'), '# S\n\nStatus: validating\nProblem: P-01\n\n## Goal\n')
    assert.equal(setField('# S\n\nStatus: deferred\n\n## Goal\n', 'deferred by', 'DEC-0002'), '# S\n\nStatus: deferred\nDeferred by: DEC-0002\n\n## Goal\n')
    assert.equal(setField('# S\n## Goal\n', 'status', 'planned'), '# S\n\nStatus: planned\n\n## Goal\n')
    assert.equal(setField('# S\r\n\r\n**Status:** planned\r\n', 'status', 'approved'), '# S\r\n\r\nStatus: approved\r\n')
  })
})

describe('the generated table', () => {
  const slices = [
    { slice: 'orders', file: true, valid: true, status: 'validating', problem: 'P-01 | P-02', flows: 'FL-01\nFL-02', dependsOn: '' },
    { slice: 'billing', file: false, valid: false, status: 'planned', problem: '', flows: '', dependsOn: 'orders' },
  ]

  it('escapes pipes, joins lines and shows what is missing', () => {
    const block = tableBlock(slices)
    assert.match(block, /\| 1 \| \[orders\]\(slices\/orders\.md\) \| P-01 \\\| P-02 \| FL-01 FL-02 \| — \| validating \|/)
    assert.match(block, /\| 2 \| \[billing\]\(slices\/billing\.md\) \| — \| — \| orders \| \(no file\) \|/)
    assert.deepEqual(cells('| a \\| b | c |'), ['a \\| b', 'c'])
  })

  it('is the same after a formatter re-aligns its columns', () => {
    const block = tableBlock(slices)
    const aligned = block.replace(/ \| /g, '   |   ').replace('| --- |', '|:-----|')
    const state = planState(`# Plan\n\n${aligned}\n`)
    assert.equal(state.kind, 'new')
    assert.ok(upToDate(state, block))
    assert.ok(!upToDate(planState(`# Plan\n\n${block.replace('validating', 'approved')}\n`), block))
  })

  it('tells a hand-written table and markers out of place apart', () => {
    assert.equal(planState('# P\n\n| # | Slice |\n| --- | --- |\n| 1 | a |\n').kind, 'old')
    assert.equal(planState('# P\n\n<!-- /uxtospec:slices -->\n').kind, 'broken')
    assert.equal(planState(`# P\n\n${tableBlock([])}\n\n${tableBlock([])}\n`).kind, 'broken')
    assert.equal(planState('# P\n\nNo table yet.\n').kind, 'none')
    assert.equal(planState(null).kind, 'missing')
  })

  it('rewrites "slices:" of cycle.yaml whatever form it had', () => {
    assert.equal(setYamlList('a: 1\nslices:\n  - x\n  - y\nstatus: active\n', 'slices', ['y', 'x']), 'a: 1\nslices: [y, x]\nstatus: active\n')
    assert.equal(setYamlList('slices: [x,\n  y]\nstatus: active\n', 'slices', ['x']), 'slices: [x]\nstatus: active\n')
    assert.equal(setYamlList('id: c\nstatus: active\n', 'slices', ['x']), 'id: c\nslices: [x]\nstatus: active\n')
  })
})

describe('uxtospec check on slices', () => {
  it('reports an invalid status, a list that does not match the files and a deferral without a decision', () => {
    const dir = project()
    write(dir, `${C}/slices/billing.md`, slice('billing', 'Status: aprovado'))
    write(dir, `${C}/slices/notes.md`, '# Notes\n')
    listSlices(dir, 'orders', 'billing', 'refunds')
    write(dir, `${C}/slices/orders.md`, slice('orders', 'Status: deferred'))
    const out = checkOut(dir)
    assert.match(out, /error {3}uxtospec\/cycles\/2026-12-22-test\/slices\/billing\.md:3: invalid status "aprovado"\. Use one of: planned \| prototyping \| validating \| approved \| specified \| deferred, in English/)
    assert.match(out, /error {3}uxtospec\/cycles\/2026-12-22-test\/cycle\.yaml:\d+: "slices:" lists refunds, but slices\/refunds\.md does not exist/)
    assert.match(out, /error {3}uxtospec\/cycles\/2026-12-22-test\/slices\/notes\.md:1: notes is not in "slices:" of cycle\.yaml/)
    assert.match(out, /error {3}uxtospec\/cycles\/2026-12-22-test\/slices\/notes\.md:1: no "Status:" line after the title/)
    assert.match(out, /slices\/orders\.md:3: deferred without "Deferred by: DEC-NNNN"/)
  })

  it('reports a placeholder, a status out of form, two status lines and a decision that does not exist', () => {
    const dir = project()
    write(dir, `${C}/slices/orders.md`, slice('orders', 'Status: <!-- planned | prototyping -->'))
    write(dir, `${C}/slices/billing.md`, slice('billing', '**Status:** deferred\nDeferred by: DEC-0009') + '\nStatus: approved\n')
    const out = checkOut(dir)
    assert.match(out, /slices\/orders\.md:3: "Status:" still holds the template's placeholder\. Set it with: uxtospec slice status orders <status>/)
    assert.match(out, /warning uxtospec\/cycles\/2026-12-22-test\/slices\/billing\.md:3: write the status as "Status: deferred"/)
    assert.match(out, /warning .*billing\.md:3: 2 "Status:" lines/)
    assert.match(out, /error {3}.*billing\.md:3: "Deferred by: DEC-0009", but decisions\/ has no 0009-<slug>\.md/)
  })

  it('warns about a missing, old, out-of-date or broken plan, and only in the active cycle', () => {
    const dir = project()
    assert.match(checkOut(dir), /warning uxtospec\/cycles\/2026-12-22-test\/slicing-plan\.md: missing\. Run uxtospec slice sync\./)
    write(dir, `${C}/slicing-plan.md`, '# Plan\n\n| # | Slice | Status |\n| --- | --- | --- |\n| 1 | orders | planned |\n')
    assert.match(checkOut(dir), /slicing-plan\.md:3: the slicing plan is in the old format/)
    write(dir, `${C}/slicing-plan.md`, '# Plan\n')
    assert.equal(cli(dir, 'slice', 'sync').status, 0)
    assert.match(checkOut(dir), /0 error\(s\), 0 warning\(s\)/)
    write(dir, `${C}/slices/orders.md`, slice('orders', 'Status: prototyping\nProblem: P-01\nFlows: FL-01\nDepends on: —'))
    assert.match(checkOut(dir), /slicing-plan\.md:3: the table of the slices is out of date/)
    write(dir, `${C}/slicing-plan.md`, read(dir, `${C}/slicing-plan.md`).replace('<!-- /uxtospec:slices -->', ''))
    assert.match(checkOut(dir), /markers are out of place \(1 start and 0 end marker\(s\)\)/)

    // A closed cycle is an audit trail: its slices are not checked again.
    write(dir, `${C}/cycle.yaml`, read(dir, `${C}/cycle.yaml`).replace(/^status: active/m, 'status: closed'))
    assert.doesNotMatch(checkOut(dir), /slicing-plan|slices\//)
  })
})

describe('uxtospec slice status', () => {
  it('sets the status and regenerates the table in one step', () => {
    const dir = project()
    let r = cli(dir, 'slice', 'status', 'orders', 'prototyping')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /planned → prototyping\s+uxtospec\/cycles\/2026-12-22-test\/slices\/orders\.md/)
    assert.match(r.stdout, /regenerated the table/)
    assert.match(read(dir, `${C}/slices/orders.md`), /^Status: prototyping$/m)
    const plan = read(dir, `${C}/slicing-plan.md`)
    assert.match(plan, /\| 1 \| \[orders\]\(slices\/orders\.md\) \| P-01 \| FL-01 \| — \| prototyping \|\n\| 2 \| \[billing\]\(slices\/billing\.md\) \| P-02 \| — \| orders \| planned \|/)
    // Going back is free: validation can send a slice back to prototyping.
    assert.equal(cli(dir, 'slice', 'status', 'orders', 'validating').status, 0)
    assert.equal(cli(dir, 'slice', 'status', 'orders', 'prototyping').status, 0)
  })

  it('approves only after a validated round, and specifies only an approved slice', () => {
    const dir = project()
    let r = cli(dir, 'slice', 'status', 'orders', 'approved')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /orders cannot be approved yet: the last round's findings\.md needs a filled "Validated:" line \(uxtospec\/cycles\/2026-12-22-test\/validate\/orders\/round-NN\/findings\.md\)/)
    write(dir, `${C}/validate/orders/round-01/findings.md`, '# Findings\n\nValidated: 2026-12-20 by designer\n')
    write(dir, `${C}/validate/orders/round-02/findings.md`, '# Findings\n\nValidated: <!-- YYYY-MM-DD by <role> -->\n')
    assert.match(cli(dir, 'slice', 'status', 'orders', 'approved').stderr, /round-02\/findings\.md/)
    r = cli(dir, 'slice', 'status', 'orders', 'specified')
    assert.match(r.stderr, /orders cannot be specified: it is planned\. Only an approved slice gets into the spec\./)
    write(dir, `${C}/validate/orders/round-02/findings.md`, '# Findings\n\nValidated: 2026-12-21 by designer\n')
    assert.equal(cli(dir, 'slice', 'status', 'orders', 'approved').status, 0)
    assert.equal(cli(dir, 'slice', 'status', 'orders', 'specified').status, 0)
  })

  it('defers only through a decision that exists, and clears it when the slice comes back', () => {
    const dir = project()
    assert.match(cli(dir, 'slice', 'status', 'billing', 'deferred').stderr, /Add --decision DEC-NNNN/)
    assert.match(cli(dir, 'slice', 'status', 'billing', 'deferred', '--decision', 'DEC-0003').stderr, /DEC-0003 not found/)
    assert.match(cli(dir, 'slice', 'status', 'billing', 'planned', '--decision', 'DEC-0003').stderr, /only with the deferred status/)
    write(dir, 'decisions/0003-defer-billing.md', '# Defer billing\n\nStatus: accepted\n')
    assert.equal(cli(dir, 'slice', 'status', 'billing', 'deferred', '--decision', 'dec-0003').status, 0)
    assert.match(read(dir, `${C}/slices/billing.md`), /^Status: deferred\nProblem: P-02\nDepends on: orders\nDeferred by: DEC-0003$/m)
    assert.match(read(dir, `${C}/slicing-plan.md`), /\| deferred \(DEC-0003\) \|/)
    assert.equal(cli(dir, 'slice', 'status', 'billing', 'planned').status, 0)
    assert.match(read(dir, `${C}/slices/billing.md`), /^Deferred by: —$/m)
  })

  it('refuses an unknown slice or status, and writes nothing when the plan cannot take the table', () => {
    const dir = project()
    assert.match(cli(dir, 'slice', 'status', 'refunds', 'planned').stderr, /refunds is not in "slices:"/)
    assert.match(cli(dir, 'slice', 'status', 'orders', 'aprovado').stderr, /Invalid status "aprovado"/)
    write(dir, `${C}/slicing-plan.md`, '# Plan\n\n<!-- /uxtospec:slices -->\n')
    const r = cli(dir, 'slice', 'status', 'orders', 'prototyping')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /markers are out of place/)
    assert.match(read(dir, `${C}/slices/orders.md`), /^Status: planned$/m)
    write(dir, `${C}/slicing-plan.md`, '# Plan\n\n| # | Slice | Status |\n| --- | --- | --- |\n| 1 | orders | planned |\n| 2 | billing | planned |\n')
    assert.match(cli(dir, 'slice', 'status', 'orders', 'prototyping').stderr, /old format .* Run uxtospec slice sync first/)
    assert.match(read(dir, `${C}/slices/orders.md`), /^Status: planned$/m)
  })
})

describe('uxtospec slice sync', () => {
  const OLD = (rows) => `# Slicing plan\n\nCycle: ${CYCLE}\nSlicing unit: module\n\nOrders first: it hurts most.\n\n| Order | Slice | Problem | Flows | Depends on | Status |\n| --- | --- | --- | --- | --- | --- |\n${rows}\n\nNotes after the table.\n`

  it('converts a hand-written plan: copies what the files miss, fills the list and keeps the text around', () => {
    const dir = project()
    listSlices(dir)
    write(dir, `${C}/slices/orders.md`, slice('orders', 'Status: <!-- planned | prototyping -->'))
    write(dir, `${C}/slices/billing.md`, slice('billing', 'Status: validating'))
    write(dir, `${C}/slicing-plan.md`, OLD('| 2 | [billing](slices/billing.md) | P-02 | — | orders | validating |\n| 1 | [orders](slices/orders.md) | [P-01](../../define/problem-statements.md#p-01) | FL-01 | — | prototyping |'))
    let r = cli(dir, 'slice', 'sync')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /converted the hand-written table/)
    assert.match(read(dir, `${C}/cycle.yaml`), /^slices: \[orders, billing\]$/m)
    assert.match(read(dir, `${C}/slices/orders.md`), /^Status: prototyping\nProblem: P-01\nFlows: FL-01\nDepends on: —$/m)
    assert.match(read(dir, `${C}/slices/billing.md`), /^Status: validating\nProblem: P-02\nFlows: —\nDepends on: orders$/m)
    const plan = read(dir, `${C}/slicing-plan.md`)
    assert.match(plan, /Orders first: it hurts most\.\n\n<!-- uxtospec:slices/)
    assert.match(plan, /\| 1 \| \[orders\]\(slices\/orders\.md\) \| P-01 \| FL-01 \| — \| prototyping \|/)
    assert.match(plan, /<!-- \/uxtospec:slices -->\n\nNotes after the table\.\n$/)
    // Running it again changes nothing.
    r = cli(dir, 'slice', 'sync')
    assert.match(r.stdout, /up to date/)
    assert.equal(read(dir, `${C}/slicing-plan.md`), plan)
    assert.match(checkOut(dir), /0 error\(s\), 0 warning\(s\)/)
  })

  it('lists every disagreement and changes nothing', () => {
    const dir = project()
    write(dir, `${C}/slices/refunds.md`, slice('refunds'))
    listSlices(dir, 'billing', 'orders', 'refunds')
    const before = read(dir, `${C}/slices/orders.md`)
    // The second row was broken by an edit, like the field case behind this decision.
    write(dir, `${C}/slicing-plan.md`, OLD('| 1 | [orders](slices/orders.md) | P-01 | FL-01 | — | validating |\n| 2 | [billing](slices/billing.md) | P-03, | planned |\n| 3 | [ghost](slices/ghost.md) | P-01 | — | — | planned |\n| 4 | [orders](slices/orders.md) | P-09 | FL-01 | — | planned |'))
    const r = cli(dir, 'slice', 'sync')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /cannot be converted yet\. Nothing was changed\./)
    assert.match(r.stderr, /orders: the plan says "validating" \(line 10\), slices\/orders\.md says "planned"\. Fix the wrong one by hand\./)
    assert.match(r.stderr, /line 11 of the plan cannot be read: it has 4 cells, the header has 6/)
    assert.match(r.stderr, /ghost is in the plan \(line 12\), but slices\/ghost\.md does not exist/)
    assert.match(r.stderr, /orders: the plan's Problem is "P-09" \(line 13\), slices\/orders\.md says "P-01"/)
    assert.match(r.stderr, /orders appears more than once in the plan/)
    assert.match(r.stderr, /slices\/billing\.md is not in the plan's table/)
    assert.match(r.stderr, /slices\/refunds\.md is not in the plan's table/)
    assert.match(r.stderr, /"slices:" in cycle\.yaml is \[billing, orders, refunds\], the plan's order is \[orders, ghost, orders\]/)
    assert.equal(read(dir, `${C}/slices/orders.md`), before)
    assert.match(read(dir, `${C}/slicing-plan.md`), /\| 1 \| \[orders\]/)
  })

  it('refuses unknown columns and several tables, and reads a plan written in Portuguese', () => {
    const dir = project()
    write(dir, `${C}/slicing-plan.md`, '# Plan\n\n| # | Slice | Owner | Status |\n| --- | --- | --- | --- |\n| 1 | orders | Ana | planned |\n| 2 | billing | Rui | planned |\n')
    assert.match(cli(dir, 'slice', 'sync').stderr, /unknown column\(s\) in the plan's table: Owner\. Their content would be lost/)
    write(dir, `${C}/slicing-plan.md`, '# Plan\n\n| # | Slice |\n| --- | --- |\n| 1 | orders |\n\n| # | Slice |\n| --- | --- |\n| 2 | billing |\n')
    assert.match(cli(dir, 'slice', 'sync').stderr, /the plan has 2 tables \(lines 3, 7\)/)
    write(dir, `${C}/slicing-plan.md`, '# Plano\n\n| Ordem | Fatia | Problema | Fluxos | Depende de | Situação |\n| --- | --- | --- | --- | --- | --- |\n| 1 | orders | P-01 | FL-01 | — | Planned |\n| 2 | billing | P-02 | — | orders | planned |\n')
    const r = cli(dir, 'slice', 'sync')
    assert.equal(r.status, 0, r.stderr)
    assert.match(read(dir, `${C}/slicing-plan.md`), /^# Plano\n\n<!-- uxtospec:slices/)
  })

  it('creates the plan when it is missing, and refuses while the list does not match the files', () => {
    const dir = project()
    let r = cli(dir, 'slice', 'sync')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /created\s+uxtospec\/cycles\/2026-12-22-test\/slicing-plan\.md/)
    assert.match(read(dir, `${C}/slicing-plan.md`), /^# Slicing plan\n\nCycle: 2026-12-22-test\n/)
    write(dir, `${C}/slices/refunds.md`, slice('refunds'))
    r = cli(dir, 'slice', 'sync')
    assert.equal(r.status, 1)
    assert.match(r.stderr, /The list of slices does not match the slice files\. Nothing was changed\./)
    assert.match(r.stderr, /refunds is not in "slices:"/)
  })

  it('reports text written inside the table when it replaces it', () => {
    const dir = project()
    assert.equal(cli(dir, 'slice', 'sync').status, 0)
    write(dir, `${C}/slicing-plan.md`, read(dir, `${C}/slicing-plan.md`).replace('<!-- /uxtospec:slices -->', 'A note someone added.\n<!-- /uxtospec:slices -->'))
    const r = cli(dir, 'slice', 'sync')
    assert.match(r.stdout, /replaced text written inside the table/)
    assert.doesNotMatch(read(dir, `${C}/slicing-plan.md`), /A note someone added/)
  })
})
