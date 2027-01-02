// Metal, enamel and print, lit from the top left as if by one window.
const LIGHT = -45 // degrees clockwise from 12
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)
const ramp = (stops, v) => { v = Math.max(0, Math.min(1, v)); for (let i = 1; i < stops.length; i++) if (v <= stops[i][0]) { const [p, c] = stops[i - 1], [q, d] = stops[i]; return mix(c, d, (v - p) / (q - p)) } return stops[stops.length - 1][1] }
const css = (c, a = 1) => `rgba(${c.map((v) => Math.round(v)).join(',')},${a})`
const METAL = {
  blue: [[0, [9, 13, 38]], [0.35, [20, 34, 96]], [0.7, [44, 82, 178]], [1, [150, 188, 246]]],
  gold: [[0, [82, 54, 20]], [0.35, [154, 110, 50]], [0.7, [222, 180, 104]], [1, [255, 246, 214]]],
  steel: [[0, [54, 58, 64]], [0.4, [134, 139, 146]], [0.75, [206, 210, 214]], [1, [255, 255, 255]]]
}
// How bright a polished slope facing `az` looks. tip moves the window a little, as a turning wrist does.
const shine = (az, tip = 0) => { const d = ((az - LIGHT - tip) * Math.PI) / 180, a = Math.max(0, Math.cos(d)), b = Math.max(0, -Math.cos(d)), e = Math.max(0, Math.cos(d - 1.75)); return 0.24 + 0.74 * a ** 1.5 + 0.22 * b ** 5 + 0.34 * e ** 2 }
const smooth = (n, seed, oct = 4) => { // a looping 1D noise, 0..1
  const r = rng(seed), out = new Float32Array(n); let amp = 1, sum = 0
  for (let o = 0; o < oct; o++) { const k = Math.max(4, Math.round(n / 2 ** (o + 0.0) / 2)), t = Array.from({ length: k }, r); for (let i = 0; i < n; i++) { const x = (i / n) * k, a = Math.floor(x), f = x - a; out[i] += amp * (t[a % k] * (1 - f) + t[(a + 1) % k] * f) } sum += amp; amp *= 0.62 }
  return out.map((v) => v / sum)
}
// Shade every pixel of a w x h picture: fn(x, y) gives [r, g, b, a]
const shade = (c, w, h, fn) => { const im = c.createImageData(w * K, h * K), d = im.data; let j = 0; for (let y = 0; y < h * K; y++) for (let x = 0; x < w * K; x++) { const p = fn((x + 0.5) / K, (y + 0.5) / K); if (p) { d[j] = p[0]; d[j + 1] = p[1]; d[j + 2] = p[2]; d[j + 3] = (p[3] === undefined ? 1 : p[3]) * 255 } j += 4 } const o = new OffscreenCanvas(w * K, h * K); o.getContext('2d').putImageData(im, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o, 0, 0); c.restore() }
const poly = (c, pts, f) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.fillStyle = f; c.fill() }
// A bar with a raised ridge: two long slopes and two ends, standing along -y from r0 to r1, turned to `deg`
const baton = (c, r0, r1, w, deg, metal, tip = 0, end = 2.6) => at(c, C0, C0, deg, (c) => {
  const M = METAL[metal], f = (az) => css(ramp(M, shine(az, tip))), a = w / 2
  c.save(); const s = ((deg + 45) * Math.PI) / 180; c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 2.6 * K; c.shadowOffsetX = 1.5 * K; c.shadowOffsetY = 2 * K; c.fillStyle = '#000'; c.fillRect(-a, -r1, w, r1 - r0); c.restore()
  poly(c, [[-a, -r1], [0, -r1 + end], [0, -r0 - end], [-a, -r0]], f(deg - 90)); poly(c, [[a, -r1], [0, -r1 + end], [0, -r0 - end], [a, -r0]], f(deg + 90))
  poly(c, [[-a, -r1], [0, -r1 + end], [a, -r1]], f(deg)); poly(c, [[-a, -r0], [0, -r0 - end], [a, -r0]], f(deg + 180))
})
// A hand with a ridge. left = outline points of the left side from tail to tip; drawn standing, shaded for the way it points
const ridged = (c, x, y, side, metal, deg, edge) => {
  const M = METAL[metal], f = (az) => css(ramp(M, shine(az))), L = side.map(([a, b]) => [x - a, y - b]), R = side.map(([a, b]) => [x + a, y - b]), spine = [[x, y - side[side.length - 1][1]], [x, y - side[0][1]]]
  poly(c, [...L, ...spine], f(deg - 90)); poly(c, [...R, ...spine], f(deg + 90))
  c.lineJoin = 'round'; c.beginPath(); [...L, ...R.reverse()].forEach(([a, b], i) => (i ? c.lineTo(a, b) : c.moveTo(a, b))); c.closePath(); c.lineWidth = 0.7; c.strokeStyle = edge; c.stroke()
}
const curve = (f, t0, t1, n = 40) => Array.from({ length: n + 1 }, (_, i) => f(t0 + ((t1 - t0) * i) / n))
const TURNS = 24 // a hand is drawn once per 15 degrees, because its two slopes catch the light differently as it turns
const handSet = (name, w, h, px, py, side, metal, edge, hub) => {
  for (let i = 0; i < TURNS; i++) def(name + i, w, h, (c) => { ridged(c, px, py, side, metal, i * 15, edge); if (hub) { const g = at(c, px, py, -i * 15, (c) => { c.fillStyle = lin(c, -hub, -hub, hub, hub, [0, css(ramp(METAL[metal], 0.95))], [1, css(ramp(METAL[metal], 0.15))]); c.beginPath(); c.arc(0, 0, hub, 0, TAU); c.fill() }) } })
  def(name + 's', w + 16, h + 16, (c) => { const o = new OffscreenCanvas((w + 16) * K, (h + 16) * K), q = o.getContext('2d'); q.scale(K, K); q.translate(8, 8); q.beginPath(); side.forEach(([a, b], k) => (k ? q.lineTo(px - a, py - b) : q.moveTo(px - a, py - b))); [...side].reverse().forEach(([a, b]) => q.lineTo(px + a, py - b)); q.closePath(); q.fill(); if (hub) { q.beginPath(); q.arc(px, py, hub, 0, TAU); q.fill() } c.filter = `blur(${1.5 * K}px)`; c.globalAlpha = 0.42; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(o, 0, 0); c.filter = 'none' })
  def(name + 'o', w, h, (c) => { c.lineJoin = 'round'; c.beginPath(); side.forEach(([a, b], k) => (k ? c.lineTo(px - a, py - b) : c.moveTo(px - a, py - b))); [...side].reverse().forEach(([a, b]) => c.lineTo(px + a, py - b)); c.closePath(); c.lineWidth = 5; c.strokeStyle = '#000'; c.stroke(); c.fillStyle = '#fff'; c.fill() })
}
const spaced = (c, s, x, y, font, gap, color) => { c.font = font; c.textBaseline = 'alphabetic'; c.textAlign = 'left'; c.fillStyle = color; const w = [...s].map((k) => c.measureText(k).width); let u = x - (w.reduce((a, b) => a + b, 0) + gap * (s.length - 1)) / 2; [...s].forEach((k, i) => { c.fillText(k, u, y); u += w[i] + gap }) }
const dome = (c, k = 0.2) => disc(c, C0, C0, 233, (() => { const g = c.createRadialGradient(C0 - 26, C0 - 30, 120, C0, C0, 235); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.72, `rgba(0,0,0,${k * 0.12})`); g.addColorStop(1, `rgba(0,0,0,${k})`); return g })())
const rim = (c, metal) => { const M = METAL[metal]; for (let i = 0; i < 360; i++) { c.beginPath(); c.arc(C0, C0, 230.6, ((i - 90) * Math.PI) / 180, ((i - 88.6) * Math.PI) / 180); c.lineWidth = 4.8; c.strokeStyle = css(ramp(M, 0.1 + 0.85 * shine(i + 180))); c.stroke() } ring(c, C0, C0, 228, 0.9, 'rgba(0,0,0,.5)') }
// A sunk sub-dial: fine turned grooves and a lit lower lip
const sunk = (c, x, y, r, base, groove = 2.1) => {
  shade(c, 466, 466, (px, py) => { const dx = px - x, dy = py - y, d = Math.hypot(dx, dy); if (d > r) return null; const a = Math.atan2(dx, -dy), v = 0.93 + 0.045 * Math.sin((d * TAU) / groove) + 0.1 * Math.abs(Math.cos(a - 0.78)) ** 5 - 0.05; return [base[0] * v, base[1] * v, base[2] * v, Math.min(1, (r - d) * K)] })
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); c.beginPath(); c.arc(x + 1.6, y + 2, r + 1.4, 0, TAU); c.rect(x - r - 20, y - r - 20, 2 * r + 40, 2 * r + 40); c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 3 * K; c.fillStyle = 'rgba(0,0,0,.35)'; c.fill('evenodd'); c.restore()
  c.beginPath(); c.arc(x, y, r + 0.5, -0.5, 2.1); c.lineWidth = 1; c.strokeStyle = base[0] < 90 ? 'rgba(160,180,230,.35)' : 'rgba(255,255,255,.75)'; c.stroke()
}
