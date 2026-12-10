import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { verdict } from '../core/scripts/guard-raw.mjs'

const HOOK = fileURLToPath(new URL('../core/scripts/guard-raw.mjs', import.meta.url))

const edit = (file_path) => verdict({ tool_name: 'Edit', tool_input: { file_path } })
const write = (file_path) => verdict({ tool_name: 'Write', tool_input: { file_path } })
const bash = (command) => verdict({ tool_name: 'Bash', tool_input: { command } })

describe('guard-raw (hook PreToolUse)', () => {
  it('bloqueia escrita em raw/ e em .uxtospec/local/ pelas ferramentas de arquivo', () => {
    assert.ok(edit('discover/sources/interviews/raw/2026-11-03_interview_U-04.md'))
    assert.ok(write('/home/x/proj/cycles/c/validate/s/round-01/sessions/raw/nota.md'))
    assert.ok(write('.uxtospec/local/participants.csv'))
  })

  it('libera processed/ e nomes que só parecem raw', () => {
    assert.equal(write('discover/sources/interviews/processed/f.md'), null)
    assert.equal(write('docs/raw-data.md'), null)
    assert.equal(write('src/drawer/index.ts'), null)
  })

  it('bloqueia comandos de shell que escrevem em raw/', () => {
    for (const cmd of [
      "sed -i 's/Ana/U-04/' discover/sources/interviews/raw/a.md",
      'mv raw/a.md raw/b.md',
      'echo x > discover/sources/docs/raw/n.md',
      'rm -rf discover/sources/code/raw',
      'cd discover/sources/code/raw && git pull',
      'cat .uxtospec/local/participants.csv > /tmp/x',
    ]) {
      assert.ok(bash(cmd), `deveria bloquear: ${cmd}`)
    }
  })

  it('libera leitura de raw/ pelo shell', () => {
    for (const cmd of [
      'cat discover/sources/interviews/raw/a.md',
      'grep -rn "aprovação" discover/sources/*/raw/',
      'ls discover/sources/code/raw 2>/dev/null',
      'wc -l discover/sources/support-tickets/raw/*.csv 2>&1',
      'npm test',
    ]) {
      assert.equal(bash(cmd), null, `deveria liberar: ${cmd}`)
    }
  })

  it('como processo: código 2 e mensagem para o agente ao bloquear, 0 ao liberar', () => {
    const block = spawnSync(process.execPath, [HOOK], {
      input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: 'discover/sources/interviews/raw/a.md' } }),
      encoding: 'utf8',
    })
    assert.equal(block.status, 2)
    assert.match(block.stderr, /somente leitura/)

    const allow = spawnSync(process.execPath, [HOOK], {
      input: JSON.stringify({ tool_name: 'Read', tool_input: { file_path: 'discover/sources/interviews/raw/a.md' } }),
      encoding: 'utf8',
    })
    assert.equal(allow.status, 0)
  })
})
