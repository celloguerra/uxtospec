import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { describe, it } from 'node:test'

describe('npm package', () => {
  it('ships only what users need: the CLI, the method and the skills', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    assert.deepEqual(pkg.files, ['bin/', 'src/', 'core/', 'claude/'])
  })
})
