import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { ALTERNATIVES, ARTIFACT_TYPES, BROWNFIELD, GENERIC_RISK, KINDS, recommended, RISKS, TIERS } from '../src/standard.js'
import { TYPES } from '../src/ids.js'

const DOC = readFileSync(new URL('../docs/standard.md', import.meta.url), 'utf8')

const cells = (line) => line.split('|').slice(1, -1).map((c) => c.trim())
const ticked = (text) => [...text.matchAll(/`([a-z-]+)`/g)].map((m) => m[1])
const orNull = (cell) => (cell === '—' ? null : cell.replace(/`/g, ''))

/** Rows of the table that follows a heading. */
function tableAfter(heading) {
  const lines = DOC.split('\n')
  let i = lines.findIndex((l) => l.startsWith(heading))
  assert.ok(i >= 0, `heading not found: ${heading}`)
  while (!lines[i].startsWith('|')) i++
  const rows = []
  for (i += 2; i < lines.length && lines[i].startsWith('|'); i++) rows.push(cells(lines[i]))
  return rows
}

describe('Universal UX Standard', () => {
  it('has 43 types, and each kind table in the docs matches the registry', () => {
    assert.equal(ARTIFACT_TYPES.length, 43)
    for (const kind of KINDS) {
      const title = kind[0].toUpperCase() + kind.slice(1)
      const fromDoc = tableAfter(`### ${title} (`).map(([type, aliases, minimum]) => ({ type: type.replace(/`/g, ''), aliases, minimum }))
      const fromCode = ARTIFACT_TYPES.filter((t) => t.kind === kind).map((t) => ({ type: t.type, aliases: t.aliases.join(', '), minimum: t.minimum.join(', ') }))
      assert.deepEqual(fromCode, fromDoc, kind)
      assert.match(DOC, new RegExp(`### ${title} \\(${fromDoc.length}\\)`))
    }
  })

  it('places each type as the docs say: tier, stage, place and ID', () => {
    const fromDoc = tableAfter('## Where each type lives').map(([type, tier, stage, place, id]) => ({ type: orNull(type), tier, stage, place: orNull(place), id: orNull(id) }))
    const fromCode = ARTIFACT_TYPES.map(({ type, tier, stage, place, id }) => ({ type, tier, stage, place, id }))
    assert.deepEqual(fromCode, fromDoc)
  })

  it('the tier table and the brownfield modifier match the registry', () => {
    const rows = tableAfter('## Tiers')
    TIERS.forEach((tier, col) => {
      const fromDoc = rows.flatMap((r) => ticked(r[col + 1])).sort()
      const fromCode = ARTIFACT_TYPES.filter((t) => t.tier === tier).map((t) => t.type).sort()
      assert.deepEqual(fromCode, fromDoc, tier)
    })
    const line = DOC.split('\n').find((l) => l.startsWith('**Brownfield**'))
    assert.deepEqual([...BROWNFIELD].sort(), ticked(line.split('It adds')[1]).sort())
  })

  it('the risk sentences match the docs, one for each Core type', () => {
    const fromDoc = Object.fromEntries(tableAfter('## Risk of a gap').map(([type, risk]) => [type.replace(/`/g, ''), risk]))
    assert.deepEqual(RISKS, fromDoc)
    assert.deepEqual(Object.keys(RISKS).sort(), recommended('core').types.sort())
    assert.ok(DOC.includes(`Other types: "${GENERIC_RISK}"`))
  })

  it('recommends 12, 28 and 43 types; Extended counts as 27 with one of the two alternatives', () => {
    assert.equal(recommended('core').types.length, 12)
    const extended = recommended('extended')
    assert.equal(extended.types.length - extended.alternatives.length, 27)
    assert.deepEqual(extended.alternatives, ALTERNATIVES)
    assert.equal(recommended('complete').types.length, 43)
    const core = recommended('core', { brownfield: true }).types
    assert.equal(core.length, 17)
    assert.ok(core.includes('divergence-map'))
    assert.throws(() => recommended('huge'), /Unknown tier/)
  })

  it('every ID prefix in the registry exists in the ID rules, or is one of the proposed ones', () => {
    const proposed = ['JOB', 'SC']
    for (const { type, id } of ARTIFACT_TYPES.filter((t) => t.id)) {
      const prefix = id.startsWith('F-') ? 'F' : id
      assert.ok(TYPES[prefix] || proposed.includes(prefix), `${type}: ${id}`)
    }
  })
})
