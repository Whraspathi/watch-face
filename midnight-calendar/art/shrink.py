"""python3 shrink.py <4x dir> <images dir>: scales every picture down 4 times with premultiplied alpha, so edges get no fringe."""
import glob, os, sys
import numpy as np
from PIL import Image

src, dst = sys.argv[1:]
os.makedirs(dst, exist_ok=True)
for f in glob.glob(src + '/*.png'):
    a = np.asarray(Image.open(f).convert('RGBA'), np.float32) / 255
    h, w = a.shape[0] // 4, a.shape[1] // 4
    p = np.concatenate([a[..., :3] * a[..., 3:], a[..., 3:]], -1).reshape(h, 4, w, 4, 4).mean((1, 3))
    al = p[..., 3:]
    rgb = np.where(al > 0, p[..., :3] / np.maximum(al, 1e-6), 0)
    out = (np.clip(np.concatenate([rgb, al], -1), 0, 1) * 255 + .5).astype(np.uint8)
    im = Image.fromarray(out)
    if al.min() > .999:
        im = im.convert('RGB')
    im.save(os.path.join(dst, os.path.basename(f)), optimize=True)
