import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { readWaivers } from '../src/coverage.js'
import { recommendTier } from '../src/tiers.js'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const dirs = []
after(() => dirs.forEach((d) => rmSync(d, { recursive: true, force: true })))

const cli = (dir, ...args) => spawnSync(process.execPath, [BIN, ...args, '--dir', dir], { encoding: 'utf8' })

function write(dir, rel, text) {
  mkdirSync(join(dir, 'uxtospec', rel, '..'), { recursive: true })
  writeFileSync(join(dir, 'uxtospec', rel), text)
}

/** A greenfield website: Core tier, one cycle open. */
function core() {
  const dir = mkdtempSync(join(tmpdir(), 'uxtospec-tier-'))
  dirs.push(dir)
  assert.equal(cli(dir, 'install', '--yes', '--terrain', 'greenfield', '--lang', 'en').status, 0)
  const r = cli(dir, 'cycle', 'new', 'shop', '--demand', 'new-product')
  assert.equal(r.status, 0, r.stderr)
  return dir
}

const CYCLE = (dir) => readdirSync(join(dir, 'uxtospec/cycles'))[0]

/** Every Core artifact of Discover and Define, except those listed. */
function discoverAndDefine(dir, cycle, { skip = [] } = {}) {
  const raw = 'discover/sources/interviews/raw/2026-12-01_interview_U-01.md (00:01)'
  const files = {
    'discover/briefing.md': '# Discovery briefing\n\n## Why the project exists\n\nShop owners lose sales on mobile.\n',
    'discover/business-goals.md': '# Business goals\n\n## Objectives\n\n1. Double mobile sales in a year.\n',
    'discover/sources/interviews/processed/interviews.md': `# Interviews\n\n### F-INT-001 — Checkout is slow\n\nParticipant: U-01, U-02, U-03\nStatus: active\nOrigin: ${raw}\n`,
    'discover/sources/competitors/processed/competitors.md': `# Competitors\n\n### F-CMP-001 — One-page checkout\n\nStatus: active\nOrigin: discover/sources/competitors/raw/a.md\n`,
    'discover/artifacts/personas/PER-01.md': '# Persona\n\n### PER-01 — Busy owner\n\nStatus: active\nOrigin: F-INT-001\n',
    'define/problem-statements.md': '# Problems\n\n### P-01 — Slow checkout\n\nStatus: active\nOrigin: F-INT-001\n',
    [`cycles/${cycle}/metrics.md`]: '# Metrics\n\n### M-01 — Task success\n\nStatus: active\nOrigin: P-01\n',
    'define/user-flows/uf-01-checkout.md': '# User flow: checkout\n\n### UF-01 — Owner buys\n\nStatus: active\nOrigin: P-01\n',
  }
  for (const [rel, text] of Object.entries(files)) if (!skip.includes(rel)) write(dir, rel, text)
}

describe('tiers', () => {
  it('recommends a tier per project type and demand (draft)', () => {
    assert.equal(recommendTier('website', 'adjustment'), 'core')
    assert.equal(recommendTier('other', 'new-feature'), 'core')
    assert.equal(recommendTier('other', 'full-redesign'), 'extended')
    assert.equal(recommendTier('ecommerce', 'new-feature'), 'core') // an older e-commerce is a website
    assert.equal(recommendTier('application', 'full-redesign'), 'complete')
    assert.equal(recommendTier('kiosk', 'adjustment'), null)
  })

  it('the installer sets the tier; --tier overrides it; an older project gets it once on update', () => {
    const dir = core()
    assert.match(readFileSync(join(dir, 'uxtospec/config.yaml'), 'utf8'), /^tier: core\s/m)
    const yaml = readFileSync(join(dir, `uxtospec/cycles/${CYCLE(dir)}/cycle.yaml`), 'utf8')
    assert.match(yaml, /^tier: core\s/m)
    assert.match(yaml, /^brownfield: false\s/m)

    const big = mkdtempSync(join(tmpdir(), 'uxtospec-tier-'))
    dirs.push(big)
    assert.equal(cli(big, 'install', '--yes', '--tier', 'extended').status, 0)
    const config = join(big, 'uxtospec/config.yaml')
    assert.match(readFileSync(config, 'utf8'), /^tier: extended\s/m)

    // Before tiers: no tier line. An update without --tier and without a terminal changes nothing.
    writeFileSync(config, readFileSync(config, 'utf8').replace(/^tier:.*\n/m, ''))
    assert.equal(cli(big, 'install', '--yes').status, 0)
    assert.doesNotMatch(readFileSync(config, 'utf8'), /^tier:/m)
    const r = cli(big, 'install', '--yes', '--tier', 'complete')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, /set tier: complete/)
    assert.match(readFileSync(config, 'utf8'), /^project_type: .*\ntier: complete\s/m)
    assert.equal(cli(big, 'cycle', 'new', 'x', '--demand', 'adjustment', '--tier', 'huge').status, 1)
  })
})

describe('coverage and status', () => {
  it('Core: Discover and Define close together, and only when their artifacts are present', () => {
    const dir = core()
    const cycle = CYCLE(dir)
    let r = cli(dir, 'status')
    assert.match(r.stdout, /Tier {4}core/)
    assert.match(r.stdout, /Stage {3}● Discover → ● Define → Prototype/)
    assert.match(r.stdout, /To do {3}project-brief, business-goals, interview-record \(0 of 3 people\), expert-review, persona, problem-statement, success-metrics, user-flow\n/)
    assert.match(r.stdout, /Next: Discover and Define close together in this tier/)
    assert.doesNotMatch(r.stdout, /Missing/)

    // Work of the current stage is to do: no warning yet.
    r = cli(dir, 'check')
    assert.equal(r.status, 0, r.stdout)
    assert.match(r.stdout, /Coverage \(core\): 0 of 12 present, 0 waived, 0 missing, 8 to do in this stage, 4 not yet\./)
    assert.match(r.stdout, /0 warning\(s\)/)

    // A validated definition does not close the stages while their artifacts are absent.
    write(dir, `cycles/${cycle}/definition.md`, '# Definition\n\nValidated: 2026-12-13 by designer\n')
    assert.match(cli(dir, 'status').stdout, /● Discover → ● Define/)

    // A template copied as is does not count.
    discoverAndDefine(dir, cycle, { skip: ['discover/business-goals.md'] })
    copyFileSync(join(dir, '.uxtospec/templates/discover/business-goals.md'), join(dir, 'uxtospec/discover/business-goals.md'))
    r = cli(dir, 'status')
    assert.match(r.stdout, /● Discover → ● Define/)
    assert.match(r.stdout, /To do {3}business-goals\n/)

    discoverAndDefine(dir, cycle)
    r = cli(dir, 'status')
    assert.match(r.stdout, /✔ Discover → ✔ Define → ● Prototype/)
    assert.match(r.stdout, /To do {3}prototype\n/)
    r = cli(dir, 'check')
    assert.match(r.stdout, /Coverage \(core\): 8 of 12 present, 0 waived, 0 missing, 1 to do in this stage, 3 not yet\./)
    assert.match(r.stdout, /Traceability: no requirement yet\./)
  })

  it('interviews count from 3 people', () => {
    const dir = core()
    discoverAndDefine(dir, CYCLE(dir))
    write(dir, 'discover/sources/interviews/processed/interviews.md', '### F-INT-001 — X\n\nParticipant: U-01, U-02\nStatus: active\nOrigin: discover/sources/interviews/raw/a.md\n')
    assert.match(cli(dir, 'status').stdout, /To do {3}interview-record \(2 of 3 people\)\n/)
  })

  it('a waiver turns a gap into a known one, and becomes the next cycle\'s backlog', () => {
    const dir = core()
    const cycle = CYCLE(dir)
    discoverAndDefine(dir, cycle, { skip: ['discover/artifacts/personas/PER-01.md'] })
    write(dir, `cycles/${cycle}/waivers.md`, '# Waivers\n\nSkipped: persona — no access to users this cycle\nRisk: flows designed for an assumed user\nAccepted by: product owner\n\nSkipped: survey-result — not needed\n\nSkipped: moodboard — none\nRisk: x\nAccepted by: y\n')
    write(dir, `cycles/${cycle}/definition.md`, '# Definition\n\nValidated: 2026-12-13 by designer\n')

    let r = cli(dir, 'check')
    assert.match(r.stdout, /Coverage \(core\): 7 of 12 present, 1 waived, 0 missing, 1 to do in this stage, 3 not yet\./)
    assert.match(r.stdout, /waived {3}persona: no access to users this cycle\. The solution is designed/)
    assert.match(r.stdout, /waivers\.md:7: waiver for survey-result without "Risk:", "Accepted by:"/)
    assert.match(r.stdout, /waivers\.md:9: waiver for "moodboard", which is not an artifact type/)
    assert.match(cli(dir, 'status').stdout, /● Prototype/)

    const yaml = join(dir, `uxtospec/cycles/${cycle}/cycle.yaml`)
    writeFileSync(yaml, readFileSync(yaml, 'utf8').replace(/^status: active/m, 'status: closed'))
    r = cli(dir, 'cycle', 'new', 'next', '--demand', 'adjustment')
    assert.equal(r.status, 0, r.stderr)
    assert.match(r.stdout, new RegExp(`Backlog from ${cycle} \\(waived artifacts and deferred slices\\):\\n  persona: no access to users this cycle\\n  survey-result: not needed`))
  })

  it('reads waivers in any list style, and ignores examples in code blocks', () => {
    const text = '- **Skipped:** persona – later\n- **Risk:** guesswork\n- **Accepted by:** PO\n\n```\nSkipped: job — example\n```\n'
    assert.deepEqual(readWaivers(text), [{ type: 'persona', reason: 'later', risk: 'guesswork', acceptedBy: 'PO', line: 1 }])
  })

  it('Extended: the discovery report keeps its own gate, and one of support or usage data is enough', () => {
    const dir = mkdtempSync(join(tmpdir(), 'uxtospec-tier-'))
    dirs.push(dir)
    assert.equal(cli(dir, 'install', '--yes', '--tier', 'extended', '--lang', 'en').status, 0)
    assert.equal(cli(dir, 'cycle', 'new', 'orders', '--demand', 'new-feature', '--tier', 'extended').status, 0)
    const r = cli(dir, 'check')
    assert.match(r.stdout, /Coverage \(extended, brownfield\): 0 of \d+ present/)
    assert.match(r.stdout, /with no place in the method yet/)
    const s = cli(dir, 'status').stdout
    assert.match(s, /Stage {3}● Discover → Define/)
    assert.match(s, /To do {3}.*support-analysis or usage-data-report/)
    // With the discovery report validated, Discover still waits for its artifacts.
    write(dir, 'discover/discovery-report.md', '# Report\n\nValidated: 2026-12-13 by designer\n')
    assert.match(cli(dir, 'status').stdout, /Stage {3}● Discover → Define/)
  })
})
