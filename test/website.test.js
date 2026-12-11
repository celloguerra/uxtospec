import assert from 'node:assert/strict'
import { existsSync, mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { build } from '../website/build.mjs'
import { SCENES } from '../website/src/scenes.js'

const content = JSON.parse(readFileSync(new URL('../website/content/en.json', import.meta.url), 'utf8'))

describe('website', () => {
  it('builds every step with its scene, text and link, plus the files for Pages and agents', () => {
    const out = build(mkdtempSync(join(tmpdir(), 'uxtospec-site-')))
    const html = readFileSync(join(out, 'index.html'), 'utf8')
    for (const s of content.steps) {
      assert.ok(SCENES[s.scene], `scene ${s.scene}`)
      assert.ok(html.includes(`id="${s.id}"`), `anchor ${s.id}`)
      assert.ok(html.includes(`>${s.heading}</h2>`), `heading ${s.heading}`)
    }
    // side navigation: one link per step, to its hash, in order; the first one marked current
    const nav = [...html.matchAll(/<li><a href="#([a-z-]+)"[^>]*>([^<]+)<\/a><\/li>/g)].map((m) => m[1])
    assert.deepEqual(nav, content.steps.map((s) => s.id))
    assert.match(html, /<a href="#why"[^>]*aria-current="location"/)
    // only the first step is reachable before the script runs: the others are inert
    assert.equal((html.match(/<article [^>]* inert>/g) ?? []).length, content.steps.length - 1)
    assert.doesNotMatch(html, /\{\{\w+\}\}/)
    assert.match(html, /<svg class="logo"[^>]*>/)
    assert.doesNotMatch(html, /fill="black"/)
    assert.match(html, /<link rel="canonical" href="https:\/\/uxtospec.org\/">/)
    assert.equal(readFileSync(join(out, 'CNAME'), 'utf8').trim(), 'uxtospec.org')
    for (const f of ['favicon.ico', 'favicon.svg', 'robots.txt', 'sitemap.xml', 'llms.txt', 'main.js', 'draw.js', 'scenes.js', 'style.css']) assert.ok(existsSync(join(out, f)), f)
  })

  it('every scene draws in its zone, at several moments of its loop', async () => {
    const { S } = await import('../website/src/draw.js')
    Object.assign(S, { W: 320, H: 180, top: 100, ground: 150, cx: 160, k: 1 })
    for (const [name, draw] of Object.entries(SCENES)) {
      for (const t of [0, 3.7, 11.2]) {
        S.buf = new Uint8Array(S.W * S.H)
        draw(t, 0)
        const below = S.buf.subarray(S.top * S.W).some((c) => c >= 5)
        assert.ok(below, `${name} draws dark pixels in its zone`)
      }
    }
  })

  it('stays out of the npm package', () => {
    const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
    assert.ok(!pkg.files.some((f) => f.startsWith('website')))
  })
})
