// Scene registry. Each scene is draw(t, pan): t in seconds, pan in buffer pixels
// (0 when its step is at rest, it grows while the page scrolls away from it).
// It writes palette indices into S.buf. To add a scene: write a function, add it to SCENES,
// and point a step at its name in content/<lang>.json.
import {
  S, hash, mod, clamp, lerp, ease, seg, fbm, dith, px, rect, frame, col, line, disc, floor, room,
  clouds, birds, sun, label, person,
} from './draw.js'

/** Horizontal position: `v` pixels from the center, compressed on narrow screens. */
const at = (v, pan = 0) => Math.round(S.cx + v * S.k - pan)

/** A sheet of paper (4×3) with a shadow line. */
function paper(x, y) {
  rect(x, y, 4, 3, 0); px(x + 1, y + 1, 4); px(x + 2, y + 1, 4); rect(x, y + 3, 4, 1, 5)
}

function chair(x, g, d) {
  rect(x - 1, g - 6, 6, 1, 6)
  col(x, g - 5, g, 6); col(x + 4, g - 5, g, 6)
  col(d > 0 ? x - 1 : x + 5, g - 13, g - 6, 6)
}

function desk(x, g, w = 20) {
  rect(x - (w >> 1), g - 9, w, 1, 6)
  rect(x - (w >> 1), g - 8, w, 1, 4)
  col(x - (w >> 1) + 1, g - 7, g, 6); col(x + (w >> 1) - 2, g - 7, g, 6)
}

// ---------- 1. Why it exists: a supermarket ----------
function supermarket(t, pan) {
  const { W, ground: g } = S
  clouds(t, 3, 10, pan); birds(t, 3, 20)
  const wt = room(48)
  // ceiling lights
  for (let x = mod(-Math.round(pan * 0.5), 40) + 10; x < W; x += 40) { col(x, wt + 1, wt + 3, 4); rect(x - 2, wt + 3, 5, 1, 3) }
  // back shelves, tiled
  const top = Math.max(wt + 6, g - 34), off = Math.round(pan * 0.6)
  for (let u = Math.floor(off / 26) - 1; u <= Math.floor((off + W) / 26) + 1; u++) {
    const x0 = u * 26 - off
    col(x0, top, g, 5); col(x0 + 24, top, g, 5)
    for (let b = g - 2; b > top; b -= 8) {
      rect(x0, b, 25, 1, 5)
      let x = x0 + 1
      while (x < x0 + 23) {
        const w = 2 + Math.floor(hash(x * 7 + u * 131, b) * 3), h = 3 + Math.floor(hash(x + u * 17, b + 3) * 4)
        if (x + w > x0 + 24) break
        rect(x, b - h, w, h, 2 + Math.floor(hash(u * 31 + x, b) * 3))
        x += w + (hash(x, u) > 0.8 ? 1 : 0)
      }
    }
  }
  floor(g, 2.2, 3.4)
  rect(0, g, S.W, 1, 4)

  // checkout at the end of the aisle, with the cashier behind it
  const ck = at(105, pan)
  person({ x: ck + 2, g, d: -1, shirt: 2, hand: [Math.round(Math.sin(t * 3) * 2) + 3, 2] })
  rect(ck - 10, g - 8, 22, 8, 5); rect(ck - 10, g - 9, 22, 1, 3)
  rect(ck + 5, g - 14, 6, 5, 6); rect(ck + 6, g - 13, 4, 2, 1)

  // the shopper: walks, stops to check the list, walks to the checkout
  const T = mod(t, 16), xA = -16, xM = at(-25, pan), xC = ck - 30
  let x, walking = true
  if (T < 6) x = lerp(xA, xM, T / 6)
  else if (T < 9) { x = xM; walking = false }
  else if (T < 14) x = lerp(xM, xC, ease((T - 9) / 5))
  else { x = xC; walking = false }
  x = Math.round(x)
  const checking = T >= 6 && T < 9
  const p = person({
    x, g, d: 1, shirt: 3, walk: walking ? x / 2 : null,
    hand: checking ? [1, -1] : [4, 2], handFar: checking ? [2, 0] : null,
  })
  if (checking) { rect(p.hand[0], p.hand[1] - 3, 3, 4, 0); px(p.hand[0] + 1, p.hand[1] - 2, 5); px(p.hand[0] + 1, p.hand[1], 5) }
  // cart: handle, basket with a few products, wheels
  const cx0 = x + 6
  line(x + 4, g - 11, cx0, g - 13, 6)
  frame(cx0, g - 13, 10, 7, 6)
  for (let i = 1; i < 9; i += 2) col(cx0 + i, g - 12, g - 7, 4)
  rect(cx0 + 2, g - 15, 2, 3, 5); rect(cx0 + 5, g - 16, 2, 4, 3); rect(cx0 + 7, g - 14, 2, 2, 6)
  rect(cx0, g - 4, 10, 1, 6); col(cx0 + 1, g - 6, g - 4, 6); col(cx0 + 8, g - 6, g - 4, 6)
  px(cx0 + 1, g - 1, 7); px(cx0 + 8, g - 1, 7); px(cx0 + 1, g - 2, 7); px(cx0 + 8, g - 2, 7)
}

// ---------- 2. Where it fits: an office ----------
function office(t, pan) {
  const { ground: g } = S
  clouds(t, 3, 30, pan); birds(t, 2, 40)
  const wt = room(44)
  for (const v of [-60, 60]) {
    const wx = at(v, pan * 0.5), wy = wt + 6
    rect(wx - 9, wy, 18, 12, 0); frame(wx - 9, wy, 18, 12, 3); col(wx, wy, wy + 12, 3); rect(wx - 9, wy + 6, 18, 1, 3)
  }
  floor(g, 3, 4.2)
  rect(0, g, S.W, 1, 5)

  const A = at(-100, pan), B = at(0, pan), C = at(100, pan)
  // desk A: the UX person talks with a user
  const speaker = Math.floor(t / 1.6) % 2
  chair(A - 16, g, 1); chair(A + 12, g, -1)
  const user = person({ x: A - 14, g, d: 1, sit: 5, shirt: 2, hand: speaker === 0 ? [3, Math.round(Math.sin(t * 6))] : [4, 3] })
  const ux = person({ x: A + 12, g, d: -1, sit: 5, shirt: 4, hand: speaker === 1 ? [3, Math.round(Math.sin(t * 6))] : [4, 3] })
  desk(A, g, 18)
  const talker = speaker === 0 ? user : ux
  const bx = talker.head[0] - 2, by = talker.head[1] - 6
  rect(bx, by, 7, 4, 0); frame(bx, by, 7, 4, 3); px(bx + 2, by + 4, 3)
  for (let i = 0; i < 3; i++) if (Math.floor(t * 4) % 4 > i) px(bx + 2 + i, by + 2, 5)

  // desk B: the designer
  chair(B - 12, g, 1)
  person({ x: B - 10, g, d: 1, sit: 5, shirt: 3, hand: [4, 3 + (Math.floor(t * 5) % 2)] })
  desk(B + 2, g, 16)

  // desk C: the developer at a computer
  chair(C + 12, g, -1)
  person({ x: C + 10, g, d: -1, sit: 5, shirt: 2, hand: [4, 3 + (Math.floor(t * 8) % 2)], handFar: [4, 3 + (Math.floor(t * 8 + 1) % 2)] })
  desk(C, g, 20)
  rect(C - 8, g - 19, 11, 8, 7); rect(C - 7, g - 18, 9, 6, 1)
  for (let r = 0; r < 3; r++) {
    const w = 2 + Math.floor(hash(r, Math.floor(t * 2)) * 6)
    rect(C - 6, g - 17 + r * 2, w, 1, 3)
  }
  col(C - 3, g - 11, g - 9, 6); rect(C - 2, g - 10, 5, 1, 5)

  // the sheet of paper travels from desk to desk until it reaches the developer
  const T = mod(t, 10), pA = [A - 2, g - 12], pB = [B + 2, g - 12], pC = [C + 2, g - 12]
  let q
  if (T < 2.5) q = pA
  else if (T < 4) { const f = ease(seg(T, 2.5, 4)); q = [lerp(pA[0], pB[0], f), lerp(pA[1], pB[1], f) - Math.sin(f * Math.PI) * 14] }
  else if (T < 6.5) q = pB
  else if (T < 8) { const f = ease(seg(T, 6.5, 8)); q = [lerp(pB[0], pC[0], f), lerp(pB[1], pC[1], f) - Math.sin(f * Math.PI) * 14] }
  else q = pC
  paper(Math.round(q[0]), Math.round(q[1]))
}

// ---------- 3. How it works: the double diamond on a wall of sticky notes ----------
function diamond(t, pan) {
  const { ground: g } = S
  clouds(t, 2, 50, pan); birds(t, 2, 60)
  room(44)
  floor(g, 3, 4.2)
  rect(0, g, S.W, 1, 5)
  const half = Math.round(118 * S.k), L = at(0, pan) - half, R = at(0, pan) + half, M = at(0, pan)
  const by = g - 33, bh = 28, mid = by + 14, hh = 11
  rect(L - 6, by, R - L + 12, bh, 0); frame(L - 6, by, R - L + 12, bh, 4)
  rect(L - 6, by + bh, R - L + 12, 1, 5)
  // the two diamonds, faint and dotted
  for (const [a, b] of [[L, M], [M, R]]) {
    const w = b - a
    for (let i = 0; i <= w; i += 2) {
      const u = i / w, dy = Math.round(hh * (1 - Math.abs(2 * u - 1)))
      px(a + i, mid - dy, 2); px(a + i, mid + dy, 2)
    }
  }
  // notes: diverge (placed one by one), then converge to the vertex; twice
  const T = mod(t, 20), n = 11
  const phases = [[0, 5, 8], [8, 13, 16]] // [start, all placed, converged]
  let target = null
  for (let dI = 0; dI < 2; dI++) {
    const [s0, s1, s2] = phases[dI], a = dI ? M : L, b = dI ? R : M, w = b - a
    if (T < s0) continue
    for (let j = 0; j < n; j++) {
      const placedAt = s0 + ((j + 1) / n) * (s1 - s0)
      if (T < placedAt - (s1 - s0) / n) break
      const u = 0.12 + 0.76 * hash(j, dI * 7 + 1)
      const spread = hh * (1 - Math.abs(2 * u - 1)) - 1
      const sx = a + u * w, sy = mid + (hash(j, dI * 7 + 2) * 2 - 1) * spread - 1
      const f = ease(seg(T, s1 + 0.2, s2))
      const ex = b - 2 + (hash(j, 9) - 0.5) * 3, ey = mid - 1 + (hash(j, 8) - 0.5) * 3
      const nx = Math.round(lerp(sx, ex, f)), ny = Math.round(lerp(sy, ey, f))
      rect(nx, ny, 3, 2, 2 + Math.floor(hash(j, dI) * 3)); px(nx, ny + 2, 5)
      if (T < s1 && T >= placedAt - (s1 - s0) / n) target = [nx + 1, ny + 1]
      if (T >= s1 && T < s2) target = [Math.round(lerp(a + w / 2, b, f)), mid]
    }
  }
  // the person follows the work along the wall
  const tx = target ? target[0] - 4 : M - 6
  const x = Math.round(clamp(tx, L - 4, R - 6))
  const moving = target && T % 0.45 < 0.2
  person({ x, g, d: 1, shirt: 3, walk: moving ? x / 2 + T * 4 : null, reach: target || null })
}

// ---------- 4. Stages: one street, five moments ----------
const STAGES = ['discover', 'define', 'prototype', 'validate', 'specify']
function street(t, pan) {
  const { W, H, top, ground: g } = S
  sun(W * 0.82 - pan * 0.1, 5); clouds(t, 3, 70, pan); birds(t, 3, 80)
  const gap = 62, ww = gap * 4 + 80, step = 5.4, T = mod(t, step * 5)
  const i = Math.floor(T / step), local = T - i * step
  const stand = (k) => 40 + k * gap - 12
  const from = i === 0 ? -14 : stand(i - 1), walkerW = lerp(from, stand(i), ease(seg(local, 0, 2.2)))
  const cam = W >= ww ? -(W - ww) / 2 : clamp(walkerW - W / 2, 0, ww - W)
  const sx = (wx) => Math.round(wx - cam - pan)

  // buildings behind, slow
  const off = Math.round((cam + pan) * 0.4)
  for (let u = Math.floor(off / 34) - 1; u <= Math.floor((off + W) / 34) + 1; u++) {
    const h = 18 + Math.floor(hash(u, 71) * 22), x0 = u * 34 - off, w = 26 + Math.floor(hash(u, 72) * 6)
    const y0 = Math.max(top + 2, g - h)
    rect(x0, y0, w, g - y0, 1); frame(x0, y0, w, g - y0 + 1, 2)
    for (let wy = y0 + 3; wy < g - 4; wy += 5) for (let wx = x0 + 3; wx < x0 + w - 3; wx += 5) rect(wx, wy, 2, 2, 2)
  }
  // sidewalk with the labels, curb, road
  rect(0, g, W, Math.min(9, H - g), 2)
  for (let x = 0; x < W; x++) if (mod(x + Math.round(cam + pan), 9) === 0) col(x, g, g + 9, 3)
  rect(0, g + 9, W, 1, 5)
  floor(g + 10, 5.6, 6.2)
  for (let x = 0; x < W; x++) if (mod(x + Math.round(cam + pan), 10) < 5) px(x, g + 13, 3)

  for (let k = 0; k < 5; k++) {
    const x = sx(40 + k * gap), here = k === i && local > 2.2, f = here ? seg(local, 2.2, step) : (k < i ? 1 : 0)
    label(STAGES[k], x, g + 2, here ? 7 : 5)
    if (k === 0) { // a market stall, watched
      for (let a = 0; a < 18; a += 3) rect(x - 4 + a, g - 22, 3, 3, a % 6 ? 2 : 4)
      col(x - 4, g - 19, g, 6); col(x + 13, g - 19, g, 6)
      person({ x: x + 6, g, d: -1, shirt: 4, hand: [3, Math.round(Math.sin(t * 4)) + 1] })
      rect(x - 4, g - 9, 18, 9, 5); rect(x - 4, g - 10, 18, 1, 3)
      for (let a = 0; a < 5; a++) disc(x - 1 + a * 3, g - 12, 1, 3 + (a % 3))
    }
    if (k === 1) { // a board of notes
      col(x + 2, g - 14, g, 6)
      rect(x - 5, g - 24, 15, 11, 0); frame(x - 5, g - 24, 15, 11, 5)
      const lines = Math.floor(f * 8)
      for (let r = 0; r < Math.min(4, lines); r++) rect(x - 3, g - 22 + r * 2, 4 + ((r * 5) % 7), 1, 4)
    }
    if (k === 2) { // an easel with a screen being sketched
      line(x - 2, g, x + 3, g - 24, 6); line(x + 9, g, x + 4, g - 24, 6)
      rect(x - 2, g - 24, 12, 16, 0); frame(x - 2, g - 24, 12, 16, 5)
      const per = 2 * (6 + 10), done = Math.floor(f * 1.6 * per)
      for (let s = 0; s < Math.min(done, per); s++) {
        const p = s < 6 ? [s, 0] : s < 16 ? [6, s - 6] : s < 22 ? [6 - (s - 16), 10] : [0, 10 - (s - 22)]
        px(x + 1 + p[0], g - 22 + p[1], 7)
      }
      if (f > 0.65) { rect(x + 2, g - 20, 4, 2, 3); rect(x + 2, g - 17, 4, 1, 4); rect(x + 2, g - 15, 3, 1, 4) }
    }
    if (k === 3) { // someone tries the prototype on a phone
      const tester = person({ x: x + 7, g, d: -1, shirt: 2, hand: [3, -1], handFar: [3, 0] })
      rect(tester.hand[0] - 1, tester.hand[1] - 2, 2, 3, 7); px(tester.hand[0] - 1, tester.hand[1] - 1, Math.floor(t * 3) % 2 ? 1 : 3)
      if (here && local > 3.6) { px(x + 4, g - 24, 5); px(x + 5, g - 23, 5); px(x + 6, g - 24, 5); px(x + 7, g - 25, 5) }
    }
    if (k === 4) { // the spec, handed to a developer at a café table
      rect(x + 2, g - 9, 14, 1, 6); col(x + 9, g - 8, g, 6); rect(x + 7, g - 1, 5, 1, 6)
      chair(x + 16, g, -1)
      person({ x: x + 15, g, d: -1, sit: 5, shirt: 4, hand: [4, 3 + (Math.floor(t * 6) % 2)] })
      rect(x + 6, g - 12, 6, 3, 7); rect(x + 7, g - 11, 4, 1, 1)
      if (f > 0.55) paper(x + 2, g - 12)
    }
  }

  // the same person, at every moment
  const wx = Math.round(sx(walkerW)), walking = local < 2.2
  const acting = !walking
  let hand = null, reach = null
  if (acting && i === 0) hand = [1, -2]
  if (acting && i === 1) reach = [sx(40 + gap) - 1 + Math.floor(t * 4) % 3, g - 18]
  if (acting && i === 2) reach = [sx(40 + 2 * gap) + 3 + Math.round(Math.sin(t * 5) * 2), g - 17 + Math.round(Math.cos(t * 5) * 2)]
  if (acting && i === 3) hand = [3, 1]
  if (acting && i === 4) hand = seg(local, 2.2, step) < 0.55 ? [6, 2] : [1, 5]
  const p = person({ x: wx, g, d: 1, shirt: 3, walk: walking ? walkerW / 2 : null, hand, reach })
  if (acting && i === 3) { rect(p.hand[0], p.hand[1] - 2, 3, 4, 0); frame(p.hand[0], p.hand[1] - 2, 3, 4, 5) }
  if (acting && i === 4 && seg(local, 2.2, step) < 0.55) paper(p.hand[0], p.hand[1] - 2)
}

// ---------- 5. Principles: a calm field ----------
function field(t, pan) {
  const { W, H, top, ground: g } = S
  const h = g - top
  sun(W * 0.8 - pan * 0.05, Math.max(4, Math.round(h * 0.07))); clouds(t, 4, 90, pan); birds(t, 4, 100)
  const far = (x) => Math.round(g - h * 0.12 - h * 0.32 * fbm((x + pan * 0.25) * 0.009, 11))
  const mid = (x) => Math.round(g - h * 0.03 - h * 0.18 * fbm((x + pan * 0.55) * 0.016 + 3, 22))
  for (let x = 0; x < W; x++) col(x, Math.max(top + 1, far(x)), H, 2)
  for (let x = 0; x < W; x++) { const tp = mid(x); for (let y = tp; y < H; y++) px(x, y, dith(x, y, 3 + Math.min(1, (y - tp) / (h * 0.25)))) }
  // farmhouse
  const hx = at(-90, pan * 0.55), hy = mid(hx + 5)
  rect(hx, hy - 6, 12, 6, 5)
  for (let j = 0; j < 4; j++) rect(hx - 1 + j, hy - 7 - j, 14 - j * 2, 1, 6)
  px(hx + 3, hy - 4, 2); px(hx + 8, hy - 4, 2); rect(hx + 5, hy - 3, 2, 3, 7)
  // windmill
  const wx = at(75, pan * 0.55), wb = mid(wx), th = Math.round(h * 0.3), hubY = wb - th
  for (let j = 0; j < th; j++) { const half = Math.round(1 + (j / th) * 2); rect(wx - half, hubY + j, half * 2 + 1, 1, 5) }
  const Lb = Math.round(h * 0.2), a0 = t * 0.9
  for (let b = 0; b < 4; b++) {
    const a = a0 + (b * Math.PI) / 2, ca = Math.cos(a), sa = Math.sin(a)
    line(wx, hubY, wx + ca * Lb, hubY + sa * Lb, 6)
    line(wx - sa * 1.5 + ca * 3, hubY + ca * 1.5 + sa * 3, wx - sa * 1.5 + ca * Lb, hubY + ca * 1.5 + sa * Lb, 5)
  }
  px(wx, hubY, 7)
  // near field
  for (let y = g; y < H; y++) for (let x = 0; x < W; x++) px(x, y, dith(x, y, 4 + Math.min(1.4, ((y - g) / Math.max(1, H - g)) * 1.6)))
  // fence
  const f0 = at(-70, pan), f1 = at(10, pan)
  for (let x = f0; x <= f1; x += 7) col(x, g - 8, g, 6)
  rect(f0, g - 7, f1 - f0 + 1, 1, 5); rect(f0, g - 4, f1 - f0 + 1, 1, 5)
  // the person on the phone, leaning on the fence; shifts weight now and then
  const x = at(-12, pan), shift = Math.floor(t / 4) % 3 === 2
  const p = person({ x, g, d: 1, shirt: 5, hand: [0, -4], handFar: shift ? [-1, 3] : [0, 5] })
  rect(p.hand[0], p.hand[1] - 1, 1, 3, 7)
  // wheat in front
  for (let x = -3; x < W + 3; x++) {
    const w = x + Math.round(pan)
    if (hash(w, 4) < 0.35) continue
    const shh = 2 + Math.floor(hash(w, 5) * 4)
    const sw = Math.round(Math.sin(t * 2.2 + w * 0.18) * 1.2 + Math.sin(t * 1.1 + w * 0.05) * 0.8)
    const base = g + 2 + Math.floor(hash(w, 6) * 3)
    line(x, base, x + sw, base - shh, 5)
    px(x + sw, base - shh, 6)
  }
}

// ---------- 6. Inspirations: a library ----------
function bookcase(x0, w, topY, g, seed, gapAt) {
  rect(x0, topY, w, g - topY, 2)
  frame(x0, topY, w, g - topY, 6)
  for (let b = g - 1; b > topY + 2; b -= 9) {
    rect(x0, b, w, 1, 6)
    let x = x0 + 1
    while (x < x0 + w - 2) {
      const bw = 1 + Math.floor(hash(x * 3 + seed, b) * 2), bh = 5 + Math.floor(hash(x + seed, b + 1) * 3)
      if (x + bw > x0 + w - 1) break
      const gone = gapAt && gapAt[0] >= x && gapAt[0] < x + bw + 1 && gapAt[1] === b
      if (!gone) rect(x, b - bh, bw, bh, 3 + Math.floor(hash(x + seed * 7, b) * 3))
      x += bw
    }
  }
}
function library(t, pan) {
  const { ground: g } = S
  clouds(t, 2, 110, pan); birds(t, 2, 120)
  const wt = room(48)
  const topY = Math.max(wt + 3, g - 40)
  floor(g, 3.2, 4.4)
  rect(0, g, S.W, 1, 5)
  const B0 = at(5, pan * 0.8), shelfBoard = g - 1 - 9 * 2 // the third shelf from the floor
  const bookX = B0 + 22

  // timeline: browse, reach, read, put back, browse back
  const T = mod(t, 18)
  const x0 = B0 + 6, x1 = bookX - 4
  let x = x0, walk = null, inHand = false, reading = false, reach = null
  if (T < 3) { x = lerp(x0, x1, ease(T / 3)); walk = x / 2 }
  else if (T < 4.5) { x = x1; reach = [bookX + 1, shelfBoard - 3] }
  else if (T < 11.5) { x = x1; reading = true; inHand = true }
  else if (T < 13) { x = x1; reach = [bookX + 1, shelfBoard - 3]; inHand = T < 12.2 }
  else if (T < 16) { x = lerp(x1, x0, ease((T - 13) / 3)); walk = x / 2 }
  x = Math.round(x)
  const out = (T >= 4.2 && T < 12.2)
  bookcase(B0, 46, topY, g, 3, out ? [bookX, shelfBoard] : null)
  bookcase(B0 + 50, 30, topY, g, 9, null)
  bookcase(at(-130, pan * 0.8), 34, topY, g, 5, null)

  // a reader in an armchair, with a lamp
  const ax = at(-70, pan)
  rect(ax - 3, g - 7, 14, 7, 5); rect(ax - 4, g - 14, 3, 14, 5); rect(ax + 10, g - 9, 3, 9, 5)
  person({ x: ax + 1, g: g - 1, d: 1, sit: 5, shirt: 2, hand: [3, 1], handFar: [3, 1] })
  rect(ax + 4, g - 15, 4, 3, 0); px(ax + 6, g - 15, 5); col(ax + 6, g - 15, g - 12, 5)
  if (Math.floor(t / 3) % 4 === 3) px(ax + 5, g - 16, 0)
  col(ax - 12, g - 24, g, 6); rect(ax - 15, g - 26, 7, 3, 4); rect(ax - 14, g - 1, 5, 1, 6)

  const p = person({ x, g, d: 1, shirt: 0, walk, reach, hand: reading ? [3, 2] : null, handFar: reading ? [3, 2] : null })
  if (inHand && reading) {
    const bx = p.hand[0] - 1, by = p.hand[1] - 3
    rect(bx, by, 5, 3, 0); col(bx + 2, by, by + 3, 5)
    if (Math.floor(T * 2) % 7 === 0) px(bx + 3, by - 1, 0)
  } else if (inHand) rect(p.hand[0] - 1, p.hand[1] - 5, 2, 6, 6)
}

// ---------- 7. Author and contribute: a desk ----------
function author(t, pan) {
  const { ground: g } = S
  clouds(t, 3, 130, pan); birds(t, 3, 140)
  const wt = room(44)
  floor(g, 3, 4.2)
  rect(0, g, S.W, 1, 5)
  const C = at(0, pan)
  // window and a small shelf on the wall
  const wx = at(-70, pan * 0.5), wy = wt + 6
  rect(wx - 10, wy, 20, 14, 0); frame(wx - 10, wy, 20, 14, 3); col(wx, wy, wy + 14, 3); rect(wx - 10, wy + 7, 20, 1, 3)
  const sx = at(62, pan * 0.5)
  rect(sx, wt + 12, 26, 1, 6)
  for (let i = 0; i < 9; i++) rect(sx + 1 + i * 2 + (i > 5 ? 3 : 0), wt + 7 + (i % 3 === 0 ? 1 : 0), 2, 5 - (i % 3 === 0 ? 1 : 0), 4 + (i % 4))

  // desk, monitor with code, keyboard, mug with steam, plant, lamp
  rect(C - 24, g - 10, 48, 1, 6); rect(C - 24, g - 9, 48, 1, 4)
  col(C - 22, g - 8, g, 6); col(C + 22, g - 8, g, 6)
  rect(C + 4, g - 25, 15, 11, 7); rect(C + 5, g - 24, 13, 9, 1)
  for (let r = 0; r < 4; r++) {
    const line_ = Math.floor(t * 2) + r
    const ind = Math.floor(hash(line_, 3) * 3) * 2, w = 2 + Math.floor(hash(line_, 4) * 7)
    rect(C + 6 + ind, g - 23 + r * 2, Math.min(w, 11 - ind), 1, line_ % 5 === 0 ? 5 : 3)
  }
  col(C + 11, g - 14, g - 11, 6); rect(C + 9, g - 11, 5, 1, 6)
  rect(C + 1, g - 11, 9, 1, 5)
  rect(C - 16, g - 13, 3, 3, 4); px(C - 13, g - 12, 4)
  for (let i = 0; i < 3; i++) { const s = mod(t * 3 + i * 1.3, 4); px(C - 15 + Math.round(Math.sin(t * 2 + i) * 0.8), g - 15 - s * 2, 2) }
  rect(C - 22, g - 13, 4, 3, 5)
  for (let i = 0; i < 4; i++) px(C - 21 + (i % 2) * 2 + Math.round(Math.sin(t * 1.5 + i) * 0.6), g - 15 - i, 4)
  line(C + 22, g - 11, C + 25, g - 19, 6); line(C + 25, g - 19, C + 20, g - 22, 6); rect(C + 18, g - 23, 4, 2, 5)

  // the author, typing
  chair(C - 10, g, 1)
  const k = Math.floor(t * 8)
  person({ x: C - 8, g, d: 1, sit: 6, shirt: 3, hand: [7, 2 + (k % 2)], handFar: [7, 2 + ((k + 1) % 2)] })
}

export const SCENES = { supermarket, office, diamond, street, field, library, author }
