#!/usr/bin/env node
// Hook PreToolUse do UXtoSpec (segunda camada de proteção do raw/).
//
// Recusa que o agente escreva em `raw/` ou mexa em `.uxtospec/local/`,
// pelas ferramentas de arquivo ou por comandos de shell. A primeira camada
// é a regra `deny` do settings.json; a terceira, a permissão de escrita do
// sistema operacional, aplicada pela CLI na importação.
//
// Protocolo: recebe o evento em JSON pela entrada padrão. Sai com código 2
// para bloquear (a mensagem em stderr volta para o agente) e 0 para liberar.
//
// Arquivo do método: é substituído quando o UXtoSpec é atualizado.

import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const RAW = /(^|[\\/])raw([\\/]|$)/
const LOCAL = /\.uxtospec[\\/]local([\\/]|$)/

// No shell: o comando cita raw/ ou .uxtospec/local e faz algo que escreve.
const SHELL_REF = /(^|[\s'"=:\\/])raw([\\/\s'"]|$)|\.uxtospec[\\/]local/
const SHELL_WRITE =
  />|\btee\b|\bsed\s+(-[a-zA-Z]*i|--in-place)|\b(mv|cp|rm|rmdir|touch|mkdir|chmod|chown|ln|truncate|dd|rsync|install|unzip|tar|curl|wget|patch)\b|\bgit\s+(checkout|restore|reset|clean|pull|stash|apply|am|merge|rebase)\b/
// Redirecionamentos inofensivos não contam como escrita.
const BENIGN_REDIRECTS = /\d?>&\d|\d?>\s*\/dev\/null/g

const WRITE_TOOLS = new Set(['Edit', 'Write', 'MultiEdit', 'NotebookEdit'])

export function verdict(event) {
  const tool = event?.tool_name ?? ''
  const input = event?.tool_input ?? {}

  if (tool === 'Bash') {
    const cmd = String(input.command ?? '').replace(BENIGN_REDIRECTS, '')
    if (SHELL_REF.test(cmd) && SHELL_WRITE.test(cmd)) {
      return 'UXtoSpec: o agente não escreve em raw/ nem em .uxtospec/local/, nem pelo shell. Material bruto entra pela CLI (uxtospec import). Peça à pessoa.'
    }
    return null
  }

  if (!WRITE_TOOLS.has(tool)) return null

  const path = String(input.file_path ?? input.notebook_path ?? input.path ?? '')
  if (!path) return null
  if (LOCAL.test(path)) {
    return 'UXtoSpec: .uxtospec/local/ guarda a chave de participantes e é intocável pelo agente.'
  }
  if (RAW.test(path)) {
    return 'UXtoSpec: raw/ é somente leitura para o agente. Material bruto entra pela CLI (uxtospec import). Escreva o resultado em processed/.'
  }
  return null
}

// Executa só quando chamado como hook, não quando importado pelos testes.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let event = {}
  try {
    event = JSON.parse(readFileSync(0, 'utf8') || '{}')
  } catch {
    process.exit(0) // evento ilegível: não bloqueia o trabalho por erro do hook
  }
  const reason = verdict(event)
  if (reason) {
    process.stderr.write(reason + '\n')
    process.exit(2)
  }
  process.exit(0)
}
