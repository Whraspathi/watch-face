// node bake.mjs <out dir> 4: draws every picture in headless Chromium at 4 pixels per watch pixel; then python3 shrink.py
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
const need = createRequire(process.env.TOOLS || '/home/user/tool/x.js')
const chromium = (await import(need.resolve('@sparticuz/chromium'))).default, pp = (await import(need.resolve('puppeteer-core'))).default
const here = new URL('.', import.meta.url).pathname, [out, K = '2', only = ''] = process.argv.slice(2)
mkdirSync(out, { recursive: true })
const b = await pp.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: 'shell' }), p = await b.newPage()
p.on('pageerror', (e) => console.log('ERR', e.message))
await p.setContent('<link rel=stylesheet href="https://fonts.googleapis.com/css2?family=Tenor+Sans&family=Gilda+Display&display=block">', { waitUntil: 'networkidle0' })
await p.evaluate(() => Promise.all([document.fonts.load('20px "Tenor Sans"'), document.fonts.load('20px "Gilda Display"')]))
await p.addScriptTag({ content: `const K=${K};` + ['lib', 'finish', 'family'].map((f) => readFileSync(here + f + '.js', 'utf8')).join('\n') + ';window.PIC=PIC' })
const names = (await p.evaluate(() => Object.keys(PIC))).filter((n) => n.startsWith(only)), map = {}
let total = 0
for (const n of names) {
  const r = await p.evaluate((n, K) => { const { w, h, draw, opaque } = PIC[n], k = document.createElement('canvas'); k.width = w * K; k.height = h * K; const c = k.getContext('2d'); c.scale(K, K); draw(c); return { w, h, d: k.toDataURL('image/png') } }, n, +K)
  const buf = Buffer.from(r.d.split(',')[1], 'base64'); total += buf.length; map[n] = [r.w, r.h]; writeFileSync(`${out}/${n}.png`, buf)
}

console.log(names.length, 'pictures', Math.round(total / 1024), 'KB'); await b.close()
