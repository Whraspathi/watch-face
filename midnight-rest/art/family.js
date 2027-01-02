// Three calendar dials with the moon, the pointer date, heart rate, steps and battery.
{
  // Roman numerals built from strokes that widen outwards, as on enamel dials
  const roman = (c, s, deg, r0, r1, ink) => {
    const W = { I: 7.6, V: 22, X: 21 }, gap = 2.2, tot = [...s].reduce((a, k) => a + W[k], 0) + gap * (s.length - 1)
    at(c, C0, C0, deg, (c) => {
      const rm = (r0 + r1) / 2, X = (u, r) => u * (1 + ((r - rm) / rm) * 0.95)
      const bar = (a, b, w0, w1) => poly(c, [[X(a, r0) - w0 / 2, -r0], [X(b, r1) - w1 / 2, -r1], [X(b, r1) + w1 / 2, -r1], [X(a, r0) + w0 / 2, -r0]], ink)
      const serif = (u, r, w) => poly(c, [[X(u, r) - w / 2, -r + (r === r1 ? 0 : -0)], [X(u, r) + w / 2, -r], [X(u, r) + w / 2, -r + (r === r1 ? 1.5 : -1.5)], [X(u, r) - w / 2, -r + (r === r1 ? 1.5 : -1.5)]], ink)
      let u = -tot / 2
      for (const k of s) { const w = W[k], m = u + w / 2
        if (k === 'I') { bar(m, m, 4, 4.9); serif(m, r0, 9); serif(m, r1, 10.4) }
        if (k === 'V') { bar(m, u + 4, 4.6, 5.6); bar(m + 1.2, u + w - 3, 1.3, 1.5); serif(u + 4, r1, 11); serif(u + w - 3, r1, 9) }
        if (k === 'X') { bar(u + w - 4, u + 4, 4.9, 5.6); bar(u + 3, u + w - 3, 1.3, 1.5); serif(u + 4, r1, 10.6); serif(u + w - 3, r1, 8.6); serif(u + w - 4, r0, 9.6); serif(u + 3, r0, 7.6) }
        u += w + gap }
    })
  }
  const NUM = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']
  const SER = 'px "Gilda Display"'
  const mouth = (c, x, y, k = 1) => { c.beginPath(); c.arc(x, y, 36 * k, Math.PI, TAU); c.arc(x + 20 * k, y, 16 * k, 0, Math.PI, true); c.arc(x, y, 4 * k, 0, Math.PI, false); c.arc(x - 20 * k, y, 16 * k, 0, Math.PI, true); c.closePath() }
  const window_ = (c, x, y, w, h, o) => {
    c.fillStyle = o.paper; c.fillRect(x - w / 2, y - h / 2, w, h); c.save(); c.beginPath(); c.rect(x - w / 2, y - h / 2, w, h); c.clip(); c.shadowColor = 'rgba(30,22,10,.62)'; c.shadowBlur = 4 * K; c.shadowOffsetX = 1.3 * K; c.shadowOffsetY = 1.9 * K; c.lineWidth = 3; c.strokeStyle = o.edge[0]; c.strokeRect(x - w / 2 - 1.6, y - h / 2 - 1.6, w + 3.2, h + 3.2); c.restore()
    c.lineWidth = 1.2; c.strokeStyle = lin(c, x - w / 2, y - h / 2, x + w / 2, y + h / 2, [0, o.edge[0]], [1, o.edge[1]]); c.strokeRect(x - w / 2, y - h / 2, w, h)
  }
  const label = (c, s, x, y, ink, size = 10.5) => spaced(c, s, x, y, '400 ' + size + SER, 1.1, ink)
  // the parts every dial shares: minute track, dates, hours
  const common = (c, o) => {
    ring(c, C0, C0, 222.8, 0.9, o.ink); for (let i = 0; i < 60; i++) at(c, C0, C0, i * 6, (c) => { c.fillStyle = o.ink; i % 5 ? c.fillRect(-0.5, -222.8, 1, 5) : c.fillRect(-1.3, -222.8, 2.6, 7) })
    for (let i = 0; i < 31; i++) { const a = (i * 360) / 31, low = a > 95 && a < 265; at(c, C0, C0, a, (c) => { c.translate(0, -205); if (low) c.rotate(Math.PI); c.font = '400 13.5' + SER; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = o.date; c.fillText(String(i + 1), 0, 4.9) }) }
    ring(c, C0, C0, 193.5, 0.8, o.ink); NUM.forEach((s, i) => roman(c, s, i * 30, 148, 186, o.ink))
  }
  const seconds = (c, x, y, r, ink) => { ring(c, x, y, r - 2.5, 0.8, ink); for (let i = 0; i < 60; i++) at(c, x, y, i * 6, (c) => { c.fillStyle = ink; const l = i % 5 ? 3.2 : 6.5, w = i % 15 ? (i % 5 ? 0.7 : 1.1) : 1.9; c.fillRect(-w / 2, -r + 2.5, w, l) }) }
  const cut = (c, x, y, k) => { c.save(); c.globalCompositeOperation = 'destination-out'; mouth(c, x, y, k); c.fill(); c.restore() }
  const IVORY = { ink: '#1d1a1c', date: '#23407f', paper: '#fffdf6', edge: ['#8e6a34', '#e7cf9c'] }
  const SILVER = { ink: '#191c24', date: '#7d1c22', paper: '#ffffff', edge: ['#5f656e', '#ffffff'] }
  const NIGHT = { ink: '#efe3c8', date: '#e3bd76', paper: '#050914', edge: ['#8e6a34', '#e7cf9c'] }

  // ---- 3. Midnight: blue enamel, two long scales inside the hours ----
  def('n_dial', 466, 466, (c) => {
    const ray = smooth(2880, 15), q = rng(6)
    shade(c, 466, 466, (x, y) => { const dx = x - C0, dy = y - C0, d = Math.hypot(dx, dy); if (d > 233.5) return [0, 0, 0]; const a = (Math.atan2(dx, -dy) + TAU) % TAU, v = 0.62 + 0.5 * Math.abs(Math.cos(a - 0.78)) ** 5 * (0.9 + (ray[Math.floor((a / TAU) * 2880) % 2880] - 0.5) * 0.7) - (d / 233) ** 3 * 0.34 + (q() - 0.5) * 0.02; const k = v * 0.42; return [25 * k + 1, 44 * k + 2, 104 * k + 5] })
    common(c, NIGHT)
    window_(c, C0 - 30, 112, 54, 25, NIGHT); window_(c, C0 + 30, 112, 54, 25, NIGHT)
    for (const [a0, a1] of [[222, 318], [138, 42]]) { c.beginPath(); c.arc(C0, C0, 139, ((Math.min(a0, a1) - 90) * Math.PI) / 180, ((Math.max(a0, a1) - 90) * Math.PI) / 180); c.lineWidth = 0.9; c.strokeStyle = NIGHT.date; c.stroke(); for (let i = 0; i <= 20; i++) at(c, C0, C0, a0 + ((a1 - a0) * i) / 20, (c) => { c.fillStyle = NIGHT.date; const b = i % 5 === 0; c.fillRect(b ? -0.9 : -0.45, -139, b ? 1.8 : 0.9, b ? 8 : 4.5) }) }
    label(c, 'STEPS', 153, 252, NIGHT.date, 12); label(c, 'BATTERY', 313, 252, NIGHT.date, 12); label(c, 'HEART', C0, 174, NIGHT.date, 12)
    sunk(c, C0, 320, 54, [10, 17, 38], 2.2); seconds(c, C0, 320, 54, NIGHT.ink); rim(c, 'gold'); cut(c, C0, 320, 1)
  })
  def('n_mark', 14, 20, (c) => { c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 2 * K; c.shadowOffsetY = K; poly(c, [[7, 2], [12, 17], [2, 17]], '#fff'); c.restore(); poly(c, [[7, 2], [7, 17], [2, 17]], '#fff1c8'); poly(c, [[7, 2], [12, 17], [7, 17]], '#c4924a') }) // tip 7,2

  // ---- shared parts ----
  for (const [p, k, edge] of [['n', 1, ['#8e6a34', '#ecd6a4']]]) def(p + '_mouth', 90, 60, (c) => {
    c.save(); mouth(c, 45, 44, k); c.clip(); mouth(c, 45, 44, k); c.rect(-15, -16, 120, 100); c.shadowColor = 'rgba(0,0,0,.75)'; c.shadowBlur = 5 * K; c.shadowOffsetX = 1.6 * K; c.shadowOffsetY = 2.4 * K; c.fillStyle = '#000'; c.fill('evenodd'); c.restore(); mouth(c, 45, 44, k); c.lineWidth = 1.2; c.strokeStyle = lin(c, 9, 8, 81, 64, [0, edge[0]], [1, edge[1]]); c.stroke() })
  def('x_moon', 80, 80, (c) => { // the disc that turns once in two moons
    disc(c, 40, 40, 39.5, rad(c, 40, 40, 4, 40, [0, '#23418c'], [0.6, '#152a66'], [1, '#0b1740'])); const q = rng(31)
    for (let i = 0; i < 46; i++) { const a = q() * TAU, d = 9 + q() * 28, x = 40 + Math.sin(a) * d, y = 40 - Math.cos(a) * d; if (Math.min(Math.hypot(x - 40, y - 20), Math.hypot(x - 40, y - 60)) < 15.5) continue; const s = 0.5 + q() * 1.1; s > 1.25 ? fillP(c, `M${x} ${y - 2.4} L${x + 0.5} ${y - 0.5} L${x + 2.4} ${y} L${x + 0.5} ${y + 0.5} L${x} ${y + 2.4} L${x - 0.5} ${y + 0.5} L${x - 2.4} ${y} L${x - 0.5} ${y - 0.5}Z`, '#f2dca4') : disc(c, x, y, s * 0.6, '#e8cf92') }
    for (const y of [20, 60]) { disc(c, 40, y, 14, rad(c, 35, y - 5, 1, 17, [0, '#fff6d8'], [0.55, '#ecd08c'], [1, '#b98d45'])); for (const [dx, dy, r] of [[-4, -3, 3.4], [3.5, -5, 2.2], [4, 3, 3.6], [-3, 5, 2.4], [-7.5, 2, 1.6], [0, 0.5, 1.5]]) { disc(c, 40 + dx, y + dy, r, 'rgba(150,108,48,.26)'); c.beginPath(); c.arc(40 + dx, y + dy, r, 0.4, 2.4); c.lineWidth = 0.6; c.strokeStyle = 'rgba(255,248,222,.75)'; c.stroke() } ring(c, 40, y, 14, 0.7, '#8e6a34') }
  })
  const leaf = (L, w, tail) => [[1.5, -tail], [1.9, -tail + 2], [1.9, L * 0.1], ...curve((t) => [1.3 + (w - 1.3) * Math.sin(Math.PI * t ** 0.85) ** 1.15, L * (0.1 + 0.9 * t)], 0.03, 0.985, 30), [0.25, L]]
  for (const [p, m, e] of [['x_', 'gold', 'rgba(70,44,12,.9)']]) { handSet(p + 'h', 26, 146, 13, 120, leaf(112, 7.4, 20), m, e, 7); handSet(p + 'm', 22, 212, 11, 188, leaf(181, 5.4, 22), m, e, 6) }
  for (const [p, ink] of [['n', '#f3e8cf']]) {
    def(p + '_date', 26, 28, (c) => { if (p === 'r') strokeP(c, 'M13 234 L13 16', 1.2, ink); c.beginPath(); c.arc(13, 5.2, 11, 0.2, Math.PI - 0.2); c.lineWidth = 2; c.strokeStyle = ink; c.lineCap = 'round'; c.stroke(); if (p === 'r') disc(c, 13, 210, 4, ink); else fillP(c, 'M13 25 L10 17 L16 17Z', ink) }) // pivot 13,210
    const s = p === 'r' ? '#1c2f74' : ink; def(p + '_sec', 12, 66, (c) => { strokeP(c, 'M6 64 L6 4', 1.2, s); disc(c, 6, 50, 3, s); disc(c, 6, 50, 1, p === 'n' ? '#0a1226' : '#f4ecd9') }) } // pivot 6,50
  def('x_cap', 14, 14, (c) => { disc(c, 7, 7, 3.9, '#5e431a'); disc(c, 7, 7, 3.2, lin(c, 3, 3, 11, 11, [0, '#fff6dc'], [1, '#8a6226'])) })
  // def r_cap unused
  def('unused_cap', 14, 14, (c) => disc(c, 7, 7, 3.6, lin(c, 3, 3, 11, 11, [0, '#ffffff'], [1, '#70767f'])))
  def('x_hub', 14, 14, (c) => { disc(c, 7, 7, 7, '#000'); disc(c, 7, 7, 5.4, '#fff'); disc(c, 7, 7, 1.6, '#000') })
  for (const [p, y, k, big, small] of [['n', 320, 1, '#e3bd76', '#8d733f']]) def(p + '_aod', 466, 466, (c) => { c.fillStyle = '#000'; c.fillRect(0, 0, 466, 466); NUM.forEach((s, i) => i % 3 ? at(c, C0, C0, i * 30, (c) => { c.fillStyle = small; c.fillRect(-1.3, -186, 2.6, 24) }) : roman(c, s, i * 30, 150, 186, big)); mouth(c, C0, y, k); c.fillStyle = 'rgba(0,0,0,1)'; c.lineWidth = 1.2; c.strokeStyle = small; c.stroke(); cut(c, C0, y, k) })
  // ---- figures, days and months as pictures: the watch puts them together ----
  const mid = (c, t, x, y, size, ink) => { c.font = '400 ' + size + SER; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = ink; c.fillText(t, x, y) }
  const wide = (t, size) => { const c = new OffscreenCanvas(9, 9).getContext('2d'); c.font = '400 ' + size + SER; return Math.ceil(c.measureText(t).width) + 1 }
  const glyph = (name, t, size, ink) => { const w = wide(t, size); def(name, w, size + 4, (c) => mid(c, t, w / 2, size / 2 + 2, size, ink)) }
  for (let i = 0; i < 10; i++) { glyph('fig_' + i, String(i), 24, NIGHT.ink); glyph('rest_' + i, String(i), 16, '#e3bd76') }
  glyph('fig_pct', '%', 24, NIGHT.ink); glyph('fig_none', '--', 24, NIGHT.ink)
  ;['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].forEach((t, i) => { def('day_' + (i + 1), 54, 22, (c) => mid(c, t, 27, 11, 17, NIGHT.ink)); def('restday_' + (i + 1), 54, 20, (c) => mid(c, t, 27, 10, 16, '#e3bd76')) })
  ;['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].forEach((t, i) => { def('mon_' + (i + 1), 54, 22, (c) => mid(c, t, 27, 11, 17, NIGHT.ink)); def('restmon_' + (i + 1), 38, 20, (c) => { mid(c, '', 0, 0, 16, '#e3bd76'); c.textAlign = 'right'; c.fillText(t, 37, 10) }) })
  def('tap', 4, 4, () => {})
}
