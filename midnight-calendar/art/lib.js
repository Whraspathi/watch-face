// Shared drawing helpers. Every picture is drawn on a 466-unit grid around (233,233).
const TAU = Math.PI * 2, C0 = 233
const rng = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s)), (s ^= s + Math.imul(s ^ (s >>> 7), 61 | s)), ((s ^ (s >>> 14)) >>> 0) / 4294967296)
const PIC = {}
const def = (name, w, h, draw, opaque) => { PIC[name] = { w, h, draw, opaque } }
const lin = (c, x0, y0, x1, y1, ...st) => { const g = c.createLinearGradient(x0, y0, x1, y1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g }
const rad = (c, x, y, r0, r1, ...st) => { const g = c.createRadialGradient(x, y, r0, x, y, r1); st.forEach(([o, k]) => g.addColorStop(o, k)); return g }
const disc = (c, x, y, r, f) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = f; c.fill() }
const ring = (c, x, y, r, w, s) => { c.beginPath(); c.arc(x, y, r, 0, TAU); c.lineWidth = w; c.strokeStyle = s; c.stroke() }
const ell = (c, x, y, a, b, rot, f) => { c.beginPath(); c.ellipse(x, y, a, b, rot, 0, TAU); if (f) { c.fillStyle = f; c.fill() } }
const at = (c, x, y, deg, fn, s = 1) => { c.save(); c.translate(x, y); c.rotate((deg * Math.PI) / 180); c.scale(s, s); fn(c); c.restore() }
const P = (d) => new Path2D(d)
const fillP = (c, d, f) => { c.fillStyle = f; c.fill(typeof d === 'string' ? P(d) : d) }
const strokeP = (c, d, w, s) => { c.lineWidth = w; c.strokeStyle = s; c.stroke(typeof d === 'string' ? P(d) : d) }
// fine noise over what is already drawn
const grain = (c, w, h, amt, seed) => {
  const r = rng(seed), im = c.getImageData(0, 0, w * K, h * K), d = im.data
  for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n }
  c.putImageData(im, 0, 0)
}
const arcText = (c, s, x, y) => c.fillText(s, x, y)
