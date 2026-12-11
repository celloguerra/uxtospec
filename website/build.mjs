#!/usr/bin/env node
// Builds the website into website/dist (or the folder given as the first argument).
// No dependencies: the page is a template filled from content/<lang>.json.
//
//   node website/build.mjs [out-dir]

import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SCENES } from './src/scenes.js'

const here = dirname(fileURLToPath(import.meta.url))
const out = resolve(process.argv[2] ?? join(here, 'dist'))
const DOMAIN = 'uxtospec.org'

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const indent = (s, n) => s.split('\n').map((l) => ' '.repeat(n) + l).join('\n')

const ICONS = {
  github: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/></svg>',
  youtube: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M2.5 2.5h11A2.5 2.5 0 0 1 16 5v6a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 0 11V5a2.5 2.5 0 0 1 2.5-2.5zM6.5 5v6L11 8z"/></svg>',
  npm: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M1.5 0h13A1.5 1.5 0 0 1 16 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 0 14.5v-13A1.5 1.5 0 0 1 1.5 0zM3.5 3.5v9h4.5v-6.5h2.5v6.5h2v-9z"/></svg>',
  linkedin: '<svg viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M2 0h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2zm1.5 6v7h2.2V6zm1.1-3.5a1.25 1.25 0 1 0 0 2.5 1.25 1.25 0 0 0 0-2.5zM7 6v7h2.2V9.4c0-1 .5-1.6 1.3-1.6.8 0 1.1.6 1.1 1.6V13H14V9c0-2.1-1.1-3.2-2.7-3.2-1 0-1.7.5-2.1 1.1V6z"/></svg>',
}

/** The official logo, inlined so it follows the text color. */
function logo() {
  const svg = readFileSync(join(here, 'assets', 'logo.svg'), 'utf8').trim()
  return svg
    .replace(/<svg\b[^>]*>/, '<svg class="logo" viewBox="0 0 207 49" role="img" aria-label="UXtoSpec" xmlns="http://www.w3.org/2000/svg">')
    .replace(/fill="(black|#000|#000000)"/g, 'fill="currentColor"')
    .replace(/\n/g, '')
}

function check(c) {
  const errors = []
  const ids = new Set()
  for (const [i, s] of c.steps.entries()) {
    const where = `steps[${i}]`
    if (!/^[a-z][a-z0-9-]*$/.test(s.id ?? '')) errors.push(`${where}: id must be kebab-case.`)
    if (ids.has(s.id)) errors.push(`${where}: duplicate id "${s.id}".`)
    ids.add(s.id)
    if (!SCENES[s.scene]) errors.push(`${where}: unknown scene "${s.scene}" (known: ${Object.keys(SCENES).join(', ')}).`)
    if (!s.heading) errors.push(`${where}: heading is missing.`)
    if (!s.text && !s.list && !s.todo) errors.push(`${where}: text, a list (or a todo placeholder) is missing.`)
    if (!s.nav) errors.push(`${where}: nav (the side menu label) is missing.`)
    const all = [s.text ?? '', (s.list ?? []).map((i) => (typeof i === 'string' ? i : `${i.term} ${i.text}`)), s.after ?? '']
    const words = all.flat().join(' ').split(/\s+/).filter(Boolean).length
    if (words > 140) errors.push(`${where}: text has ${words} words; keep it under about 130 so it fits the sky.`)
    if (!s.links?.length) errors.push(`${where}: one link is needed.`)
  }
  if (errors.length) throw new Error('content: ' + errors.join('\n  '))
}

/** Escapes, then turns `code` into <code>. */
const inline = (t) => esc(t).replace(/`([^`]+)`/g, '<code>$1</code>')

function article(s, i) {
  // text: a paragraph or a list of them; list: short lines (strings, or { term, text }); after: a closing paragraph
  const parts = []
  if (s.text) parts.push(...[s.text].flat().map((t) => `<p>${inline(t)}</p>`))
  if (s.list) {
    const tag = s.ordered ? 'ol' : 'ul'
    const items = s.list.map((it) => typeof it === 'string'
      ? `<li>${inline(it)}</li>`
      : `<li>${it.term ? `<strong>${inline(it.term)}</strong> ` : ''}${inline(it.text)}</li>`)
    parts.push(`<${tag} class="lines">\n    ${items.join('\n    ')}\n  </${tag}>`)
  }
  if (s.after) parts.push(`<p>${inline(s.after)}</p>`)
  if (!parts.length) parts.push(`<p class="todo">TODO: ${esc(s.todo)}</p>`)
  const body = parts.join('\n  ')
  const links = s.links.map((l) => `<a href="${esc(l.href)}">${esc(l.label)} →</a>`).join('\n  ')
  return `<article class="step-text${i === 0 ? ' active' : ''}" data-id="${s.id}" data-scene="${s.scene}"${i === 0 ? '' : ' inert'}>
  <h2>${esc(s.heading)}</h2>
  ${body}
  <p class="more">
  ${links}
  </p>
</article>`
}

function page(c) {
  const vars = {
    lang: c.lang,
    locale: c.locale,
    title: esc(c.title),
    description: esc(c.description),
    url: esc(c.url),
    statement: esc(c.statement),
    first: c.steps[0].id,
    firstScene: c.steps[0].scene,
    logo: logo(),
    articles: indent(c.steps.map(article).join('\n'), 6),
    menu: c.steps.map((s, i) => `      <li><a href="#${s.id}" data-label="${esc(s.nav)}"${i === 0 ? ' aria-current="location"' : ''}>${esc(s.nav)}</a></li>`).join('\n'),
    social: c.social.map((s) => s.href
      ? `      <li><a href="${esc(s.href)}" aria-label="${esc(s.label)}" title="${esc(s.label)}">${ICONS[s.icon]}</a></li>`
      : `      <li><span title="${esc(s.label)} (coming soon)">${ICONS[s.icon]}</span></li>`).join('\n'),
    anchors: c.steps.map((s) => `  <div class="step" id="${s.id}"></div>`).join('\n'),
  }
  const html = readFileSync(join(here, 'src', 'index.html'), 'utf8')
  return html.replace(/\{\{(\w+)\}\}/g, (m, k) => {
    if (!(k in vars)) throw new Error(`template: unknown placeholder ${m}`)
    return vars[k]
  })
}

function sitemap(c) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${esc(c.url)}</loc></url>
</urlset>
`
}

export function build(dest = out) {
  const content = JSON.parse(readFileSync(join(here, 'content', 'en.json'), 'utf8'))
  check(content)
  rmSync(dest, { recursive: true, force: true })
  mkdirSync(dest, { recursive: true })
  writeFileSync(join(dest, 'index.html'), page(content))
  for (const f of ['style.css', 'main.js', 'draw.js', 'scenes.js']) copyFileSync(join(here, 'src', f), join(dest, f))
  for (const f of ['llms.txt', 'favicon.ico', 'favicon.svg']) copyFileSync(join(here, 'static', f), join(dest, f))
  writeFileSync(join(dest, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${content.url}sitemap.xml\n`)
  writeFileSync(join(dest, 'sitemap.xml'), sitemap(content))
  writeFileSync(join(dest, 'CNAME'), DOMAIN + '\n')
  writeFileSync(join(dest, '.nojekyll'), '')
  return dest
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(`Website built in ${build()}`)
  } catch (err) {
    console.error(err.message)
    process.exit(1)
  }
}
