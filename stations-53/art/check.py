#!/usr/bin/env python3
"""Checks the pictures of "53 Stations":  python3 art/check.py [images folder]"""
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
DIR = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '..', 'assets', 'default', 'images')
PHASES = ['morning', 'day', 'sunset', 'night']

SIZES = {}


def add(names, w, h):
    for n in [names] if isinstance(names, str) else names:
        SIZES[n] = (w, h)


for p in PHASES:
    add('sky_' + p, 468, 466)
    add('fuji_' + p, 468, 180)
    add('mist_' + p, 528, 80)
    add('road_' + p, 600, 36)
add('sun', 96, 96)
add('moon', 120, 120)
add(['scene_%d_%s' % (i, s) for i in range(4) for s in 'msn'], 468, 120)
add(['%s_%d' % (m, i) for m in ('walk', 'lamp', 'wet') for i in range(8)], 96, 104)
add(['cheer', 'cheer_lamp', 'ouch_0', 'ouch_1'], 96, 104)
add('hat', 60, 28)
add('bang', 72, 44)
add('glow', 128, 100)
add(['slip_%d' % i for i in range(4)], 36, 86)
add('tag', 64, 32)
add(['rim_%s_%s_%d' % (p, s, i) for p in 'ld' for s in ('off', 'on') for i in range(55)], 20, 20)
add(['rain_%d' % i for i in range(3)], 20, 72)
add(['petal_%d' % i for i in range(4)], 16, 16)
add(['fw_%d_%d' % (k, f) for k in range(3) for f in range(8)], 120, 120)
for p in 'ld':
    add(['time_%s_%d' % (p, i) for i in range(10)], 64, 100)
    add('colon_' + p, 20, 100)
    add(['am_' + p, 'pm_' + p], 32, 24)
    add(['day_%s_%d' % (p, i) for i in range(1, 8)], 52, 28)
    add(['date_%s_%d' % (p, i) for i in range(10)], 16, 28)
    add(['month_%s_%d' % (p, i) for i in range(1, 13)], 52, 28)
add(['seal_%d' % i for i in range(1, 8)], 28, 28)
for i in range(10):
    add('n_%d' % i, 20, 32)
    add(['v_%d' % i, 't_%d' % i], 12, 24)
    add('line_%d' % i, 64, 100)
add(['v_none', 't_none'], 24, 24)
add('t_deg', 8, 24)
add('t_minus', 12, 24)
add('line_colon', 20, 100)
add('ic_heart', 20, 20)
add('ic_batt', 24, 16)
add(['station_%d' % i for i in range(54)] + ['station_done'], 160, 20)
add('aod', 468, 466)
add('tap', 240, 140)
add('tap_s', 64, 32)
add('preview', 314, 314)

# pictures that are whole layers and may run to their edges
LAYERS = ('sky_', 'fuji_', 'mist_', 'scene_', 'road_', 'preview')
problems = []


def fail(msg):
    problems.append(msg)


def load(n):
    return np.asarray(Image.open(os.path.join(DIR, n + '.png')).convert('RGBA'), np.int16)


have = {f[:-4] for f in os.listdir(DIR) if f.endswith('.png')}
for n in sorted(set(SIZES) - have):
    fail('missing: ' + n)
for n in sorted(have - set(SIZES)):
    fail('not in the list: ' + n)

for n in sorted(set(SIZES) & have):
    a = load(n)
    h, w = a.shape[:2]
    if (w, h) != SIZES[n]:
        fail('%s is %dx%d, expected %dx%d' % (n, w, h, *SIZES[n]))
    if w % 4 and n != 'preview':  # preview is only shown in the app, at the size the spec gives
        fail('%s: width %d is not a multiple of 4' % (n, w))
    if n.startswith('sky_') and a[..., 3].min() < 255:
        fail(n + ' is not opaque')
    if not n.startswith(LAYERS):
        al = a[..., 3]
        if max(al[0].max(), al[-1].max(), al[:, 0].max(), al[:, -1].max()) > 0:
            fail(n + ': touches its border')

for p in PHASES:
    a = load('road_' + p)
    if not np.array_equal(a[:, 120:], a[:, :-120]):
        fail('road_%s does not repeat every 120 px' % p)


def diff(a, b):
    """mean difference of two frames, on premultiplied colour"""
    pm = lambda x: np.concatenate([x[..., :3] * x[..., 3:] / 255, x[..., 3:]], -1)
    return float(np.abs(pm(a) - pm(b)).mean())


for m in ('walk', 'lamp', 'wet'):
    frames = [load('%s_%d' % (m, i)) for i in range(8)]
    steps = [diff(frames[i], frames[(i + 1) % 8]) for i in range(8)]
    if steps[7] > max(steps[:7]) * 1.05:
        fail('%s: jump from frame 7 to 0 (%.2f, others up to %.2f)' % (m, steps[7], max(steps[:7])))
    if min(steps) == 0:
        fail(m + ': two neighbouring frames are identical')

lit = (load('aod')[..., 3] > 0).mean()
if lit >= 0.05:
    fail('aod lights %.1f%% of the screen' % (lit * 100))
al = load('aod')[..., 3]
if al[96:196, 98:372].max() or al[63:92, 138:316].max():
    fail('aod runs into the time or the date')
if load('tap')[..., 3].max():
    fail('tap is not fully transparent')

total = sum(os.path.getsize(os.path.join(DIR, f)) for f in os.listdir(DIR))
if total > 1.6e6:
    fail('images take %.2f MB' % (total / 1e6))

print('%d pictures, %.0f KB, aod lit %.2f%%' % (len(have), total / 1000, lit * 100))
if problems:
    print('\n'.join(problems))
    sys.exit(1)
print('all checks passed')
