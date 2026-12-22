import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { parseFlatYaml } from '../src/config.js'

describe('parseFlatYaml', () => {
  it('reads an inline list and drops the quotes of each item', () => {
    assert.deepEqual(parseFlatYaml('slices: [orders, "billing", \'approval\']\n').slices, ['orders', 'billing', 'approval'])
  })

  it('reads a list written as a block', () => {
    const y = parseFlatYaml('slices:\n  - orders\n  - "billing"\nstatus: active\n')
    assert.deepEqual(y.slices, ['orders', 'billing'])
    assert.equal(y.status, 'active')
  })

  it('reads an inline list over several lines', () => {
    assert.deepEqual(parseFlatYaml('slices: [orders,\n  billing]\nstatus: active\n').slices, ['orders', 'billing'])
  })

  it('keeps an empty value as an empty string, and an empty list as a list', () => {
    const y = parseFlatYaml('focus:\nslices: []\nstatus: active # comment\n')
    assert.equal(y.focus, '')
    assert.deepEqual(y.slices, [])
    assert.equal(y.status, 'active')
  })

  it('reads a double-quoted value whole', () => {
    assert.equal(parseFlatYaml('goal: "Stuck at step #2"\n').goal, 'Stuck at step #2')
  })
})
