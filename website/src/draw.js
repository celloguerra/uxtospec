// Pixel engine shared by every scene: one low-resolution buffer of palette indices,
// drawing primitives, sky elements, a 3×5 pixel font and a rig for people.
// No DOM access here: the build imports this file in Node to validate the scene list.

/** Grays from white (0) to near black (7). */
export const P = [255, 236, 214, 184, 146, 104, 62, 24]

/**
 * Layout of the frame being drawn, set by the engine before each scene:
 * W×H buffer size, `top` = first row of the scene zone (above it is the sky, where the text lives),
 * `ground` = the row people stand on, `cx` = horizontal center, `k` = horizontal scale (1 at ~300 columns).
 */
export const S = { W: 0, H: 0, top: 0, ground: 0, cx: 0, k: 1, buf: null }

// ---------- math ----------
export function hash(a, b = 0) {
  let x = Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul((b | 0) + 0x9e3779b9, 0x165667b1)
  x ^= x >>> 15; x = Math.imul(x, 0x85ebca6b); x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35); x ^= x >>> 16
  return (x >>> 0) / 4294967296
}
export const mod = (a, m) => ((a % m) + m) % m
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
export const lerp = (a, b, f) => a + (b - a) * f
export const ease = (f) => f * f * (3 - 2 * f)
/** Progress of `t` through the interval [a, b], clamped to 0..1. */
export const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1)
export function vnoise(x, s) {
  const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f)
  const a = hash(i, s), b = hash(i + 1, s)
  return a + (b - a) * u
}
export function fbm(x, s) {
  let v = 0, a = 0.5, f = 1
  for (let k = 0; k < 4; k++) { v += a * vnoise(x * f, s + k * 17); f *= 2; a *= 0.5 }
  return v
}
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]
/** Ordered dither of a fractional palette value. */
export function dith(x, y, v) {
  const i = Math.floor(v), f = v - i
  return clamp(i + (f * 16 > B4[(y & 3) * 4 + (x & 3)] ? 1 : 0), 0, 7)
}

// ---------- primitives ----------
export function px(x, y, c) {
  x = Math.round(x); y = Math.round(y)
  if (x < 0 || y < 0 || x >= S.W || y >= S.H) return
  S.buf[y * S.W + x] = c
}
export function get(x, y) {
  x = Math.round(x); y = Math.round(y)
  if (x < 0 || y < 0 || x >= S.W || y >= S.H) return 0
  return S.buf[y * S.W + x]
}
export function rect(x, y, w, h, c) {
  x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h)
  const x0 = Math.max(0, x), x1 = Math.min(S.W, x + w), y0 = Math.max(0, y), y1 = Math.min(S.H, y + h)
  if (x1 <= x0) return
  for (let j = y0; j < y1; j++) S.buf.fill(c, j * S.W + x0, j * S.W + x1)
}
export function frame(x, y, w, h, c) {
  rect(x, y, w, 1, c); rect(x, y + h - 1, w, 1, c); rect(x, y, 1, h, c); rect(x + w - 1, y, 1, h, c)
}
export function col(x, y0, y1, c) {
  for (let y = Math.round(y0); y < Math.round(y1); y++) px(x, y, c)
}
export function line(x0, y0, x1, y1, c) {
  x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1)
  const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1
  let e = dx + dy
  for (let n = 0; n < 600; n++) {
    px(x0, y0, c)
    if (x0 === x1 && y0 === y1) break
    const e2 = 2 * e
    if (e2 >= dy) { e += dy; x0 += sx }
    if (e2 <= dx) { e += dx; y0 += sy }
  }
}
export function disc(cx, cy, r, c) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) px(cx + x, cy + y, c)
}
/** Fills rows y0..H with a dithered gradient from v0 to v1. */
export function floor(y0, v0, v1) {
  const { W, H } = S
  for (let y = Math.round(y0); y < H; y++) {
    const v = lerp(v0, v1, (y - y0) / Math.max(1, H - y0))
    for (let x = 0; x < W; x++) px(x, y, dith(x, y, v))
  }
}
/** Back wall of an indoor scene: a cutaway room under the open sky. Returns its top row. */
export function room(height = 46) {
  const { W, top, ground: g } = S
  const wt = Math.max(top + 2, g - height)
  rect(0, wt, W, g - wt, 1)
  rect(0, wt, W, 1, 3)
  return wt
}

// ---------- sky (always light: the engine clamps everything above S.top to index 2) ----------
export function clouds(t, n, seed, pan = 0) {
  const { W, top } = S
  for (let k = 0; k < n; k++) {
    const w = 14 + Math.floor(hash(k, seed + 2) * 20)
    const x = mod(hash(k, seed + 3) * (W + w) + t * (1 + hash(k, seed + 1) * 2) - pan * 0.15, W + w * 2) - w
    const y = Math.round(top * (0.55 + hash(k, seed + 4) * 0.35))
    rect(x, y, w, 2, 1); rect(x + 3, y - 1, w - 8, 1, 1); rect(x + 5, y - 2, Math.round(w * 0.35), 1, 1); rect(x + 2, y + 2, w - 5, 1, 1)
  }
}
export function birds(t, n, seed) {
  const { W, top } = S
  for (let k = 0; k < n; k++) {
    const x = mod(hash(k, seed) * W + t * (5 + hash(k, seed + 1) * 6), W + 20) - 10
    const y = top * (0.7 + hash(k, seed + 2) * 0.22) + Math.sin(t * 1.3 + k) * 2
    const up = Math.floor(t * 4 + k * 1.7) % 2
    px(x, y, 2); px(x - 1, y - up, 2); px(x + 1, y - up, 2)
    if (!up) { px(x - 2, y - 1, 2); px(x + 2, y - 1, 2) }
  }
}
export function sun(x, r) {
  disc(Math.round(x), Math.round(S.top * 0.82), r, 1)
}

// ---------- 3×5 pixel font (labels inside scenes) ----------
const FONT = {
  a: ['.#.', '#.#', '###', '#.#', '#.#'], c: ['.##', '#..', '#..', '#..', '.##'],
  d: ['##.', '#.#', '#.#', '#.#', '##.'], e: ['###', '#..', '##.', '#..', '###'],
  f: ['###', '#..', '##.', '#..', '#..'], i: ['###', '.#.', '.#.', '.#.', '###'],
  l: ['#..', '#..', '#..', '#..', '###'], n: ['#.#', '###', '###', '#.#', '#.#'],
  o: ['.#.', '#.#', '#.#', '#.#', '.#.'], p: ['##.', '#.#', '##.', '#..', '#..'],
  r: ['##.', '#.#', '##.', '#.#', '#.#'], s: ['.##', '#..', '.#.', '..#', '##.'],
  t: ['###', '.#.', '.#.', '.#.', '.#.'], v: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
}
/** Draws a lowercase word centered on x, top at y. */
export function label(word, x, y, c) {
  const w = word.length * 4 - 1
  let x0 = Math.round(x - w / 2)
  for (const ch of word) {
    const g = FONT[ch]
    if (g) for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j][i] === '#') px(x0 + i, y + j, c)
    x0 += 4
  }
}

// ---------- people ----------
/**
 * Draws a person in profile, 18 pixels tall standing, feet on row `g`.
 * Options: x (body column), g, d (1 faces right, -1 left), walk (a phase: legs move as it grows),
 * sit (seat height in rows; 0 = standing), reach / reachFar ([x, y] screen points the hands go to),
 * hand / handFar ([dx, dy] from the shoulder, dx toward the facing side), shirt, hair, pants, bob.
 * Returns screen points: hand, handFar, head (top of the head, front).
 */
export function person(o) {
  const { x, d = 1, shirt = 3, hair = 7, pants = 7, skin = 4 } = o
  const g = Math.round(o.g)
  const sit = o.sit || 0
  const X = (lx) => (d > 0 ? x + lx : x + 1 - lx)
  const P_ = (lx, y, c) => px(X(lx), y, c)
  const R = (a, b, y0, y1, c) => { for (let lx = a; lx <= b; lx++) for (let y = y0; y <= y1; y++) P_(lx, y, c) }
  const hip = (sit ? g - sit - 1 : g - 8) + (o.bob || 0)
  const sh = hip - 5 // shoulder row

  // legs
  if (sit) {
    R(0, 4, hip, hip, pants)
    R(4, 4, hip + 1, g - 1, pants)
    P_(5, g - 1, 7)
  } else if (o.walk != null) {
    const a = [0, 2, 0, -2][mod(Math.floor(o.walk), 4)]
    line(X(1), hip + 1, X(1 - a), g - 1, 6) // far leg
    line(X(0), hip + 1, X(0 + a), g - 1, pants)
    P_(1 - a + 1, g - 1, 6)
    P_(0 + a + 1, g - 1, 7)
  } else {
    R(0, 1, hip + 1, g - 1, pants)
    P_(2, g - 1, 7)
  }

  // far arm, behind the body
  const armTo = (lx0, target, rel, deflt, maxLen) => {
    let hx, hy
    if (target) {
      hx = target[0]; hy = target[1]
      const sx = X(lx0), vx = hx - sx, vy = hy - sh, len = Math.hypot(vx, vy)
      if (len > maxLen) { hx = sx + (vx / len) * maxLen; hy = sh + (vy / len) * maxLen }
    } else {
      const [dx, dy] = rel || deflt
      hx = X(lx0 + dx); hy = sh + dy
    }
    return [Math.round(hx), Math.round(hy)]
  }
  const walkSwing = o.walk != null ? [0, 1, 0, -1][mod(Math.floor(o.walk), 4)] : 0
  const handFar = armTo(0, o.reachFar, o.handFar, [-walkSwing, 5], 8)
  line(X(0), sh, handFar[0], handFar[1], 5)
  px(handFar[0], handFar[1], skin)

  // torso and belt
  R(-1, 2, sh - 1, hip - 1, shirt)
  R(-1, 2, hip, hip, pants)

  // head: hair at the back and top, face in front, one eye
  const h0 = sh - 5
  R(0, 1, h0, h0, hair)
  R(-1, 0, h0 + 1, h0 + 1, hair); R(1, 2, h0 + 1, h0 + 1, skin)
  R(-1, -1, h0 + 2, h0 + 2, hair); R(0, 2, h0 + 2, h0 + 2, skin)
  R(0, 1, h0 + 3, h0 + 3, skin)
  P_(2, h0 + 1, 6)

  // near arm, over the body
  const hand = armTo(1, o.reach, o.hand, [walkSwing, 5], 8)
  line(X(1), sh, hand[0], hand[1], 6)
  px(hand[0], hand[1], skin)

  return { hand, handFar, head: [X(2), h0] }
}
