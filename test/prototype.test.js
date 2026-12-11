import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'

const BIN = fileURLToPath(new URL('../bin/uxtospec.js', import.meta.url))
const dirs = []
after(() => {
  for (const d of dirs) {
    // raw/ stays locked: give write access back before deleting.
    spawnSync('chmod', ['-R', 'u+w', d])
    rmSync(d, { recursive: true, force: true })
  }
})

function tmp(prefix) {
  const dir = mkdtempSync(join(tmpdir(), prefix))
  dirs.push(dir)
  return dir
}

// A fake npm: "install" creates node_modules/, "run build" writes dist/index.html with the entry route.
function fakeNpm() {
  const bin = tmp('uxtospec-npm-')
  const npm = join(bin, 'npm')
  writeFileSync(npm, `#!/bin/sh
if [ "$1" = "install" ]; then mkdir -p node_modules; exit 0; fi
if [ "$1" = "run" ] && [ "$2" = "build" ]; then mkdir -p dist; echo "<html>entry=$VITE_ENTRY</html>" > dist/index.html; exit 0; fi
exit 1
`)
  chmodSync(npm, 0o755)
  return bin
}

const NPM_BIN = fakeNpm()

function cli(dir, args) {
  return spawnSync(process.execPath, [BIN, ...args, '--dir', dir], {
    encoding: 'utf8',
    env: { ...process.env, PATH: `${NPM_BIN}:${process.env.PATH}` },
  })
}

const git = (dir, ...args) => execFileSync('git', ['-c', 'user.email=t@example.com', '-c', 'user.name=t', ...args], { cwd: dir, encoding: 'utf8' }).trim()

function project() {
  const dir = tmp('uxtospec-proto-')
  let r = cli(dir, ['install', '--yes', '--lang', 'en'])
  assert.equal(r.status, 0, r.stderr)
  r = cli(dir, ['cycle', 'new', '2026-12-10-redesign', '--demand', 'full-redesign'])
  assert.equal(r.status, 0, r.stderr)
  git(dir, 'init', '-q', '-b', 'main')
  return dir
}

describe('uxtospec prototype init', () => {
  it('copies the app template once, with its .gitignore', () => {
    const dir = project()
    const r = cli(dir, ['prototype', 'init'])
    assert.equal(r.status, 0, r.stderr)
    for (const p of ['package.json', 'vite.config.ts', 'src/lib/service.ts', 'src/design-system/tokens.css', '.gitignore']) {
      assert.ok(existsSync(join(dir, 'uxtospec/prototype/app', p)), p)
    }
    assert.ok(!existsSync(join(dir, 'uxtospec/prototype/app/_gitignore')))
    assert.match(readFileSync(join(dir, 'uxtospec/prototype/app/vite.config.ts'), 'utf8'), /viteSingleFile/)

    const again = cli(dir, ['prototype', 'init'])
    assert.equal(again.status, 1)
    assert.match(again.stderr, /already exists/)
  })
})

describe('uxtospec publish', () => {
  function ready() {
    const dir = project()
    assert.equal(cli(dir, ['prototype', 'init']).status, 0)
    mkdirSync(join(dir, 'uxtospec/cycles/2026-12-10-redesign/slices'), { recursive: true })
    writeFileSync(join(dir, 'uxtospec/cycles/2026-12-10-redesign/slices/orders.md'), '# Slice: orders\n')
    git(dir, 'add', '-A')
    git(dir, 'commit', '-q', '-m', 'prototype')
    return dir
  }

  it('builds one file into a new round, writes round.yaml and tags the commit', () => {
    const dir = ready()
    const sha = git(dir, 'rev-parse', 'HEAD')
    const r = cli(dir, ['publish', 'orders'])
    assert.equal(r.status, 0, r.stderr)

    const round = join(dir, 'uxtospec/cycles/2026-12-10-redesign/validate/orders/round-01')
    assert.equal(readFileSync(join(round, 'prototype.html'), 'utf8').trim(), '<html>entry=/orders</html>')
    const yaml = readFileSync(join(round, 'round.yaml'), 'utf8')
    assert.match(yaml, new RegExp(`commit: ${sha}`))
    assert.match(yaml, /tag: proto\/2026-12-10-redesign\/orders\/r01/)
    assert.equal(git(dir, 'rev-parse', 'proto/2026-12-10-redesign/orders/r01^{commit}'), sha)

    // The next publish opens round 02; a round is never overwritten.
    git(dir, 'add', '-A')
    git(dir, 'commit', '-q', '-m', 'round 1')
    assert.equal(cli(dir, ['publish', 'orders']).status, 0)
    assert.ok(existsSync(join(dir, 'uxtospec/cycles/2026-12-10-redesign/validate/orders/round-02/prototype.html')))
    const again = cli(dir, ['publish', 'orders', '--round', '1'])
    assert.equal(again.status, 1)
    assert.match(again.stderr, /already published/)
  })

  it('refuses uncommitted prototype changes and unplanned slices', () => {
    const dir = ready()
    writeFileSync(join(dir, 'uxtospec/prototype/app/src/extra.ts'), 'export {}\n')
    let r = cli(dir, ['publish', 'orders'])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /uncommitted changes/)

    r = cli(dir, ['publish', 'payments'])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /slices\/payments\.md not found/)
    assert.ok(!existsSync(join(dir, 'uxtospec/cycles/2026-12-10-redesign/validate')))
  })
})

describe('uxtospec import --round', () => {
  it('brings a validation session into the round, with the participant code, and locks it', () => {
    const dir = project()
    assert.equal(cli(dir, ['prototype', 'init']).status, 0)
    mkdirSync(join(dir, 'uxtospec/cycles/2026-12-10-redesign/slices'), { recursive: true })
    writeFileSync(join(dir, 'uxtospec/cycles/2026-12-10-redesign/slices/orders.md'), '# Slice: orders\n')
    git(dir, 'add', '-A')
    git(dir, 'commit', '-q', '-m', 'prototype')

    const notes = join(tmp('uxtospec-in-'), 'session notes Joana.md')
    writeFileSync(notes, 'notes')
    let r = cli(dir, ['import', notes, '--round', 'orders/01', '--new-participant', 'user', '--name', 'Joana Test', '--date', '2026-12-12'])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Publish the round first/)

    assert.equal(cli(dir, ['publish', 'orders']).status, 0)
    r = cli(dir, ['import', notes, '--round', 'orders/01', '--new-participant', 'user', '--name', 'Joana Test', '--date', '2026-12-12'])
    assert.equal(r.status, 0, r.stderr)
    const raw = join(dir, 'uxtospec/cycles/2026-12-10-redesign/validate/orders/round-01/sessions/raw')
    assert.ok(existsSync(join(raw, '2026-12-12_session_U-01.md')))
    assert.ok(existsSync(join(dir, 'uxtospec/cycles/2026-12-10-redesign/validate/orders/round-01/sessions/processed')))
    assert.match(r.stdout, /uxtospec-validate/)

    r = cli(dir, ['import', notes, '--round', 'orders/01', '--source', 'interviews'])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /not both/)

    // --cycle names the cycle explicitly (e.g. a closed one, when rebuilding raw/).
    const other = join(tmp('uxtospec-in-'), 'more notes.md')
    writeFileSync(other, 'notes')
    r = cli(dir, ['import', other, '--cycle', '2026-12-10-redesign', '--round', 'orders/01', '--participant', 'U-01', '--kind', 'retest', '--date', '2026-12-13'])
    assert.equal(r.status, 0, r.stderr)
    assert.ok(existsSync(join(raw, '2026-12-13_retest_U-01.md')))
    r = cli(dir, ['import', other, '--cycle', '2026-01-01-nope', '--round', 'orders/01'])
    assert.equal(r.status, 1)
    assert.match(r.stderr, /Cycle 2026-01-01-nope not found/)
  })
})
