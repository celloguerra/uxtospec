// Terminal questions, no dependencies: an arrow-key menu (❯), free text and yes/no.
// Enter accepts the default. Options marked disabled are shown dimmed and can't be chosen.

import { emitKeypressEvents } from 'node:readline'
import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'

const useColor = () => Boolean(stdout.isTTY) && process.env.NO_COLOR === undefined
const paint = (code, text) => (useColor() ? `\x1b[${code}m${text}\x1b[0m` : text)
export const dim = (t) => paint(2, t)
export const bold = (t) => paint(1, t)
export const accent = (t) => paint(36, t)
export const ok = (t) => paint(32, t)

/** Next selectable index from `index`, moving by `step` (±1), wrapping around and skipping disabled options. */
export function move(options, index, step) {
  for (let i = 1; i <= options.length; i++) {
    const next = (index + step * i + options.length * i) % options.length
    if (!options[next].disabled) return next
  }
  return index
}

/** The menu lines: the cursor ❯ on the selected option, hints dimmed, disabled options dimmed with "coming soon". */
export function menuLines(options, selected) {
  return options.map((o, i) => {
    const hint = o.disabled ? 'coming soon' : o.hint
    const label = `${o.label}${hint ? `  ${dim(`— ${hint}`)}` : ''}`
    if (o.disabled) return `    ${dim(`${o.label}  (coming soon)`)}`
    return i === selected ? `  ${accent('❯')} ${accent(o.label)}${hint ? `  ${dim(`— ${hint}`)}` : ''}` : `    ${label}`
  })
}

export function createPrompter() {
  /** Arrow keys (or j/k, or the option's number) move; Enter chooses. Ctrl+C quits. */
  async function choose(text, options, defaultValue) {
    let selected = Math.max(0, options.findIndex((o) => o.value === defaultValue && !o.disabled))
    if (options[selected].disabled) selected = move(options, selected, 1)
    stdout.write(`\n${bold(text)}\n`)
    let drawn = 0
    const draw = () => {
      if (drawn) stdout.write(`\x1b[${drawn}A\x1b[0J`)
      const lines = menuLines(options, selected)
      stdout.write(`${lines.join('\n')}\n`)
      drawn = lines.length
    }
    stdout.write('\x1b[?25l') // hide the cursor while the menu is open
    draw()

    emitKeypressEvents(stdin)
    stdin.setRawMode(true)
    stdin.resume()
    try {
      return await new Promise((resolve, reject) => {
        const onKey = (str, key = {}) => {
          if (key.ctrl && key.name === 'c') {
            stdin.off('keypress', onKey)
            reject(Object.assign(new Error('Cancelled.'), { code: 'CANCELLED' }))
            return
          }
          if (key.name === 'up' || key.name === 'k') selected = move(options, selected, -1)
          else if (key.name === 'down' || key.name === 'j' || key.name === 'tab') selected = move(options, selected, 1)
          else if (/^[1-9]$/.test(str ?? '') && options[Number(str) - 1] && !options[Number(str) - 1].disabled) selected = Number(str) - 1
          else if (key.name === 'return' || key.name === 'enter') {
            stdin.off('keypress', onKey)
            // Collapse the menu to the chosen answer.
            stdout.write(`\x1b[${drawn}A\x1b[0J  ${ok('✔')} ${options[selected].label}\n`)
            resolve(options[selected].value)
            return
          } else return
          draw()
        }
        stdin.on('keypress', onKey)
      })
    } finally {
      stdin.setRawMode(false)
      stdin.pause()
      stdout.write('\x1b[?25h')
    }
  }

  async function ask(text, defaultValue, validate) {
    const rl = createInterface({ input: stdin, output: stdout })
    try {
      for (;;) {
        const suffix = defaultValue ? ` ${dim(`(${defaultValue})`)}` : ''
        const raw = (await rl.question(`\n${bold(text)}${suffix}\n  ${accent('❯')} `)).trim()
        const value = raw === '' ? (defaultValue ?? '') : raw
        const error = validate?.(value)
        if (!error) return value
        stdout.write(`  ${error}\n`)
      }
    } finally {
      rl.close()
    }
  }

  async function confirm(text, defaultYes = true) {
    const rl = createInterface({ input: stdin, output: stdout })
    try {
      const raw = (await rl.question(`\n${bold(text)} ${dim(defaultYes ? '(Y/n)' : '(y/N)')} `)).trim().toLowerCase()
      if (raw === '') return defaultYes
      return raw === 'y' || raw === 'yes' || raw === 's' || raw === 'sim'
    } finally {
      rl.close()
    }
  }

  return { choose, ask, confirm, close: () => {} }
}
