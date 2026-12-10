// Perguntas no terminal, sem dependências: lista numerada, Enter aceita o padrão.

import { createInterface } from 'node:readline/promises'
import { stdin, stdout } from 'node:process'

export function createPrompter() {
  const rl = createInterface({ input: stdin, output: stdout })

  async function choose(text, options, defaultIndex = 0) {
    stdout.write(`\n${text}\n`)
    options.forEach((o, i) => stdout.write(`  ${i + 1}. ${o.label}${i === defaultIndex ? '  (padrão)' : ''}\n`))
    for (;;) {
      const raw = (await rl.question(`Escolha [${defaultIndex + 1}]: `)).trim()
      if (raw === '') return options[defaultIndex].value
      const n = Number(raw)
      if (Number.isInteger(n) && n >= 1 && n <= options.length) return options[n - 1].value
      stdout.write(`Digite um número de 1 a ${options.length}.\n`)
    }
  }

  async function ask(text, defaultValue, validate) {
    for (;;) {
      const raw = (await rl.question(`\n${text} [${defaultValue}]: `)).trim()
      const value = raw === '' ? defaultValue : raw
      const error = validate?.(value)
      if (!error) return value
      stdout.write(`${error}\n`)
    }
  }

  async function confirm(text, defaultYes = true) {
    const raw = (await rl.question(`\n${text} [${defaultYes ? 'S/n' : 's/N'}]: `)).trim().toLowerCase()
    if (raw === '') return defaultYes
    return raw === 's' || raw === 'sim' || raw === 'y' || raw === 'yes'
  }

  return { choose, ask, confirm, close: () => rl.close() }
}
