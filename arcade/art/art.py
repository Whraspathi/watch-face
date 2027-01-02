"""python3 art/art.py [images dir]: draws every picture, pixel by pixel. python3 art/art.py --sheet out.png shows the face at some moments.

The color never changes inside a picture. The big numbers, the date and the icons are holes in black tiles,
and plain color moves behind them, so nothing on the watch has to be redrawn."""
import os, sys
from PIL import Image

THEMES = {  # 13 colors that run in a circle, then the shadow and the thin lines, unlit blocks, always-on time and date, AM and PM
    'rainbow': (['#fff04a', '#ffc52e', '#ff8a2a', '#ff4f3a', '#ff2f6b', '#ff3fb4', '#d94bff', '#8f5bff', '#4f7dff', '#2fb6ff', '#2ff0e6', '#4dffa0', '#a4ff4a'], '#5a4bff', '#24222e', '#e9c93c', '#a08a2a', '#a9a3e8'),
    'ocean': (['#f0fdff', '#b4f1ff', '#74dcff', '#3dbcff', '#2497ff', '#2a74ff', '#2f58f5', '#2f58f5', '#2a74ff', '#2497ff', '#3dbcff', '#74dcff', '#b4f1ff'], '#2a3fb8', '#1a2236', '#7fd4ff', '#4b86ad', '#8fb8e8'),
    'twilight': (['#3ffbe0', '#2fdcf5', '#2fb4ff', '#4090ff', '#5a70ff', '#7a5cff', '#9468ff', '#9468ff', '#7a5cff', '#5a70ff', '#4090ff', '#2fb4ff', '#2fdcf5'], '#0e8fa0', '#20203a', '#9c94ff', '#6a66ad', '#9fb4f0')}
THEME = os.environ.get('THEME', 'twilight')
BAR, SHADOW, DIM, REST, REST_TEXT, HALF = THEMES[THEME]
WHITE = '#ffffff'
BIG, SMALL = 9, 3  # screen pixels to a block

NUMBERS = {
    '0': '.#####.|#######|##...##|##...##|##.#.##|##.#.##|##.#.##|##...##|##...##|#######|.#####.',
    '1': '...##..|..###..|.####..|#####..|..###..|..###..|..###..|..###..|..###..|#######|#######',
    '2': '.#####.|#######|##...##|.....##|....###|...###.|..###..|.###...|###....|#######|#######',
    '3': '.#####.|#######|##...##|.....##|..####.|..####.|.....##|.....##|##...##|#######|.#####.',
    '4': '....###|...####|..##.##|.##..##|##...##|##...##|#######|#######|.....##|.....##|.....##',
    '5': '#######|#######|##.....|##.....|######.|#######|.....##|.....##|##...##|#######|.#####.',
    '6': '..####.|.#####.|###....|##.....|######.|#######|##...##|##...##|##...##|#######|.#####.',
    '7': '#######|#######|.....##|.....##|....##.|....##.|...##..|...##..|..##...|..##...|..##...',
    '8': '.#####.|#######|##...##|##...##|.#####.|.#####.|##...##|##...##|##...##|#######|.#####.',
    '9': '.#####.|#######|##...##|##...##|##...##|#######|.######|.....##|....###|.#####.|.####..',
    'c': '...|...|##.|##.|...|...|...|##.|##.|...|...'}
TEXT = {
    '0': '.##.|#..#|#..#|#..#|#..#|#..#|.##.', '1': '.#.|##.|.#.|.#.|.#.|.#.|###', '2': '.##.|#..#|...#|..#.|.#..|#...|####',
    '3': '###.|...#|...#|.##.|...#|...#|###.', '4': '#..#|#..#|#..#|####|...#|...#|...#', '5': '####|#...|###.|...#|...#|#..#|.##.',
    '6': '.##.|#...|#...|###.|#..#|#..#|.##.', '7': '####|...#|...#|..#.|..#.|.#..|.#..', '8': '.##.|#..#|#..#|.##.|#..#|#..#|.##.',
    '9': '.##.|#..#|#..#|.###|...#|...#|.##.', '%': '##..#|##..#|...#.|..#..|.#...|#..##|#..##', '-': '....|....|....|####|....|....|....',
    ' ': '..|..|..|..|..|..|..',
    'A': '.##.|#..#|#..#|####|#..#|#..#|#..#', 'B': '###.|#..#|#..#|###.|#..#|#..#|###.', 'C': '.##.|#..#|#...|#...|#...|#..#|.##.',
    'D': '###.|#..#|#..#|#..#|#..#|#..#|###.', 'E': '####|#...|#...|###.|#...|#...|####', 'F': '####|#...|#...|###.|#...|#...|#...',
    'G': '.##.|#..#|#...|#.##|#..#|#..#|.##.', 'H': '#..#|#..#|#..#|####|#..#|#..#|#..#', 'I': '###|.#.|.#.|.#.|.#.|.#.|###',
    'J': '..##|...#|...#|...#|...#|#..#|.##.', 'L': '#...|#...|#...|#...|#...|#...|####', 'M': '#...#|##.##|#.#.#|#.#.#|#...#|#...#|#...#',
    'N': '#...#|##..#|##..#|#.#.#|#..##|#..##|#...#', 'O': '.##.|#..#|#..#|#..#|#..#|#..#|.##.', 'P': '###.|#..#|#..#|###.|#...|#...|#...',
    'R': '###.|#..#|#..#|###.|#.#.|#..#|#..#', 'S': '.###|#...|#...|.##.|...#|...#|###.', 'T': '#####|..#..|..#..|..#..|..#..|..#..|..#..',
    'U': '#..#|#..#|#..#|#..#|#..#|#..#|.##.', 'V': '#...#|#...#|#...#|#...#|.#.#.|.#.#.|..#..', 'W': '#...#|#...#|#...#|#.#.#|#.#.#|##.##|#...#',
    'Y': '#...#|#...#|.#.#.|..#..|..#..|..#..|..#..'}
ICONS = {
    'steps': '####......|#####..#..|########..|#########.|##########|##########|..........|##########',
    'heart': '.##...##.|####.####|#########|#########|.#######.|..#####..|...###...|....#....',
    'kcal': '....###..|...###...|..###....|.#######.|...####..|...###...|..##.....|.##......',
    'power': '#########.|#.......#.|#.......##|#.......##|#.......##|#.......##|#.......#.|#########.'}
DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

out = {}
rgba = lambda h: tuple(int(h[i:i + 2], 16) for i in (1, 3, 5)) + (255,)
cells = lambda g: [(x, y) for y, r in enumerate(g.split('|')) for x, p in enumerate(r) if p == '#']


def word(s):
    """The blocks of a word, and its width in blocks."""
    at, x = [], 0
    for k in s:
        at += [(x + i, j) for i, j in cells(TEXT[k])]
        x += len(TEXT[k].split('|')[0]) + 1
    return at, x - 1


def plate(w, h, at, c, ink, back=(0, 0, 0, 255)):
    im = Image.new('RGBA', (w, h), back)
    for x, y in at:
        im.paste(ink, (x * c, y * c, x * c + c, y * c + c))
    return im


def draw():
    HOLE, CLEAR = (0, 0, 0, 0), (0, 0, 0, 0)
    for k, g in NUMBERS.items():
        w, h = (len(g.split('|')[0]) + 1) * BIG, 12 * BIG
        im = Image.new('RGBA', (w, h), (0, 0, 0, 255))
        for ink, (a, b) in ((SHADOW, (BIG, 2 * BIG)), ('#000000', (0, BIG + 5)), (None, (0, BIG))):
            for x, y in cells(g):
                im.paste(rgba(ink) if ink else HOLE, (x * BIG + a, y * BIG + a, x * BIG + b, y * BIG + b))
        out['t_' + k] = im
        im = Image.new('RGBA', (w, h), (0, 0, 0, 255))
        for x, y in cells(g):
            im.paste(rgba(REST), (x * BIG + 2, y * BIG + 2, x * BIG + 6, y * BIG + 6))
        out['r_' + k] = im
    sheet = Image.new('RGBA', (324, 24 * BIG))
    for y in range(24):
        sheet.paste(rgba(BAR[y % 13]), (0, y * BIG, 324, y * BIG + BIG))
    out['sheet'] = sheet
    # the minute line: 30 blocks, two of each color
    line = Image.new('RGBA', (560, 6), (0, 0, 0, 255))
    dim = Image.new('RGBA', (300, 6), (0, 0, 0, 255))
    for i in range(56):
        line.paste(rgba(BAR[i // 2 % 13]), (i * 10, 0, i * 10 + 8, 6))
    for i in range(30):
        dim.paste(rgba(DIM), (i * 10, 0, i * 10 + 8, 6))
    out['line'], out['dim'] = line, dim
    # Every picture of a kind has one size, because a picture on the watch keeps the size of its first one.
    # Days end at the right of theirs and months start at the left, so the spare black falls outside the date.
    for p, names in (('w', DAYS), ('m', MONTHS)):
        for n, s in enumerate(names, 1):
            at, w = word(s)
            shift = 17 - w if p == 'w' else 0
            out[f'd_{p}{n}'] = plate(20 * SMALL, 7 * SMALL, [(x + (shift if p == 'w' else 3), y) for x, y in at], SMALL, HOLE)
            out[f'r_{p}{n}'] = plate(17 * SMALL, 7 * SMALL, [(x + shift, y) for x, y in at], SMALL, rgba(REST_TEXT))
    for k in '0123456789%-':
        at, w = word('--' if k == '-' else k)
        name = {'%': 'pct', '-': 'none'}.get(k, k)
        shift = 0 if w != 3 else 1  # every digit takes the same room, so the figures do not jump
        out['v_' + name] = plate((w + shift + 1) * SMALL, 7 * SMALL, [(x + shift, y) for x, y in at], SMALL, rgba(WHITE))
        if k.isdigit():
            out['d_' + k] = plate(5 * SMALL, 7 * SMALL, [(x + shift, y) for x, y in at], SMALL, HOLE)
            out['r_s' + k] = plate(5 * SMALL, 7 * SMALL, [(x + shift, y) for x, y in at], SMALL, rgba(REST_TEXT))
    for k in ('AM', 'PM'):
        at, w = word(k)
        out[k.lower()] = plate(w * SMALL, 7 * SMALL, at, SMALL, rgba(HALF))
        out['r_' + k.lower()] = plate(w * SMALL, 7 * SMALL, at, SMALL, rgba(REST_TEXT))
    out['tap_time'] = Image.new('RGBA', (324, 108), CLEAR)
    for k, g in ICONS.items():
        out['i_' + k] = plate(len(g.split('|')[0]) * SMALL, 8 * SMALL, cells(g), SMALL, HOLE)


def face(h, m, s, step, week, day, month, steps, heart, kcal, power, rest=False, pm=None):
    """The watch's own layout, put together here, for the preview and the sheet."""
    im = Image.new('RGBA', (466, 466), (0, 0, 0, 255))
    def put(n, x, y): im.alpha_composite(out[n], (max(0, x), max(0, y)), (max(0, -x), max(0, -y)))
    def rect(x, y, w, hh, c): im.paste(rgba(c), (x, y, x + w, y + hh))
    at = lambda k: BAR[k % 13]
    glyphs = [*f'{h:02}', 'c', *f'{m:02}']
    def row(p):
        x = 71
        for k in glyphs:
            put(p + k, x, 106)
            x += out[p + k].width
    if rest:
        row('r_')
        put(f'r_w{week}', 156, 250)
        for i, k in enumerate(f'{day:02}'): put('r_s' + k, 219 + 15 * i, 250)
        put(f'r_m{month}', 258, 250)
        return im
    put('sheet', 71, 106 - step % 13 * BIG)
    rect(0, 0, 466, 106, '#000000'); rect(0, 214, 466, 252, '#000000')
    row('t_')
    put('line', 84 - step % 13 * 20, 228); put('dim', 84 + (s // 2 + 1) * 10, 228)
    rect(0, 228, 84, 6, '#000000'); rect(384, 228, 82, 6, '#000000')
    a, b = word(DAYS[week - 1])[1] * SMALL, word(MONTHS[month - 1])[1] * SMALL
    w = a + 18 + 15 * len(str(day)) + b - 3
    x = 233 - w // 2 + a
    rect(x - a, 250, w, 21, at(step // 4 + 9))
    put(f'd_w{week}', x - 51, 250)
    for i, k in enumerate(str(day)): put('d_' + k, x + 9 + 15 * i, 250)
    put(f'd_m{month}', x + 9 + 15 * len(str(day)) - 3, 250)
    for x in (150, 232, 314): rect(x, 290, 3, 62, SHADOW)
    for i, (k, cx, v) in enumerate((('steps', 104, str(steps)), ('heart', 193, str(heart)), ('kcal', 275, str(kcal)), ('power', 361, f'{power}%'))):
        t = out['i_' + k]; x = cx - t.width // 2
        rect(x, 292, t.width, 24, at(step // 4 + i * 3)); put('i_' + k, x, 292)
        if k == 'power': rect(x + 6, 298, max(1, round(power / 20)) * 3, 12, at(step // 4 + i * 3))
        g = ['v_' + ('pct' if d == '%' else d) for d in v]
        x = cx - (sum(out[n].width for n in g) - 3) // 2
        for n in g: put(n, x, 329); x += out[n].width
    if pm is not None: put('pm' if pm else 'am', 356, 80)
    return im


draw()
if sys.argv[1:2] == ['--sheet']:
    a = [face(10, 8, 36, 20, 6, 2, 1, 7432, 72, 412, 76), face(23, 45, 58, 6, 3, 28, 9, 12345, 188, 2450, 100), face(8, 47, 2, 0, 1, 11, 5, 0, 64, 0, 9, pm=False),
         face(10, 8, 36, 20, 6, 2, 1, 0, 0, 0, 0, rest=True)]
    lit = sum(1 for p in a[3].convert('L').tobytes() if p > 20) / (3.14159 * 233 ** 2)
    print(f'always-on lit {lit:.1%}')
    s = Image.new('RGB', (932, 932))
    for i, f in enumerate(a): s.paste(f.convert('RGB'), (i % 2 * 466, i // 2 * 466))
    s.save(sys.argv[2])
else:
    to = sys.argv[1] if sys.argv[1:] else os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/default/images')
    for n, im in out.items():
        (im.convert('RGB') if im.getextrema()[3][0] == 255 else im).save(os.path.join(to, n + '.png'), optimize=True)
    face(10, 8, 36, 20, 6, 2, 1, 7432, 72, 412, 76).convert('RGB').resize((314, 314), Image.LANCZOS).save(os.path.join(to, 'preview.png'), optimize=True)
    print(len(out) + 1, 'pictures; widths for index.js:', *([word(s)[1] * SMALL for s in names] for names in (DAYS, MONTHS)))
