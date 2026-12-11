// The page engine: one step per viewport, a scene per step, an ordered-dither dissolve
// between scenes driven by scroll, Pixel / ASCII rendering and Pause / Play.
import { P, S, clamp } from './draw.js'
import { SCENES } from './scenes.js'

const FPS = 12
const COLUMNS = 300 // reference width of a composition, in buffer pixels
const ZONE_ROWS = 72 // the scene area is about this many buffer pixels tall: pixel size follows it
const SKY = 0.7 // the sky (text) takes this share of the viewport; the scene, the rest
const PAN = 60 // buffer pixels a scene pans while the page scrolls one step
const BX = 2, BY = 3 // ASCII mode: one character covers BX×BY buffer pixels
const RAMP = [' ', '.', ':', '-', '=', '+', '#', '@']
const ASH = ['#fff', '#c4c4c4', '#acacac', '#8c8c8c', '#6c6c6c', '#4c4c4c', '#2c2c2c', '#111']
const B8 = [0, 32, 8, 40, 2, 34, 10, 42, 48, 16, 56, 24, 50, 18, 58, 26, 12, 44, 4, 36, 14, 46, 6, 38, 60, 28, 52, 20, 62, 30, 54, 22, 3, 35, 11, 43, 1, 33, 9, 41, 51, 19, 59, 27, 49, 17, 57, 25, 15, 47, 7, 39, 13, 45, 5, 37, 63, 31, 55, 23, 61, 29, 53, 21]

const canvas = document.getElementById('scene')
const ctx = canvas.getContext('2d')
const slot = document.querySelector('.slot')
const controls = document.querySelector('.controls')
const sceneName = document.getElementById('scene-name')
const anchors = [...document.querySelectorAll('.step')]
const articles = [...document.querySelectorAll('.step-text')]
const menu = document.querySelector('.menu')
const navLinks = [...menu.querySelectorAll('a')]
const steps = articles.map((el) => ({ id: el.dataset.id, scene: el.dataset.scene }))
for (const s of steps) if (!SCENES[s.scene]) console.warn(`Unknown scene "${s.scene}" in step "${s.id}".`)

const motion = matchMedia('(prefers-reduced-motion: reduce)')
let reduce = motion.matches
let mode = new URLSearchParams(location.search).get('mode') === 'ascii' ? 'ascii' : 'pixel'
let paused = reduce
let clock = 0, last = performance.now(), lastDraw = 0, dirty = true, raf = 0
let PX = 4, bufA, bufB, img, atlas = null, active = -1

// ---------- layout ----------
function layout() {
  const iw = innerWidth, ih = innerHeight
  // The scene starts below the text and never above 70% of the viewport.
  const textBottom = slot.getBoundingClientRect().bottom
  const topPx = clamp(Math.max(ih * SKY, textBottom + 16), 0, ih * 0.8)
  // Pixel size comes from the scene's height, so the whole composition scales with it.
  // On narrow screens it also keeps about 130 columns, so no key element falls off the sides.
  PX = clamp(Math.min(Math.round((ih - topPx) / ZONE_ROWS), Math.max(2, Math.floor(iw / 130))), 2, 8)
  S.W = Math.ceil(iw / PX)
  S.H = Math.ceil(ih / PX)
  S.cx = Math.round(S.W / 2)
  S.k = clamp(S.W / COLUMNS, 0.42, 1.15)
  S.top = Math.ceil(topPx / PX)
  // The controls bar covers the bottom: people (and labels) stay above it.
  const reserve = Math.ceil((controls.getBoundingClientRect().height + 16) / PX)
  S.ground = S.H - reserve - 8
  bufA = new Uint8Array(S.W * S.H)
  bufB = new Uint8Array(S.W * S.H)
  if (mode === 'pixel') {
    canvas.width = S.W; canvas.height = S.H
    canvas.style.width = S.W * PX + 'px'; canvas.style.height = S.H * PX + 'px'
    img = ctx.createImageData(S.W, S.H)
  } else {
    const dpr = Math.min(2, devicePixelRatio || 1)
    canvas.width = Math.round(S.W * PX * dpr); canvas.height = Math.round(S.H * PX * dpr)
    canvas.style.width = S.W * PX + 'px'; canvas.style.height = S.H * PX + 'px'
    buildAtlas(dpr)
  }
  dirty = true
}

/** One glyph per gray, each cell BX·PX wide and BY·PX tall. */
function buildAtlas(dpr) {
  const cw = Math.round(PX * BX * dpr), ch = Math.round(PX * BY * dpr)
  const a = document.createElement('canvas')
  a.width = cw * 8; a.height = ch
  const c = a.getContext('2d')
  c.font = `500 ${Math.round(ch * 0.92)}px "JetBrains Mono", ui-monospace, monospace`
  c.textBaseline = 'middle'
  c.textAlign = 'center'
  for (let i = 1; i < 8; i++) {
    c.fillStyle = ASH[i]
    c.fillText(RAMP[i], i * cw + cw / 2, ch / 2, cw)
  }
  atlas = { canvas: a, cw, ch }
}

// ---------- drawing ----------
function drawScene(buf, name, t, pan) {
  S.buf = buf
  buf.fill(0)
  const scene = SCENES[name]
  if (scene) scene(t, pan)
  // The sky holds the text: nothing above the scene zone may be darker than a light gray.
  const end = S.top * S.W
  for (let i = 0; i < end; i++) if (buf[i] > 2) buf[i] = 2
}

function progress() {
  const h = anchors[0].offsetHeight || innerHeight
  return clamp(scrollY / h, 0, steps.length - 1)
}

function render() {
  const p = progress()
  let a = Math.floor(p), f = p - a
  if (reduce) { a = Math.round(p); f = 0 }
  const b = Math.min(steps.length - 1, a + 1)
  const t = clock
  drawScene(bufA, steps[a].scene, t, (p - a) * PAN)
  if (f > 0.001 && b !== a) {
    drawScene(bufB, steps[b].scene, t, (p - b) * PAN)
    const th = f * 64, W = S.W
    for (let y = 0; y < S.H; y++) {
      const row = (y & 7) * 8, o = y * W
      for (let x = 0; x < W; x++) if (B8[row + (x & 7)] < th) bufA[o + x] = bufB[o + x]
    }
  }
  const name = steps[f > 0.5 ? b : a].scene
  if (sceneName.textContent !== name) sceneName.textContent = name
  setActive(Math.round(p))

  if (mode === 'pixel') {
    const d = img.data
    for (let i = 0, j = 0; i < bufA.length; i++, j += 4) { const v = P[bufA[i]]; d[j] = d[j + 1] = d[j + 2] = v; d[j + 3] = 255 }
    ctx.putImageData(img, 0, 0)
  } else {
    const { canvas: a, cw, ch } = atlas
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    // Each character shows the darkest pixel of its block, so thin lines survive.
    for (let y = 0, r = 0; y < S.H; y += BY, r++) {
      for (let x = 0, q = 0; x < S.W; x += BX, q++) {
        let c = 0
        for (let j = y; j < Math.min(S.H, y + BY); j++) for (let i = x; i < Math.min(S.W, x + BX); i++) c = Math.max(c, bufA[j * S.W + i])
        if (c) ctx.drawImage(a, c * cw, 0, cw, ch, q * cw, r * ch, cw, ch)
      }
    }
  }
}

// ---------- steps: text, hash ----------
function setActive(i) {
  if (i === active) return
  active = i
  articles.forEach((el, k) => {
    el.classList.toggle('active', k === i)
    el.classList.toggle('before', k < i)
    el.inert = k !== i // hidden steps leave the tab order and the accessibility tree
  })
  navLinks.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')))
  // On small screens the menu is a sideways row: keep the current link in view.
  if (menu.scrollWidth > menu.clientWidth) {
    const a = navLinks[i]
    menu.scrollTo({ left: a.offsetLeft - menu.clientWidth / 2 + a.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' })
  }
  const hash = '#' + steps[i].id
  if (location.hash !== hash) history.replaceState(null, '', hash)
}



// ---------- loop ----------
function loop(now) {
  raf = requestAnimationFrame(loop)
  const dt = Math.min(0.25, (now - last) / 1000)
  last = now
  if (!paused) clock += dt
  if (dirty || (!paused && now - lastDraw >= 1000 / FPS)) {
    lastDraw = now
    dirty = false
    render()
  }
}
function start() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop) } }
function stop() { cancelAnimationFrame(raf); raf = 0 }
document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()))

addEventListener('scroll', () => { dirty = true }, { passive: true })
addEventListener('resize', layout)
new ResizeObserver(() => layout()).observe(slot)
motion.addEventListener('change', (e) => { reduce = e.matches; paused = reduce; syncPause(); dirty = true })

// ---------- controls ----------
const modeButtons = document.querySelectorAll('[data-mode]')
function setMode(m) {
  mode = m
  modeButtons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === m)))
  layout()
}
modeButtons.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)))
const pauseButton = document.getElementById('pause')
function syncPause() {
  pauseButton.setAttribute('aria-pressed', String(paused))
  pauseButton.textContent = paused ? 'Play' : 'Pause'
}
pauseButton.addEventListener('click', () => { paused = !paused; syncPause(); dirty = true })
syncPause()

setMode(mode)
document.fonts?.ready.then(() => { layout() })
document.documentElement.classList.add('js')
start()
