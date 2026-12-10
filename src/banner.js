// Banner shown when the install wizard starts. No dependencies: ANSI colors and box drawing by hand.

// Provisional colors, to be replaced by the brand's.
const COLOR_START = '#7F5AF0'
const COLOR_END = '#2CB67D'

// figlet "ANSI Shadow", 67 columns. Fixed text: never generated at runtime.
const ART = `██╗   ██╗██╗  ██╗████████╗ ██████╗ ███████╗██████╗ ███████╗ ██████╗
██║   ██║╚██╗██╔╝╚══██╔══╝██╔═══██╗██╔════╝██╔══██╗██╔════╝██╔════╝
██║   ██║ ╚███╔╝    ██║   ██║   ██║███████╗██████╔╝█████╗  ██║
██║   ██║ ██╔██╗    ██║   ██║   ██║╚════██║██╔═══╝ ██╔══╝  ██║
╚██████╔╝██╔╝ ██╗   ██║   ╚██████╔╝███████║██║     ███████╗╚██████╗
 ╚═════╝ ╚═╝  ╚═╝   ╚═╝    ╚═════╝ ╚══════╝╚═╝     ╚══════╝ ╚═════╝`

const ART_WIDTH = 67
const MIN_COLUMNS = ART_WIDTH + 4

const HEADLINE = 'UX-centric layer for Spec-Driven Development'
const presentation = (version) => [
  { text: HEADLINE, style: 'bold' },
  { text: 'Research, validated prototypes and dev-ready specs.' },
  { text: '' },
  { text: 'Free & open source · MIT · github.com/celloguerra/uxtospec' },
  { text: `by Marcelo Guerra · v${version}`, style: 'dim' },
]

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))

/** Horizontal gradient, the same on every line, so the columns line up. */
function gradient(text, start, end) {
  const [a, b] = [rgb(start), rgb(end)]
  return text
    .split('\n')
    .map((line) =>
      [...line]
        .map((ch, i) => {
          if (ch === ' ') return ch
          const t = i / (ART_WIDTH - 1)
          const [r, g, bl] = a.map((v, k) => Math.round(v + (b[k] - v) * t))
          return `\x1b[38;2;${r};${g};${bl}m${ch}`
        })
        .join('') + '\x1b[0m',
    )
    .join('\n')
}

const STYLE = { bold: ['\x1b[1m', '\x1b[22m'], dim: ['\x1b[2m', '\x1b[22m'] }

/** Rounded box, padding 1 line and 3 columns, like boxen's padding 1. */
function box(lines, color) {
  const width = Math.max(...lines.map((l) => [...l.text].length))
  const pad = (l) => {
    const fill = ' '.repeat(width - [...l.text].length)
    const [on, off] = color && l.style ? STYLE[l.style] : ['', '']
    return `│   ${on}${l.text}${off}${fill}   │`
  }
  const blank = `│${' '.repeat(width + 6)}│`
  const rule = '─'.repeat(width + 6)
  return [`╭${rule}╮`, blank, ...lines.map(pad), blank, `╰${rule}╯`].join('\n')
}

/** The banner as text. columns: terminal width (undefined when unknown); color: ANSI on or off. */
export function renderBanner(version, { columns, color }) {
  if (columns !== undefined && columns < MIN_COLUMNS) {
    return `UXtoSpec v${version}\n${HEADLINE}\n\nUXtoSpec Installer v${version}\n`
  }
  const art = color ? gradient(ART, COLOR_START, COLOR_END) : ART
  return `${art}\n${box(presentation(version), color)}\n\n UXtoSpec Installer v${version} \n`
}

export function showBanner(version, { stream = process.stdout, env = process.env } = {}) {
  const color = Boolean(stream.isTTY) && env.NO_COLOR === undefined
  const columns = stream.isTTY ? stream.columns : undefined
  stream.write(`\n${renderBanner(version, { columns, color })}`)
}
