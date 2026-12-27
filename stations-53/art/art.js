// Drawing code for every picture of "53 Stations". The art comes from the approved canvas mock.
// ART[name] = { w, h, draw(g), tile? }. render.py draws each one at 4x and scales it down.
const TAU = Math.PI * 2
const INK = '#1c1b26'
const PAPER = '#f4e6c6'
const RED = '#cf3f27'
const CREAM = '#fbeecb'
const SKIN = '#f3cfa3'
const BLUE = '#2f5f97'
const PHASES = ['morning', 'day', 'sunset', 'night']

const mix = (a, b, t) => a + (b - a) * t
const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v))
const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x) }
const out3 = (t) => 1 - Math.pow(1 - cl(t), 3)
const rng = (s) => () => {
  s |= 0; s = (s + 0x6D2B79F5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const P = (g, d, fill, stroke, lw) => {
  const p = new Path2D(d)
  if (fill) { g.fillStyle = fill; g.fill(p) }
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw || 1.5; g.stroke(p) }
}
const paint = (g, f, s, lw) => {
  if (f) { g.fillStyle = f; g.fill() }
  if (s) { g.strokeStyle = s; g.lineWidth = lw || 1.5; g.stroke() }
}
const disc = (g, x, y, r, f, s, lw) => { g.beginPath(); g.arc(x, y, r, 0, TAU); paint(g, f, s, lw) }
const oval = (g, x, y, a, b, r, f, s, lw) => { g.beginPath(); g.ellipse(x, y, a, b, r, 0, TAU); paint(g, f, s, lw) }
const rr = (g, x, y, w, h, r, f, s, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); paint(g, f, s, lw) }
const line = (g, pts, color, lw) => {
  g.strokeStyle = color; g.lineWidth = lw; g.beginPath()
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.stroke()
}
const vgrad = (g, y0, y1, stops) => {
  const q = g.createLinearGradient(0, y0, 0, y1)
  stops.forEach(([p, k]) => q.addColorStop(p, k))
  return q
}

// ---------- text: always fitted inside its cell, with at least 1 px free on every side ----------
const KAISEI = (size) => `800 ${size}px Kaisei`
const YUJI = (size) => `${size}px Yuji`
function glyphs(g, s, o) {
  // o: {font, fill, stroke, lw, w, h, base, align, sx, thin}
  g.save()
  g.font = o.font; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.lineJoin = 'round'
  const m = g.measureText(s)
  const half = o.stroke ? o.lw / 2 : 0
  const left = -m.actualBoundingBoxLeft, right = m.actualBoundingBoxRight
  const room = o.w - 2.4 - half * 2
  const sx = Math.min(o.sx || 1, room / (right - left)) // o.sx above 1 widens
  let x
  if (o.align === 'left') x = 1.2 + half - left * sx
  else if (o.align === 'right') x = o.w - 1.2 - half - right * sx
  else x = o.w / 2 - (m.width / 2) * sx
  x = cl(x, 1.2 + half - left * sx, o.w - 1.2 - half - right * sx)
  let base = o.base
  base = Math.min(base, o.h - 1.2 - half - m.actualBoundingBoxDescent)
  base = Math.max(base, 1.2 + half + m.actualBoundingBoxAscent)
  g.translate(x, base); g.scale(sx, 1)
  if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = o.lw; g.strokeText(s, 0, 0) }
  if (o.fill) { g.fillStyle = o.fill; g.fillText(s, 0, 0) }
  g.restore()
}

// ---------- backgrounds ----------
const SKY = {
  morning: [[0, '#5f97a6'], [0.22, '#a9c9bf'], [0.5, '#f6dcae'], [0.78, '#f0a077'], [1, '#e2704f']],
  day: [[0, '#1d4a7c'], [0.1, '#2f6f9f'], [0.3, '#9cc4c4'], [0.52, '#f1e5c4'], [1, '#f4e3b8']],
  sunset: [[0, '#2b2350'], [0.2, '#6a3a66'], [0.45, '#d8573c'], [0.75, '#f39a45'], [1, '#f7cf74']],
  night: [[0, '#0b1230'], [0.3, '#142352'], [0.7, '#2c4d86'], [1, '#5a83a8']]
}

function sky(g, ph) {
  const night = ph === 'night'
  g.fillStyle = vgrad(g, 20, 330, SKY[ph]); g.fillRect(0, 0, 468, 466)
  const r = rng(4)
  g.globalAlpha = night ? 0.1 : 0.09
  for (let y = 0; y < 376; y += 2.6) {
    g.strokeStyle = r() > 0.5 ? '#fff' : '#0b1230'; g.lineWidth = 0.5 + r(); g.beginPath()
    for (let x = 0; x <= 480; x += 12) g.lineTo(x, y + 2.2 * Math.sin(x / 70 + y / 23) + 1.4 * Math.sin(x / 31 + y / 9))
    g.stroke()
  }
  g.globalAlpha = 1
  if (night) for (let i = 0; i < 46; i++) { const x = r() * 466, y = 25 + r() * 205; disc(g, x, y, 0.7 + r() * 1.1, '#fdf1cd') }
  g.save(); g.translate(0, 374); sea(g, ph); g.restore()
}

// seigaiha waves under the numbers
function sea(g, ph) {
  const b = ph === 'night' ? ['#0c1633', '#1d3563'] : ph === 'sunset' ? ['#2a2148', '#553057'] : ['#15305a', '#2d5b8b']
  g.save(); g.beginPath(); g.rect(0, 0, 468, 92); g.clip()
  g.fillStyle = b[0]; g.fillRect(0, 0, 468, 92)
  for (let j = 0; j < 9; j++) {
    for (let i = -1; i < 14; i++) {
      const x = i * 36 + (j % 2) * 18, y = 18 + j * 10
      g.beginPath(); g.arc(x, y, 18, Math.PI, TAU); g.fillStyle = b[0]; g.fill()
      g.strokeStyle = b[1]; g.lineWidth = 1.5
      ;[17, 12, 7].forEach((q) => { g.beginPath(); g.arc(x, y, q, Math.PI, TAU); g.stroke() })
    }
  }
  g.fillStyle = vgrad(g, 0, 92, [[0, b[0] + 'aa'], [0.35, b[0] + 'f0'], [1, b[0] + 'f0']]); g.fillRect(0, 0, 468, 92)
  g.strokeStyle = PAPER; g.lineWidth = 2.5; g.beginPath()
  for (let x = 0; x <= 472; x += 4) g.lineTo(x, 5 + 1.6 * Math.sin(x / 9))
  g.stroke(); g.restore()
}

function sun(g) {
  disc(g, 48, 48, 41, '#dd4429')
  g.save(); g.clip()
  g.fillStyle = vgrad(g, 10, 90, [[0, 'rgba(120,10,20,.4)'], [0.6, 'rgba(255,120,60,0)']]); g.fillRect(0, 0, 96, 96)
  g.restore()
}

function moon(g) {
  const q = g.createRadialGradient(60, 60, 26, 60, 60, 58)
  q.addColorStop(0, 'rgba(253,238,190,.5)'); q.addColorStop(1, 'rgba(253,238,190,0)')
  g.fillStyle = q; g.fillRect(0, 0, 120, 120)
  disc(g, 60, 60, 30, '#fbeabb')
  g.globalAlpha = 0.18
  disc(g, 52, 54, 8, '#a98f55'); disc(g, 68, 66, 5, '#a98f55'); disc(g, 66, 48, 3.5, '#a98f55')
}

const FUJI = 'M20 180C110 158 190 100 238 30C246 18 252 22 260 17C268 22 276 15 284 24C290 32 294 40 300 48C340 112 400 156 468 176L474 178V186H20Z'
const SNOW = 'M238 28C246 14 276 10 288 26L306 58L297 52L294 74L284 56L278 88L268 60L260 80L252 58L244 70L240 52L226 62L215 60Z'
function fuji(g, ph) {
  const night = ph === 'night'
  const col = { morning: ['#8e2f22', '#c4573a', '#d98a5a'], day: ['#22476f', '#3f7391', '#86aa9c'], sunset: ['#3a2347', '#6c3450', '#a8493f'], night: ['#0f1c40', '#1b3260', '#2b4e7c'] }[ph]
  const path = new Path2D(FUJI)
  g.save(); g.clip(path)
  g.fillStyle = vgrad(g, 20, 170, [[0, col[0]], [0.5, col[1]], [1, col[2]]]); g.fillRect(0, 0, 468, 180)
  P(g, SNOW, night ? '#c9d6e6' : '#fdf3dc')
  g.strokeStyle = INK; g.globalAlpha = 0.28; g.lineWidth = 1.2
  for (let i = 0; i < 13; i++) {
    const x = 130 + i * 22
    g.beginPath(); g.moveTo(262 + (i - 6) * 5, 92 + Math.abs(i - 6) * 3); g.quadraticCurveTo(mix(262, x, 0.6), 130, x, 172); g.stroke()
  }
  g.restore()
  g.strokeStyle = night ? '#0a1330' : INK; g.lineWidth = 2; g.stroke(path)
}

function mist(g, ph) {
  const c = ph === 'night' ? '#7f9dbb' : ph === 'sunset' ? '#fbd9a0' : PAPER
  ;[[-40, 10, 210, 13], [-40, 21, 268, 15], [-40, 34, 190, 13], [330, 0, 260, 12], [286, 10, 300, 15], [372, 23, 220, 13]]
    .forEach(([x, y, w, h]) => rr(g, x, y, w, h, h / 2, c))
}

// the four places along the road; ph: 'day' (also morning), 'sunset', 'night'
function scene(g, st, ph) {
  const n = ph === 'night', d = ph === 'sunset', k = (a, b, e) => (n ? b : d ? e : a)
  g.lineJoin = g.lineCap = 'round'
  const pine = (x, y, s) => {
    g.save(); g.translate(x, y); g.scale(s, s)
    P(g, 'M-3 0C-2-20-8-34 2-58L7-57C0-34 6-18 5 0Z', k('#6d4a35', '#1b2440', '#4a2a35'), INK, 1.6)
    ;[[-14, -34, 21], [16, -44, 20], [2, -62, 23], [20, -26, 14]].forEach(([a, b, w]) => oval(g, a, b, w, 8, 0, k('#2f5a44', '#12304a', '#3a3346'), INK, 1.6))
    g.restore()
  }
  if (st === 0) { // Nihonbashi: town and bridge
    for (let i = 0; i < 6; i++) {
      const x = i < 3 ? 14 + i * 52 : 296 + (i - 3) * 56, y = 66 + (i % 2) * 8
      g.fillStyle = k('#f1e3c2', '#e8c37a', '#e7a660'); g.fillRect(x + 6, y, 40, 40)
      g.strokeStyle = INK; g.lineWidth = 1.6; g.strokeRect(x + 6, y, 40, 40)
      P(g, `M${x - 2} ${y}L${x + 10} ${y - 18}H${x + 42}L${x + 54} ${y}Z`, k('#3a4c63', '#131c3a', '#3b2947'), INK, 1.8)
      g.fillStyle = k('#2f6f9f', '#cf3f27', '#cf3f27'); g.fillRect(x + 20, y + 10, 12, 16)
    }
    P(g, 'M96 108C150 72 316 72 370 108V124H96Z', k('#b5733d', '#2c2f52', '#7c3b38'), INK, 2)
    for (let i = 0; i < 9; i++) { const x = 116 + i * 29; line(g, [[x, 112], [x, 84 + Math.abs(i - 4) * 4]], INK, 1.5) }
  } else if (st === 1) { // Hakone: mountains
    const m = (p, c) => P(g, p, c, INK, 2)
    m('M-10 124C20 60 40 52 62 20C74 34 92 40 100 66C116 78 130 100 150 124Z', k('#5d8a5a', '#1a3d5a', '#5a3350'))
    m('M320 124C344 84 352 50 384 26C400 44 420 40 432 64C450 76 470 96 480 124Z', k('#c9793f', '#2a3a63', '#8a3b45'))
    m('M96 124C120 98 134 92 150 74C170 92 190 100 214 124Z', k('#7ea98a', '#24507a', '#7c4058'))
    pine(60, 116, 0.8); pine(398, 116, 0.95); pine(134, 116, 0.5); pine(352, 116, 0.55)
  } else if (st === 2) { // Yui: the sea with sails
    g.fillStyle = k('#3f7fa6', '#17325f', '#6b3a5e'); g.fillRect(0, 74, 468, 46)
    const wave = k('#f4e6c6', '#6f97c0', '#f0a45c')
    for (let i = 0; i < 24; i++) { const x = (i * 71) % 460, y = 80 + ((i * 13) % 26); line(g, [[x, y], [x + 26, y]], wave, 1.6) }
    ;[[116, 86, 1], [338, 80, 0.8], [396, 92, 1.1]].forEach(([x, y, s]) => {
      g.save(); g.translate(x, y); g.scale(s, s)
      P(g, 'M-13-36H12C16-24 15-12 12-3H-13C-10-14-10-24-13-36Z', '#fdf3dc', INK, 1.8)
      ;[-6, 0, 6].forEach((q) => line(g, [[q, -36], [q, -3]], INK, 0.8))
      P(g, 'M-20 0H22L15 9H-13Z', '#8a5636', INK, 1.8)
      g.restore()
    })
    pine(48, 118, 1.05); pine(436, 118, 0.8)
  } else { // Kyoto: pagoda, roofs and autumn maples
    pine(420, 116, 0.85); pine(40, 116, 0.6)
    g.save(); g.translate(352, 116)
    for (let i = 0; i < 4; i++) {
      const w = 44 - i * 7, y = -14 - i * 22
      g.fillStyle = k('#c84a2e', '#7a2b33', '#a3352c'); g.fillRect(-w * 0.55, y - 6, w * 1.1, 20)
      g.strokeStyle = INK; g.lineWidth = 1.5; g.strokeRect(-w * 0.55, y - 6, w * 1.1, 20)
      g.fillStyle = n ? '#ffd27a' : '#fdf3dc'; g.fillRect(-6, y - 3, 12, 12)
      P(g, `M${-w - 6} ${y - 2}C${-w * 0.7} ${y - 8} ${-w * 0.5} ${y - 12} ${-w * 0.4} ${y - 17}H${w * 0.4}C${w * 0.5} ${y - 12} ${w * 0.7} ${y - 8} ${w + 6} ${y - 2}Z`, k('#35506a', '#121c3e', '#33264a'), INK, 1.8)
    }
    // finial, kept inside the picture
    g.fillStyle = '#d9a441'; g.fillRect(-1.6, -112, 3.2, 17)
    ;[-108, -103].forEach((y) => g.fillRect(-4, y, 8, 2))
    disc(g, 0, -112, 2.4, '#d9a441')
    g.restore()
    ;[[108, 90, 1], [160, 98, 0.8]].forEach(([x, y, s]) => {
      g.save(); g.translate(x, y); g.scale(s, s)
      g.fillStyle = k('#f1e3c2', '#e8c37a', '#e7a660'); g.fillRect(-30, 0, 60, 30)
      g.strokeStyle = INK; g.lineWidth = 1.6; g.strokeRect(-30, 0, 60, 30)
      P(g, 'M-46 2C-30-4-22-14-18-24H18C22-14 30-4 46 2Z', k('#35506a', '#121c3e', '#33264a'), INK, 1.8)
      g.restore()
    })
    ;[[76, 100, 15], [206, 106, 11], [284, 104, 13]].forEach(([x, y, r]) => {
      disc(g, x, y, r, '#cf3f27', INK, 1.6); disc(g, x + r * 0.8, y + 4, r * 0.7, '#e2704f', INK, 1.6)
    })
  }
}

// road tile, one period of 120; render.py repeats it across 600. Road line at y 16.
function road(g, ph) {
  const night = ph === 'night'
  const col = { morning: '#d9a866', day: '#dcb673', sunset: '#b9683f', night: '#2a3b63' }[ph]
  g.lineJoin = g.lineCap = 'round'
  g.fillStyle = col; g.fillRect(-10, 16, 140, 20)
  g.strokeStyle = INK; g.lineCap = 'butt'; g.lineWidth = 2; g.beginPath(); g.moveTo(-10, 16); g.lineTo(130, 16); g.stroke()
  g.lineCap = 'round'
  line(g, [[10, 25], [38, 25]], INK, 1.6); line(g, [[70, 31], [92, 31]], INK, 1.6)
  P(g, 'M50 16l4-9 3 7 5-11 2 13z', night ? '#17304a' : '#46663f', INK, 1.3)
}

// ---------- the traveller ----------
// Drawn around his feet at (0,0). mode: walk | lamp | wet | cheer | cheerLamp
function hatShape(g) {
  P(g, 'M-20-57C-12-68-2-74 5-76C12-73 22-66 29-56C14-60-6-61-20-57Z', '#e4b357', INK, 2)
  ;[[-9, -60], [1, -61], [11, -60], [20, -58]].forEach(([a, b]) => line(g, [[5, -74], [a, b]], '#a8762e', 1))
}

function pole(g, tilt) {
  g.save(); g.translate(0, -48); g.rotate(tilt || 0); g.translate(0, 48)
  line(g, [[12, -46], [-30, -57]], INK, 3.4)
  P(g, 'M-40-52C-42-38-22-36-22-50C-24-57-37-58-40-52Z', '#2f8f7a', INK, 1.8)
  P(g, 'M-34-56l3-7 4 7z', '#2f8f7a', INK, 1.5)
  g.restore()
}

const KIMONO = 'M-11-18C-14-32-12-44-7-53H8C13-44 15-32 13-18C6-14-4-14-11-18Z'
function kimono(g) {
  P(g, KIMONO, BLUE, INK, 2)
  g.save(); g.clip(new Path2D(KIMONO))
  ;[-8, -3, 2, 7, 12].forEach((q) => line(g, [[q, -54], [q + 1, -12]], PAPER, 1.5))
  g.restore()
  g.fillStyle = '#cf3f27'; g.fillRect(-12, -34, 25.5, 5)
}

function sock(g, pts, color) {
  line(g, pts, INK, 10)
  line(g, pts, color, 6.4)
}

function lantern(g, x, y) {
  line(g, [[x, y - 23], [x, y - 3]], INK, 1.2)
  rr(g, x - 7, y - 4, 14, 18, 6, '#ffb84d', INK, 1.8)
  ;[1, 5, 9].forEach((q) => line(g, [[x - 6, y + q], [x + 6, y + q]], '#cf5a27', 1))
  line(g, [[x - 3.5, y - 4], [x + 3.5, y - 4]], INK, 2.6)
  line(g, [[x - 3.5, y + 14], [x + 3.5, y + 14]], INK, 2.6)
}

function walker(g, mode, frame) {
  const cheer = mode.startsWith('cheer')
  const light = mode === 'lamp' || mode === 'wet' || mode === 'cheerLamp'
  const w = (frame / 8) * TAU
  const sw = cheer ? 0 : Math.sin(w), cw = cheer ? 0 : Math.cos(w)
  const hop = cheer ? 0 : -Math.abs(cw) * 2.6
  g.save(); g.translate(0, hop); g.lineCap = g.lineJoin = 'round'
  // the foot that swings forward is lifted, the other stays on the road
  const leg = (a, lift, color) => {
    const kx = 9 * a, fx = 15 * a
    sock(g, [[0, -22], [kx, -11 - lift * 0.6], [fx, -2 - lift - hop * (lift ? 0 : 1)]], color)
    const fy = -1.5 - lift - hop * (lift ? 0 : 1)
    line(g, [[fx - 1, fy], [fx + 6, fy]], INK, 5)
  }
  if (cheer) { leg(0.45, 0, '#fdf3dc'); leg(-0.45, 0, '#fdf3dc') } else {
    leg(-sw, Math.max(0, -cw) * 4.5, '#e3d3b0')
    leg(sw, Math.max(0, cw) * 4.5, '#fdf3dc')
  }
  if (mode === 'wet') g.transform(1, 0, -0.12, 1, 0, 0)
  pole(g, cheer ? 0 : sw * 0.025)
  kimono(g)
  if (cheer) {
    ;[[-1, -20], [1, 20]].forEach(([d, q]) => {
      line(g, [[d * 8, -48], [q, -72]], INK, 9); line(g, [[d * 8, -48], [q, -72]], BLUE, 5.6)
      disc(g, q + d, -75, 3.8, SKIN, INK, 1.5)
    })
  } else {
    const hx = 17 + sw * 2
    line(g, [[hx + 4, -48], [hx + 7 + sw * 4, -1 - hop]], INK, 3)
    line(g, [[5, -46], [hx + 3, -36]], INK, 8.6); line(g, [[5, -46], [hx + 3, -36]], BLUE, 5.2)
    disc(g, hx + 5, -36, 3.6, SKIN, INK, 1.5)
  }
  disc(g, 3, -58, 7.6, SKIN, INK, 1.8)
  hatShape(g)
  if (light) lantern(g, -24 + sw * 1.2, -31 + sw)
  g.restore()
}

// poked: hat gone, little topknot, round eyes, open mouth, everything flung out
function ouch(g, f) {
  g.lineCap = g.lineJoin = 'round'
  const pose = [
    { legs: [[[-3, -22], [-16, -17], [-27, -23]], [[3, -22], [13, -11], [22, -2]]], arms: [[-30, -68], [31, -50]], tilt: 0.5, stick: -0.55 },
    { legs: [[[-3, -22], [-13, -11], [-22, -2]], [[3, -22], [16, -17], [27, -23]]], arms: [[-31, -48], [30, -69]], tilt: -0.2, stick: 0.55 }
  ][f]
  pose.legs.forEach((pts) => {
    sock(g, pts, '#fdf3dc')
    const [kx, ky] = pts[1], [fx, fy] = pts[2]
    const a = Math.atan2(fy - ky, fx - kx) + (fx > 0 ? -Math.PI / 2 : Math.PI / 2)
    line(g, [[fx - 5 * Math.cos(a), fy - 5 * Math.sin(a)], [fx + 5 * Math.cos(a), fy + 5 * Math.sin(a)]], INK, 5)
  })
  pole(g, pose.tilt)
  // the walking stick slips out of his hand
  const [rx, ry] = pose.arms[1]
  g.save(); g.translate(rx + 1, ry + (f ? 14 : -4)); g.rotate(pose.stick); line(g, [[0, -13], [0, 15]], INK, 3.2); g.restore()
  kimono(g)
  pose.arms.forEach(([x, y], i) => {
    const sh = [i ? 7 : -7, -46]
    line(g, [sh, [x, y]], INK, 9); line(g, [sh, [x, y]], BLUE, 5.6)
    const a = Math.atan2(y - sh[1], x - sh[0])
    ;[-0.75, 0, 0.75].forEach((q) => line(g, [[x, y], [x + 7 * Math.cos(a + q), y + 7 * Math.sin(a + q)]], INK, 3.6))
    disc(g, x, y, 3.8, SKIN, INK, 1.5)
    ;[-0.75, 0, 0.75].forEach((q) => line(g, [[x + 2 * Math.cos(a + q), y + 2 * Math.sin(a + q)], [x + 6 * Math.cos(a + q), y + 6 * Math.sin(a + q)]], SKIN, 1.6))
  })
  // head
  const tx = f ? 1 : 5
  oval(g, tx, -68, 3.6, 4.6, f ? -0.4 : 0.4, INK)
  line(g, [[tx, -66], [tx + (f ? -6 : 6), -71]], INK, 3.4)
  disc(g, 3, -54, 12, SKIN, INK, 2)
  P(g, 'M-8-58C-7-69 13-69 14-58C9-62-3-62-8-58Z', '#3a3340', INK, 1.4)
  line(g, [[tx - 2.5, -65], [tx + 2.5, -65]], RED, 2)
  ;[[-1.7, -56], [8.7, -56]].forEach(([x, y]) => { disc(g, x, y, 4.5, '#fffdf4', INK, 1.5); disc(g, x + (f ? -0.6 : 0.6), y + 0.2, 1.5, INK) })
  oval(g, 3.5, -47.2, 4, f ? 4.2 : 5, 0, '#5a1620', INK, 1.5)
  oval(g, 3.5, f ? -45.4 : -44.8, 2.4, 1.6, 0, '#e2704f')
  ;[[-7, -50], [13.5, -50]].forEach(([x, y]) => oval(g, x, y, 2.2, 1.3, 0, 'rgba(226,90,80,.75)'))
  // sweat drops fly off
  const drop = (x, y, a) => {
    g.save(); g.translate(x, y); g.rotate(a)
    P(g, 'M0-6C2-2 4 0 4 2.5A4 4 0 0 1-4 2.5C-4 0-2-2 0-6Z', '#bfe6f2', INK, 1.4)
    g.restore()
  }
  drop(-19, f ? -62 : -56, -0.9); drop(25, f ? -40 : -68, 0.9)
  // shock ticks
  ;(f ? [[-16, -73, -23, -78], [16, -40, 24, -37]] : [[20, -76, 26, -81], [-20, -38, -28, -35]])
    .forEach(([a, b, c, d]) => line(g, [[a, b], [c, d]], INK, 2.4))
}

// where the hat picture sits inside the 96x104 walker box (so that it lands on the walking head)
const HAT_AT = [26, 17]
const FOOT = [52, 98]
function hat(g) {
  g.lineCap = g.lineJoin = 'round'
  g.translate(FOOT[0] - HAT_AT[0], FOOT[1] - 1 - HAT_AT[1])
  hatShape(g)
}

function bang(g) {
  g.translate(36, 22); g.rotate(-0.08); g.translate(-36, -22)
  // two words' worth of room is tight, so the letters are placed one by one, brush strokes thickened
  const word = [['わ', 5, 32, 28], ['っ', 33, 32, 25], ['!', 53, 31, 27]]
  ;[[INK, 6.6], [RED, 4.8], ['#fff3d6', 1]].forEach(([color, lw]) => word.forEach(([c, x, base, size]) => {
    g.font = YUJI(size); g.textAlign = 'left'; g.lineJoin = 'round'; g.strokeStyle = color; g.lineWidth = lw
    g.strokeText(c, x, base)
  }))
  g.fillStyle = '#fff3d6'
  word.forEach(([c, x, base, size]) => { g.font = YUJI(size); g.fillText(c, x, base) })
}

function glow(g) {
  g.translate(63, 57); g.scale(1, 41 / 61)
  const q = g.createRadialGradient(0, 0, 4, 0, 0, 61)
  q.addColorStop(0, 'rgba(255,190,90,.6)'); q.addColorStop(1, 'rgba(255,170,60,0)')
  g.fillStyle = q; g.beginPath(); g.arc(0, 0, 61, 0, TAU); g.fill()
}

const SLIPS = ['日本橋', '箱根', '由比', '京都']
function slip(g, i) {
  const chars = [...SLIPS[i]]
  rr(g, 2, 2, 31, chars.length * 23 + 12, 2, RED, '#fff3d6', 2)
  g.font = YUJI(21); g.textAlign = 'center'; g.fillStyle = '#fff3d6'
  chars.forEach((c, j) => g.fillText(c, 17.5, 26 + j * 23))
}

function tag(g) {
  rr(g, 2, 2, 60, 28, 4, RED, '#fff3d6', 2)
  rr(g, 4.6, 4.6, 54.8, 22.8, 2, null, 'rgba(28,27,38,.35)', 0.8)
}

function rim(g, set, on, i) {
  const d = -142 + (i * 284) / 54
  const big = i === 0 || i === 54, w = big ? 9 : 5.5
  g.translate(10, 10); g.rotate((d * Math.PI) / 180)
  g.fillStyle = set === 'd' ? '#0d1531' : '#f8ebce'; g.fillRect(-w / 2 - 1.5, -6.5, w + 3, 13)
  g.fillStyle = on ? RED : set === 'd' ? '#5a78a8' : '#a9b7a6'; g.fillRect(-w / 2, -5, w, 10)
}

// rain streak, falling down and to the left; its lower end is at the bottom of the picture
function rain(g, i) {
  const L = [68, 54, 40][i], dx = 0.22 * L
  g.lineCap = 'round'
  line(g, [[10 + dx / 2, 70 - L], [10 - dx / 2, 70]], 'rgba(235,240,250,.6)', 1.5)
}

function petal(g, i) {
  g.translate(8, 8); g.rotate((i * Math.PI) / 4 + 0.35); g.scale(0.94, 0.94)
  g.lineJoin = 'round'
  P(g, 'M0 6C-5 3-6-3-2.5-6L0-3.6L2.5-6C6-3 5 3 0 6Z', '#f7b6bd', '#7c2740', 0.9)
  line(g, [[0, 4.5], [0, 0]], '#ea6f83', 1.4)
}

// firework: three colour ways, eight frames
function firework(g, k, f) {
  const COL = ['#ff8a5c', '#ffd873', '#9fd6e8']
  const q = [0.04, 0.1, 0.18, 0.28, 0.4, 0.52, 0.66, 0.8][f]
  const R = 52 * out3(q * 1.5), al = f === 7 ? 0.22 : 1 - ss(0.45, 0.86, q)
  const start = f < 5 ? 0.6 : [0.7, 0.78, 0.86][f - 5]
  g.translate(60, 60); g.globalAlpha = al; g.lineCap = 'round'
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + k * 0.13
    ;[1, 0.62].forEach((m, j) => {
      const c = COL[(k + j) % 3], drop = q * 6
      const x0 = Math.cos(a) * R * m * start, y0 = Math.sin(a) * R * m * start + drop * start
      const x1 = Math.cos(a) * R * m, y1 = Math.sin(a) * R * m + drop
      line(g, [[x0, y0], [x1, y1]], c, 2.6 - j * 0.6)
      if (j === 0) disc(g, x1, y1, f === 7 ? 1.3 : 2.1, c)
    })
  }
  if (f < 3) disc(g, 0, 0, 7 - f * 2, '#fff3d6')
}

// ---------- letters and numbers ----------
const SET = { l: [INK, '#f8ebce'], d: ['#fff3d6', '#1d1a3c'] }
const timeDigit = (g, set, c) => glyphs(g, c, { font: KAISEI(104), w: 64, h: 100, base: 90, sx: 0.94, fill: SET[set][0], stroke: SET[set][1], lw: 7 })
// the outline is drawn under the fill, so half of it shows
const lineDigit = (g, c) => {
  glyphs(g, c, { font: KAISEI(104), w: 64, h: 100, base: 90, sx: 0.94, stroke: '#fff3d6', lw: 2 })
}
function diamond(g, y, outer, inner) {
  g.save(); g.translate(10, y); g.rotate(Math.PI / 4)
  g.fillStyle = outer; g.fillRect(-6.25, -6.25, 12.5, 12.5)
  g.fillStyle = inner; g.fillRect(-4.25, -4.25, 8.5, 8.5)
  g.restore()
}
// Ink by day: a red colon would vanish when the red sun passes behind it around noon.
function colon(g, set) { [32, 68].forEach((y) => diamond(g, y, SET[set][1], set === 'l' ? SET.l[0] : RED)) }
function lineColon(g) {
  ;[32, 68].forEach((y) => {
    g.save(); g.translate(10, y); g.rotate(Math.PI / 4); g.strokeStyle = '#fff3d6'; g.lineWidth = 1.4
    g.strokeRect(-5, -5, 10, 10); g.restore()
  })
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const KANJI = '月火水木金土日'
// day, date and month share size and baseline, so they line up
const dateText = (g, set, s, w, align) => glyphs(g, s, { font: KAISEI(21.4), w, h: 28, base: 20, align, fill: SET[set][0], stroke: SET[set][1], lw: 4.6 })
const plain = (g, s, size, w, h, base, fill, align) => glyphs(g, s, { font: KAISEI(size), w, h, base, align, fill: fill || CREAM })

function seal(g, i) {
  rr(g, 1.2, 1.2, 25.6, 25.6, 4, RED)
  g.font = YUJI(20); g.textAlign = 'center'; g.fillStyle = '#fff3d6'; g.fillText(KANJI[i], 14, 21.3)
}

function icHeart(g) {
  g.translate(10, 9.6); g.scale(0.85, 0.85)
  P(g, 'M0 8C-10 1-9-7-4.5-7-2-7-.5-5.5 0-4 .5-5.5 2-7 4.5-7 9-7 10 1 0 8Z', '#f0674a')
}
function icBatt(g) {
  g.translate(11, 8)
  rr(g, -9, -5.4, 16.4, 10.8, 2.5, null, '#f2c766', 1.6)
  g.fillStyle = '#f2c766'; g.fillRect(8.4, -2.2, 2.2, 4.4); g.fillRect(-7, -3.2, 9.6, 6.4)
}

function stationText(g, s) {
  glyphs(g, s, { font: KAISEI(15), w: 160, h: 20, base: 15, fill: '#f2c766' })
}

// ---------- always-on: thin outlines only ----------
function aod(g) {
  g.lineCap = g.lineJoin = 'round'
  const c = 'rgba(244,230,198,.42)'
  g.save(); g.translate(0, 190)
  g.beginPath(); g.rect(46, 0, 374, 178); g.clip()
  g.strokeStyle = c; g.lineWidth = 1.4
  g.stroke(new Path2D('M20 180C110 158 190 100 238 30C246 18 252 22 260 17C268 22 276 15 284 24C290 32 294 40 300 48C340 112 400 156 466 176'))
  g.stroke(new Path2D('M226 47L240 52L244 70L252 58L260 80L268 60L278 88L284 56L294 74L297 52L306 58'))
  g.restore()
  g.strokeStyle = c; g.lineWidth = 1.4
  g.beginPath(); g.arc(366, 236, 13, -0.9, 2.3); g.quadraticCurveTo(368, 236, 374.1, 225.8); g.stroke()
  g.beginPath()
  for (let x = 50; x <= 416; x += 4) g.lineTo(x, 392 + 2 * Math.sin(x / 9))
  g.stroke()
}

// ---------- the list of all pictures ----------
const ART = {}
const add = (name, w, h, draw, extra) => { ART[name] = Object.assign({ w, h, draw }, extra) }

PHASES.forEach((ph) => {
  add(`sky_${ph}`, 468, 466, (g) => sky(g, ph), { opaque: true })
  add(`fuji_${ph}`, 468, 180, (g) => fuji(g, ph))
  add(`mist_${ph}`, 528, 80, (g) => mist(g, ph))
  add(`road_${ph}`, 120, 36, (g) => road(g, ph), { tile: 5 })
})
add('sun', 96, 96, sun)
add('moon', 120, 120, moon)
for (let st = 0; st < 4; st++) {
  ;[['m', 'day'], ['s', 'sunset'], ['n', 'night']].forEach(([s, ph]) => add(`scene_${st}_${s}`, 468, 120, (g) => scene(g, st, ph)))
}
const box = (fn) => (g) => { g.translate(FOOT[0], FOOT[1]); fn(g) }
for (let f = 0; f < 8; f++) {
  ;['walk', 'lamp', 'wet'].forEach((m) => add(`${m}_${f}`, 96, 104, box((g) => walker(g, m, f))))
}
add('cheer', 96, 104, box((g) => walker(g, 'cheer', 0)))
add('cheer_lamp', 96, 104, box((g) => walker(g, 'cheerLamp', 0)))
add('ouch_0', 96, 104, box((g) => ouch(g, 0)))
add('ouch_1', 96, 104, box((g) => ouch(g, 1)))
add('hat', 60, 28, hat)
add('bang', 72, 44, bang)
add('glow', 128, 100, glow)
for (let i = 0; i < 4; i++) add(`slip_${i}`, 36, 86, (g) => slip(g, i))
add('tag', 64, 32, tag)
;['l', 'd'].forEach((set) => {
  ;['off', 'on'].forEach((state) => {
    for (let i = 0; i < 55; i++) add(`rim_${set}_${state}_${i}`, 20, 20, (g) => rim(g, set, state === 'on', i))
  })
  for (let i = 0; i < 10; i++) add(`time_${set}_${i}`, 64, 100, (g) => timeDigit(g, set, String(i)))
  add(`colon_${set}`, 20, 100, (g) => colon(g, set))
  ;['am', 'pm'].forEach((h) => add(`${h}_${set}`, 32, 24, (g) => glyphs(g, h.toUpperCase(), { font: KAISEI(16), w: 32, h: 24, base: 18, fill: SET[set][0], stroke: SET[set][1], lw: 4 })))
  DAYS.forEach((d, i) => add(`day_${set}_${i + 1}`, 52, 28, (g) => dateText(g, set, d, 52, 'right')))
  for (let i = 0; i < 10; i++) add(`date_${set}_${i}`, 16, 28, (g) => glyphs(g, String(i), { font: KAISEI(21.4), w: 16, h: 28, base: 20, fill: SET[set][0], stroke: SET[set][1], lw: 3.6 }))
  MONTHS.forEach((m, i) => add(`month_${set}_${i + 1}`, 52, 28, (g) => dateText(g, set, m, 52, 'left')))
})
for (let i = 0; i < 7; i++) add(`seal_${i + 1}`, 28, 28, (g) => seal(g, i))
for (let i = 0; i < 3; i++) add(`rain_${i}`, 20, 72, (g) => rain(g, i))
for (let i = 0; i < 4; i++) add(`petal_${i}`, 16, 16, (g) => petal(g, i))
for (let k = 0; k < 3; k++) for (let f = 0; f < 8; f++) add(`fw_${k}_${f}`, 120, 120, (g) => firework(g, k, f))
for (let i = 0; i < 10; i++) {
  add(`n_${i}`, 20, 32, (g) => glyphs(g, String(i), { font: KAISEI(30), w: 20, h: 32, base: 26, sx: 1.08, fill: CREAM }))
  add(`v_${i}`, 12, 24, (g) => plain(g, String(i), 19, 12, 24, 18))
  add(`t_${i}`, 12, 24, (g) => plain(g, String(i), 18, 12, 24, 18, '#fff3d6'))
  add(`line_${i}`, 64, 100, (g) => lineDigit(g, String(i)))
}
add('v_none', 24, 24, (g) => plain(g, '--', 19, 24, 24, 18))
add('t_none', 24, 24, (g) => plain(g, '--', 18, 24, 24, 18, '#fff3d6'))
add('t_deg', 8, 24, (g) => plain(g, '°', 18, 8, 24, 18, '#fff3d6', 'left'))
add('t_minus', 12, 24, (g) => plain(g, '-', 18, 12, 24, 18, '#fff3d6', 'right'))
add('line_colon', 20, 100, lineColon)
add('ic_heart', 20, 20, icHeart)
add('ic_batt', 24, 16, icBatt)
for (let i = 0; i <= 53; i++) add(`station_${i}`, 160, 20, (g) => stationText(g, `Station ${i} of 53`))
add('station_done', 160, 20, (g) => stationText(g, 'Arrived in Kyoto'))
add('aod', 468, 466, aod)
add('tap', 240, 140, () => {})
add('tap_s', 64, 32, () => {}) // tap areas over the numbers

// draw one picture at k times its size and return it as a PNG data URL
window.draw = (name, k) => {
  const a = ART[name]
  const c = document.createElement('canvas'); c.width = a.w * k; c.height = a.h * k
  const g = c.getContext('2d'); g.scale(k, k)
  a.draw(g)
  return c.toDataURL('image/png').split(',')[1]
}
window.list = () => Object.keys(ART).map((n) => [n, ART[n].w, ART[n].h, ART[n].tile || 1, !!ART[n].opaque])
