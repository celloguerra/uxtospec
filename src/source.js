// uxtospec source update code: clona ou atualiza os repositórios analisados.
//
// Cada repositório fica em discover/sources/code/raw/<nome>/ (fora do Git, travado).
// discover/sources/code/source.yaml registra URL, branch e o SHA analisado de cada um:
// é o que permite a quem só tem o Git saber de qual commit saiu cada achado F-COD.

import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { readConfig } from './config.js'
import { ensureSource, lock, unlock } from './raw.js'
import { today } from './triage.js'

const NAME_RE = /^[a-z0-9]+([._-][a-z0-9]+)*$/

function git(args, cwd) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' })
  if (r.error) throw new Error('git não encontrado. Instale o git para usar a fonte de código.')
  if (r.status !== 0) throw new Error(`git ${args.join(' ')} falhou:\n${r.stderr.trim()}`)
  return r.stdout.trim()
}

/** Lê o source.yaml (um mapa de repositórios, dois níveis). */
export function readSourceYaml(path) {
  const repos = {}
  if (!existsSync(path)) return repos
  let current = null
  for (const line of readFileSync(path, 'utf8').split(/\r?\n/)) {
    const repo = line.match(/^ {2}([^\s:#]+):\s*$/)
    const field = line.match(/^ {4}(url|branch|sha|updated):\s*(.*?)\s*$/)
    if (repo) repos[(current = repo[1])] = {}
    else if (field && current) repos[current][field[1]] = field[2]
  }
  return repos
}

function writeSourceYaml(path, repos) {
  const body = Object.entries(repos)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, r]) => `  ${name}:\n    url: ${r.url}\n    branch: ${r.branch}\n    sha: ${r.sha}\n    updated: ${r.updated}`)
    .join('\n')
  writeFileSync(path, `# Repositórios analisados na fonte code/. Gerado por "uxtospec source update code".
# Os clones ficam em raw/<nome>/, fora do Git. Achados F-COD valem para o SHA registrado aqui.
repos:
${body}
`)
}

function repoName(url) {
  return basename(url.replace(/\/+$/, '')).replace(/\.git$/, '').toLowerCase()
}

/**
 * Clona (primeira vez) ou atualiza um repositório da fonte code/.
 * Sem --repo, atualiza todos os já registrados.
 */
export function updateCode(root, { repo, name, ref }) {
  const { sources = [] } = readConfig(root)
  if (!sources.includes('code')) throw new Error('A fonte "code" não está ativa neste projeto (config.yaml).')

  const rawDir = join(root, 'discover', 'sources', 'code', 'raw')
  const yamlPath = join(root, 'discover', 'sources', 'code', 'source.yaml')
  const repos = readSourceYaml(yamlPath)
  const report = []

  let targets
  if (repo) {
    const n = name ?? repoName(repo)
    if (!NAME_RE.test(n)) throw new Error(`Nome inválido para a pasta do repositório: "${n}". Use --name com minúsculas e hífens.`)
    targets = [{ name: n, url: repo }]
  } else {
    targets = Object.entries(repos).map(([n, r]) => ({ name: n, url: r.url }))
    if (!targets.length) throw new Error('Nenhum repositório registrado. Informe --repo <url> na primeira vez.')
  }

  unlock(rawDir)
  try {
    const { created } = ensureSource(root, 'code')
    if (created) report.push(['criado', 'discover/sources/code/ (INSTRUCTIONS.md, raw/, processed/)'])

    for (const t of targets) {
      const dir = join(rawDir, t.name)
      if (!existsSync(dir)) {
        git(['clone', '--quiet', ...(ref ? ['--branch', ref] : []), t.url, dir], root)
        report.push(['clonado', `discover/sources/code/raw/${t.name}`])
      } else {
        if (ref) {
          git(['fetch', '--quiet', 'origin'], dir)
          git(['checkout', '--quiet', ref], dir)
        }
        const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], dir)
        if (branch !== 'HEAD') git(['pull', '--quiet', '--ff-only'], dir)
        report.push(['atualizado', `discover/sources/code/raw/${t.name}`])
      }
      const sha = git(['rev-parse', 'HEAD'], dir)
      const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], dir)
      const before = repos[t.name]?.sha
      repos[t.name] = { url: t.url, branch: branch === 'HEAD' ? (ref ?? 'detached') : branch, sha, updated: today() }
      report.push([before && before !== sha ? `SHA ${before.slice(0, 7)} → ${sha.slice(0, 7)}` : `SHA ${sha.slice(0, 7)}`, t.name])
    }
    writeSourceYaml(yamlPath, repos)
    report.push(['registrado', 'discover/sources/code/source.yaml'])
  } finally {
    lock(rawDir)
  }
  return report
}
