import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { renderBanner } from '../src/banner.js'

const ESC = '\x1b['

describe('banner', () => {
  it('shows the art, the box and the installer line, in color', () => {
    const out = renderBanner('1.2.3', { columns: 100, color: true })
    assert.ok(out.includes(ESC + '38;2;127;90;240m'), 'gradient starts at COLOR_START')
    assert.ok(out.includes(ESC + '38;2;44;182;125m'), 'gradient ends at COLOR_END')
    assert.match(out, /╭─+╮/)
    assert.ok(out.includes(`${ESC}1mUX-centric layer for Spec-Driven Development`))
    assert.ok(out.includes(`${ESC}2mby Marcelo Guerra · v1.2.3`))
    assert.match(out, / UXtoSpec Installer v1\.2\.3 /)
  })

  it('without color, keeps the art and the box with no escape codes', () => {
    const out = renderBanner('1.2.3', { columns: 100, color: false })
    assert.ok(!out.includes('\x1b'))
    assert.match(out, /██╗   ██╗██╗  ██╗/)
    assert.match(out, /│   Free & open source · MIT · github\.com\/celloguerra\/uxtospec\s+│/)
    // Every line of the box has the same width.
    const widths = new Set(out.split('\n').filter((l) => /^[╭│╰]/.test(l)).map((l) => [...l].length))
    assert.equal(widths.size, 1)
  })

  it('in a narrow terminal, prints plain text only', () => {
    const out = renderBanner('1.2.3', { columns: 60, color: true })
    assert.equal(out, 'UXtoSpec v1.2.3\nUX-centric layer for Spec-Driven Development\n\nUXtoSpec Installer v1.2.3\n')
  })
})
