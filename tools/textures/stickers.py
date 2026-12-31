"""Tidings — the stickers, cut to their own outline.

Run: python3 tools/textures/stickers.py [name ...]   (needs Pillow, numpy, scipy, opencv)

cutouts.py took the old white paper off. This is the second, closer cut, for the
things that go on a letter as stickers:

  charms   lose the coloured backing they were die-cut with: only the drawing is left
  stars    are small photographs with a stepped edge: redrawn at twice the size, smooth
  seals    that ran off the edge of their photograph are rounded off, not sliced flat
  stamps   have clear holes along their perforations instead of black ones
  beads    get back the shine that was knocked out of them as if it were background

It always starts from the pictures as they were in the commit below, so running
it twice is the same as running it once.
"""
import io
import os
import subprocess
import sys
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FROM = 'c4153a2'
A = 'public/assets/'
FULL = np.ones((3, 3), bool)
CROSS = nd.generate_binary_structure(2, 1)

lum = lambda c: c @ np.array([.299, .587, .114], np.float32)
sat = lambda c: (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1)


def original(path):
    raw = subprocess.run(['git', '-C', ROOT, 'show', f'{FROM}:{path}'], check=True, capture_output=True).stdout
    a = np.asarray(Image.open(io.BytesIO(raw)).convert('RGBA')).astype(np.float32)
    return a[..., :3].copy(), a[..., 3] / 255


def disc(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + .5


def outside(open_to):
    p = np.pad(open_to, 1, constant_values=True)
    lab, _ = nd.label(p, CROSS)
    return (lab == lab[0, 0])[1:-1, 1:-1]


def biggest(m, least=1.0):
    lab, n = nd.label(m, FULL)
    if not n:
        return m
    size = nd.sum(m, lab, range(1, n + 1))
    return np.isin(lab, [i + 1 for i in range(n) if size[i] >= least * size.max()])


def bleed(rgb, solid):
    """The thing's own colour carried out past its edge, so nothing behind it shows as a rim."""
    i = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    return rgb[tuple(i)]


def twice(rgb, a, solid):
    """Twice the size, with the colour carried past the edge first."""
    h, w = a.shape
    c = cv2.resize(bleed(rgb, solid), (w * 2, h * 2), interpolation=cv2.INTER_CUBIC)
    return np.clip(c, 0, 255), cv2.resize(a.astype(np.float32), (w * 2, h * 2), interpolation=cv2.INTER_CUBIC)


def edge(a, soft, inset=0.0):
    """A smooth, narrow edge where the soft mask crosses the middle; `inset` moves it in."""
    p = np.pad(a.astype(np.float32), 12)
    p = nd.gaussian_filter(p, soft)
    d = nd.distance_transform_edt(p > .5) - nd.distance_transform_edt(p <= .5)
    d = nd.gaussian_filter(d.astype(np.float32), .8)
    return np.clip(d - inset + .5, 0, 1)[12:-12, 12:-12]


def framed(rgb, a, room=3):
    """Cropped to the thing, with a little room so its soft edge is never cut."""
    ys, xs = np.where(a > .02)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    pad = ((room, room), (room, room))
    return np.pad(rgb[y0:y1, x0:x1], pad + ((0, 0),), mode='edge'), np.pad(a[y0:y1, x0:x1], pad)


def star(rgb, a):
    c, k = twice(rgb, a, a > .97)
    return framed(c, edge(k, 1.5, 1.6))


# little drawings on a lot of backing: how much of it the drawing takes up, at least
SMALL = {'charm-07': .12, 'charm-11': .1, 'charm-17': 0, 'charm-19': .12}


def charm(rgb, a, least=.42):
    """Every one is drawn with a closed brown line. What the line shuts in is the sticker."""
    p = 6
    rgb = np.pad(rgb, ((p, p), (p, p), (0, 0)), mode='edge')
    a = np.pad(a, p)
    h, w = a.shape
    c = np.clip(cv2.resize(bleed(rgb, a > .97), (w * 2, h * 2), interpolation=cv2.INTER_CUBIC), 0, 255)
    k = cv2.resize(a, (w * 2, h * 2), interpolation=cv2.INTER_CUBIC)
    best = None
    for dark in (105, 120, 135, 150, 165):
        line = (lum(c) < dark) & (k > .5)
        for gap in (0, 1, 2, 3, 4):
            wall = nd.binary_closing(line, disc(gap)) if gap else line
            inside = biggest(~outside(~wall))
            share = inside.sum() / max((k > .5).sum(), 1)
            if least and share > least:
                best = inside
                break
        if best is not None:
            break
    if not least:
        best = (lum(c) < 118) & nd.binary_erosion(k > .5, disc(3))   # the paw: four toes and a pad, all ink
    if best is None:
        return None
    m = biggest(nd.binary_opening(best, disc(2 if least > .11 else 1)), 1.0 if least > .11 else .12)
    m = nd.binary_closing(np.pad(m, 8), disc(2))[8:-8, 8:-8]
    return framed(c, edge(m, 1.3, .6))


def seal(rgb, a):
    """Round again, wherever the photograph had stopped short of the edge of the wax."""
    h, w = a.shape
    m = a > .5
    ys, xs = np.where(m)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    cy, cx, ry, rx = (y0 + y1) / 2, (x0 + x1) / 2, (y1 - y0) / 2, (x1 - x0) / 2
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    # a side is flat when the wax meets it along a good part of its length
    long = lambda v: v.sum() > .30 * min(w, h)
    flat = {'t': long(m[y0 + 1]), 'b': long(m[y1 - 1]), 'l': long(m[:, x0 + 1]), 'r': long(m[:, x1 - 1])}
    if not any(flat.values()):
        return None
    keep = m.copy()
    e = np.hypot((x - cx) / rx, (y - cy) / ry) <= 1
    for side, half in (('t', y < cy), ('b', y > cy), ('l', x < cx), ('r', x > cx)):
        if flat[side]:
            keep &= e | ~half
    return framed(bleed(rgb, a > .97), np.minimum(edge(keep, 1.6, .8), np.where(a > .97, 1, a)))


def malta(rgb, a):
    """The holes along the edge are holes: the black that was behind them goes."""
    d = 16
    near = np.ones(a.shape, bool)
    near[d:-d, d:-d] = False
    hole = outside((lum(rgb) < 96) & near)
    m = biggest(nd.binary_opening((a > .5) & ~hole, disc(1)))
    c, k = twice(rgb, m.astype(np.float32), nd.binary_erosion(m, disc(2)))
    return framed(c, edge(k, 1.6, 1.4))


def bead(rgb, a):
    m = nd.binary_fill_holes(nd.binary_closing(np.pad(a > .5, 6), disc(2)))[6:-6, 6:-6]
    m = biggest(nd.binary_opening(m, disc(2)))
    shine = m & nd.binary_dilation(a <= .6, FULL)
    inner = shine & nd.binary_erosion(m, disc(4))
    rgb = np.where(inner[..., None], np.array([252, 250, 250], np.float32), rgb)
    c, k = twice(rgb, m.astype(np.float32), nd.binary_erosion(m, disc(3)))
    return framed(c, edge(k, 1.5, 3.4))


def save(path, rgb, a):
    rgb = np.where((a > 0)[..., None], rgb, 0)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).round().astype('uint8'), 'RGBA')
    im.save(os.path.join(ROOT, path), optimize=True)


def way(n):
    b = os.path.basename(n)
    if b.startswith('charm-'): return lambda rgb, a: charm(rgb, a, SMALL.get(b[:-4], .42))
    if b.startswith('seal-'): return seal
    if b.startswith('star-'): return star
    if b.startswith('bead-flower-') and '08' not in b: return bead   # 08 is white, and most of it is gone
    if b == 'stamp-malta.png': return malta
    return None


if __name__ == '__main__':
    names = subprocess.run(['git', '-C', ROOT, 'ls-tree', '--name-only', FROM, A + 'st/', A + 'sm/', A], check=True, capture_output=True, text=True).stdout.split()
    want = sys.argv[1:]
    for p in names:
        fn = way(p)
        if not p.endswith('.png') or not fn or (want and not any(x in p for x in want)):
            continue
        out = fn(*original(p))
        if out is None:
            print('left as it is:', p)
            continue
        save(p, *out)
