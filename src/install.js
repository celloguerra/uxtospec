// Instalação do UXtoSpec num projeto.
//
// Regra de ouro: o trabalho do usuário nunca é sobrescrito.
// - Arquivos do método (.uxtospec/constitution.md, AGENTS.md, scripts/) são
//   substituídos, exceto quando foram editados localmente (detectado pelo manifesto).
// - config.yaml, local/, cycle.yaml e as pastas de etapa só são criados se faltarem.
// - .gitignore e CLAUDE.md recebem um bloco marcado; o resto do arquivo fica intacto.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { installClaudeMd, installSettings } from './claude.js'
import { ensureKeptDir, readText, replaceBlock, sha256, writeIfMissing } from './fsutil.js'
import { today } from './triage.js'

const PKG_ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const CORE = join(PKG_ROOT, 'core')

export const VERSION = JSON.parse(readFileSync(join(PKG_ROOT, 'package.json'), 'utf8')).version

const STAGE_DIRS = ['discover', 'define', 'prototype', 'specify', 'decisions']

const GITIGNORE_BLOCK = `# Material bruto: fica só na máquina de quem trabalha no projeto
**/raw/*
!**/raw/.gitkeep
# Chave de participantes e outros arquivos locais do método
.uxtospec/local/`

const PARTICIPANTS_HEADER = 'code,type,name,contact,consent,discard_by\n'

export function isInstalled(root) {
  return existsSync(join(root, '.uxtospec', 'config.yaml'))
}

function listFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    return statSync(path).isDirectory() ? listFiles(path) : [path]
  })
}

/** Copia os arquivos do método para .uxtospec/, respeitando edições locais. */
function installCore(root, report) {
  const target = join(root, '.uxtospec')
  const manifestPath = join(target, 'manifest.json')
  const manifest = existsSync(manifestPath)
    ? JSON.parse(readFileSync(manifestPath, 'utf8'))
    : { files: {} }
  const files = {}

  for (const src of listFiles(CORE)) {
    const rel = relative(CORE, src).split('\\').join('/')
    const dest = join(target, rel)
    const content = readFileSync(src, 'utf8')
    const current = readText(dest)

    if (current === null) {
      mkdirSync(dirname(dest), { recursive: true })
      writeFileSync(dest, content)
      report.push(['criado', `.uxtospec/${rel}`])
      files[rel] = sha256(content)
    } else if (current === content) {
      files[rel] = sha256(content)
    } else if (!manifest.files[rel] || sha256(current) !== manifest.files[rel]) {
      // Editado localmente desde a última instalação (ou criado fora do instalador): não sobrescreve.
      report.push(['mantido (editado localmente)', `.uxtospec/${rel}`])
      files[rel] = manifest.files[rel]
    } else {
      writeFileSync(dest, content)
      report.push(['atualizado', `.uxtospec/${rel}`])
      files[rel] = sha256(content)
    }
  }

  const next = JSON.stringify({ uxtospec: VERSION, files }, null, 2) + '\n'
  if (readText(manifestPath) !== next) writeFileSync(manifestPath, next)
}

function configYaml(a) {
  return `# Configuração do projeto UXtoSpec.
# Este arquivo é do projeto: o atualizador do método nunca o altera.
created_with: ${VERSION}       # versão do UXtoSpec que criou o projeto
language: pt-BR               # idioma do conteúdo do projeto
terrain: ${a.terrain.padEnd(23)}# greenfield | brownfield
scope: ${a.scope.padEnd(25)}# system | feature  (TODO(decisão): escopo no projeto ou no ciclo)
project_type: ${a.projectType.padEnd(18)}# site | e-commerce | system  (TODO(decisão): taxonomia)
target: ${a.target.padEnd(24)}# dev-team | openspec | spec-kit | bmad | vibe-coding
agents: [claude-code]
sources: [${a.sources.join(', ')}]
`
}

function cycleYaml(a) {
  return `# Ciclo do UXtoSpec: uma demanda. Depois de fechado (status: closed), a pasta não é mais editada.
id: ${a.cycle}
opened: ${today()}
demand: ${a.demand.padEnd(22)}# adjustment | new-feature | new-product | full-redesign
track: ${a.track.padEnd(23)}# sugerida por projeto × demanda; trocar exige decisão em decisions/
stages: [${a.stages.join(', ')}]
slices: []
status: active                # active | closed
`
}

/**
 * Instala ou atualiza o UXtoSpec em `root`.
 * @param {object} opts
 * @param {string} opts.root pasta do projeto
 * @param {object|null} opts.answers respostas resolvidas da triagem (null quando já instalado)
 * @returns {Array<[string, string]>} relatório: [ação, caminho]
 */
export function install({ root, answers }) {
  const report = []
  const fresh = !isInstalled(root)
  if (fresh && !answers) throw new Error('Projeto novo: a triagem é obrigatória.')

  installCore(root, report)

  if (fresh) {
    writeIfMissing(join(root, '.uxtospec', 'config.yaml'), configYaml(answers))
    report.push(['criado', '.uxtospec/config.yaml'])
  }

  if (writeIfMissing(join(root, '.uxtospec', 'local', 'participants.csv'), PARTICIPANTS_HEADER)) {
    report.push(['criado (local)', '.uxtospec/local/participants.csv'])
  }

  for (const dir of STAGE_DIRS) {
    if (ensureKeptDir(join(root, dir))) report.push(['criado', `${dir}/`])
  }

  if (fresh) {
    const path = join(root, 'cycles', answers.cycle, 'cycle.yaml')
    if (writeIfMissing(path, cycleYaml(answers))) report.push(['criado', `cycles/${answers.cycle}/cycle.yaml`])
  }

  const gitignorePath = join(root, '.gitignore')
  const gitignore = readText(gitignorePath) ?? ''
  const nextGitignore = replaceBlock(gitignore, GITIGNORE_BLOCK, { start: '# uxtospec:start', end: '# uxtospec:end' })
  if (nextGitignore !== gitignore) {
    writeFileSync(gitignorePath, nextGitignore)
    report.push([gitignore ? 'atualizado' : 'criado', '.gitignore'])
  }

  const claudeMd = installClaudeMd(root)
  if (claudeMd) report.push([claudeMd, 'CLAUDE.md (bloco uxtospec)'])
  const settings = installSettings(root)
  if (settings) report.push([settings, '.claude/settings.json (proteção do raw/)'])

  return report
}
