#!/usr/bin/env python3
"""Render every picture of "53 Stations".

    python3 art/render.py assets/default/images/      (run from stations-53/)

art.js draws each picture on a canvas in headless Chromium at 4x. It is scaled down here
with premultiplied alpha, so edges get no dark or white fringe. preview.png is put
together last from the finished pictures.
"""
import base64
import io
import math
import os
import sys

import cv2
import numpy as np
from PIL import Image
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
K = 4


def font_face(family, filename):
    with open(os.path.join(HERE, filename), 'rb') as f:
        data = base64.b64encode(f.read()).decode()
    weight = 800 if family == 'Kaisei' else 400
    return "@font-face{font-family:%s;font-weight:%d;src:url(data:font/ttf;base64,%s)}" % (family, weight, data)


def downscale(png, w, h):
    a = np.asarray(Image.open(io.BytesIO(png)).convert('RGBA'), np.float32) / 255
    a = np.concatenate([a[..., :3] * a[..., 3:], a[..., 3:]], -1)
    a = cv2.resize(a, (w, h), interpolation=cv2.INTER_AREA)
    alpha = a[..., 3:]
    rgb = np.where(alpha > 0, a[..., :3] / np.maximum(alpha, 1e-6), 0)
    out = (np.clip(np.concatenate([rgb, alpha], -1), 0, 1) * 255 + 0.5).astype(np.uint8)
    out[out[..., 3] == 0] = 0
    return out


def save(out, name, a, opaque):
    if opaque:
        # flat woodblock colours with soft gradients: 256 colours with dithering shows no banding
        im = Image.fromarray(a[..., :3], 'RGB')
        im = im.quantize(256, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
        pal = im
        im = Image.fromarray(a[..., :3], 'RGB').quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG)
    else:
        im = Image.fromarray(a, 'RGBA')
    im.save(os.path.join(out, name + '.png'), optimize=True)


def render(out):
    os.makedirs(out, exist_ok=True)
    with open(os.path.join(HERE, 'art.js'), encoding='utf-8') as f:
        js = f.read()
    css = font_face('Kaisei', 'KaiseiTokumin-subset.ttf') + font_face('Yuji', 'YujiBoku-subset.ttf')
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_content('<meta charset="utf-8"><style>%s</style><body></body>' % css)
        page.add_script_tag(content=js)
        page.evaluate("""async () => {
            await document.fonts.load('800 40px Kaisei', 'A0'); await document.fonts.load('40px Yuji', '日');
            if (![...document.fonts].every(f => f.status === 'loaded')) throw new Error('font not loaded') }""")
        items = page.evaluate('list()')
        for name, w, h, tile, opaque in items:
            if tile > 1:
                # draw three periods, keep the middle one, repeat it: the tile is exactly periodic
                png = page.evaluate("""([n, k]) => { const a = ART[n];
                    const c = document.createElement('canvas'); c.width = a.w * 3 * k; c.height = a.h * k;
                    const g = c.getContext('2d'); g.scale(k, k);
                    for (let i = 0; i < 3; i++) { g.save(); g.translate(i * a.w, 0); g.beginPath();
                        g.rect(0, 0, a.w, a.h); g.clip(); a.draw(g); g.restore() }
                    return c.toDataURL('image/png').split(',')[1] }""", [name, K])
                one = downscale(base64.b64decode(png), w * 3, h)[:, w:2 * w]
                a = np.concatenate([one] * tile, 1)
            else:
                a = downscale(base64.b64decode(page.evaluate('([n, k]) => draw(n, k)', [name, K])), w, h)
            save(out, name, a, opaque)
        browser.close()
    if errors:
        raise SystemExit('\n'.join(errors))
    preview(out)
    print(len(items) + 1, 'pictures in', out)


# ---------- the face put together from the pictures, following the layout in the code ----------
def compose(out, h=20.4, steps=7842, target=10000, hr=72, batt=76, temp=31, week=7, day=27, month=12,
            frame=2, roll=36, t=6000, pose=None):
    """One still frame of the face as an RGBA picture, 466x466."""
    cache = {}

    def img(n):
        if n not in cache:
            cache[n] = Image.open(os.path.join(out, n + '.png')).convert('RGBA')
        return cache[n]

    face = Image.new('RGBA', (466, 466), (0, 0, 0, 255))

    def put(n, x, y):
        layer = Image.new('RGBA', face.size)
        layer.paste(img(n), (int(round(x)), int(round(y))))
        face.alpha_composite(layer)

    ph = 'morning' if 5 <= h < 9.5 else 'day' if 9.5 <= h < 16.5 else 'sunset' if 16.5 <= h < 18.5 else 'night'
    pal = 'l' if ph in ('morning', 'day') else 'd'
    frac = steps / target
    won = frac >= 1
    stage = 3 if won else min(3, int(frac * 4))
    rain = not won and h >= 18
    night = ph == 'night'

    put('sky_' + ph, 0, 0)
    p = ((h + 24 - 18.5) % 24) / 10.5 if night else (h - 5) / 13.5
    a = math.radians(-74 + 148 * p)
    cx, cy = 233 + 190 * math.sin(a), 285 - 188 * math.cos(a)
    put('moon' if night else 'sun', cx - (60 if night else 48), cy - (60 if night else 48))
    put('fuji_' + ph, 0, 190)
    put('mist_' + ph, -30 + 5, 262)
    put('scene_%d_%s' % (stage, {'morning': 'm', 'day': 'm', 'sunset': 's', 'night': 'n'}[ph]), 0, 250)
    put('road_' + ph, -roll, 340)

    lamp = night or rain
    if won:
        walker = 'cheer_lamp' if night else 'cheer'
    else:
        walker = '%s_%d' % ('wet' if rain else 'lamp' if night else 'walk', frame)
    wy = 261 - (10 if won else 0)
    if lamp:
        put('glow', 127, 276)
    if pose is not None:  # poked
        put('ouch_%d' % pose, 162, 261 - 22)
        put('hat', 162 + HAT[0], 261 + HAT[1] - 55)
        put('bang', 258, 262)
    else:
        put(walker, 162, wy)
    if rain:
        xs = [40, 118, 170, 232, 300, 356, 420, 462, 84, 270, 390, 205]
        ys = [30, 190, 96, 250, 60, 210, 130, 280, 290, 160, 20, -20]
        for i in range(12):
            put('rain_%d' % (i % 3), xs[i], ys[i])
    if won and not night:
        for i, (x, y) in enumerate([(52, 90), (110, 210), (180, 36), (300, 150), (372, 80), (420, 240), (250, 250), (78, 310), (340, 300)]):
            put('petal_%d' % (i % 4), x, y)
    if won and night:
        for i, (x, y) in enumerate([(112, 118), (350, 112), (236, 214)]):
            put('fw_%d_%d' % (i, [4, 3, 5][i]), x - 60, y - 60)
    lit = frac * 55
    for i in range(55):
        d = math.radians(-142 + i * 284 / 54)
        put('rim_%s_%s_%d' % (pal, 'on' if i < lit else 'off', i), 233 + 222 * math.sin(d) - 10, 233 - 222 * math.cos(d) - 10)
    put('slip_%d' % stage, 60, 206)
    put('tag', 364, 208)

    def number(text, prefix, x, y, w, cell, align='center'):
        names = [{'-': 't_minus', '°': 't_deg'}.get(c, prefix + c) for c in text]
        total = sum(img(n).width for n in names)
        px = x + (w - total) // 2 if align == 'center' else x
        for n in names:
            put(n, px, y)
            px += img(n).width

    hh, mm = int(h) % 24, int(round((h % 1) * 60)) % 60
    for text, x in (('%02d' % hh, 98), ('%02d' % mm, 244)):
        for i, c in enumerate(text):
            put('time_%s_%s' % (pal, c), x + i * 64, 96)
    put('colon_' + pal, 225, 96)
    put('day_%s_%d' % (pal, week), 138, 63)
    for i, c in enumerate(str(day)):
        put('date_%s_%s' % (pal, c), 197 + i * (16 + DATE_SPACE), 63)
    put('month_%s_%d' % (pal, month), 232, 63)
    put('seal_%d' % week, 288, 64)
    number(str(temp) + '°', 't_', 366, 212, 60, 12)
    put('ic_heart', 113, 394)
    number(str(hr), 'v_', 135, 391, 40, 12, 'left')
    number(str(steps), 'n_', 178, 386, 110, 20)
    put('ic_batt', 292, 396)
    number(str(batt), 'v_', 319, 391, 40, 12, 'left')
    put('station_done' if won else 'station_%d' % min(53, int(frac * 53)), 153, 418)
    return face


DATE_SPACE = -3  # day_space of the date digits
HAT = (26, 17)  # hat.png inside the walker box; the same numbers as HAT_AT in art.js


def circle(im, size):
    big = Image.new('L', (466 * K, 466 * K), 0)
    from PIL import ImageDraw
    ImageDraw.Draw(big).ellipse([0, 0, 466 * K - 1, 466 * K - 1], fill=255)
    black = Image.new('RGBA', (466, 466), (0, 0, 0, 255))
    black.paste(im, (0, 0), big.resize((466, 466), Image.LANCZOS))
    return black.resize((size, size), Image.LANCZOS)


def preview(out):
    circle(compose(out), 314).save(os.path.join(out, 'preview.png'), optimize=True)


if __name__ == '__main__':
    render(sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'assets', 'default', 'images'))
