"""Tidings — the photographs, cut out properly.

Run: python3 tools/textures/cutouts.py [name ...]   (needs Pillow, numpy, scipy, opencv)

The papers, envelopes and stickers came with a rough knock-out: scraps of their
old white background left on, holes punched where the thing itself was white, and
bits of the neighbouring sticker still attached. On a pale page it did not show.
This takes each picture as it first arrived (from the commit below, so that
running it twice is the same as running it once), finds the thing itself, and
gives it a clean soft edge.

Every picture keeps its exact size and the thing keeps its exact place in it:
the numbers in src/data.js were measured off them.
"""
import io
import os
import subprocess
import sys
import cv2
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
FIRST = 'd9619c6'
A = 'public/assets/'
CROSS = nd.generate_binary_structure(2, 1)
FULL = np.ones((3, 3), bool)


def original(path):
    raw = subprocess.run(['git', '-C', ROOT, 'show', f'{FIRST}:{path}'], check=True, capture_output=True).stdout
    a = np.asarray(Image.open(io.BytesIO(raw)).convert('RGBA')).astype(np.float32)
    return a[..., :3].copy(), a[..., 3] / 255


def disc(r):
    y, x = np.mgrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + .5


lum = lambda c: c @ np.array([.299, .587, .114], np.float32)
sat = lambda c: (c.max(-1) - c.min(-1)) / np.maximum(c.max(-1), 1)


def pieces(m, keep=1, least=0.0):
    """The biggest pieces of a mask; `least` is a share of the biggest."""
    lab, n = nd.label(m, FULL)
    if not n:
        return m
    size = nd.sum(m, lab, range(1, n + 1))
    order = np.argsort(size)[::-1]
    ok = [i + 1 for k, i in enumerate(order) if k < keep and size[i] >= least * size[order[0]]]
    return np.isin(lab, ok)


def outside(open_to):
    """What can be reached from the edge of the picture through `open_to`."""
    p = np.pad(open_to, 1, constant_values=True)
    lab, _ = nd.label(p, CROSS)
    return (lab == lab[0, 0])[1:-1, 1:-1]


def grow(m, r): return nd.binary_dilation(m, disc(r)) if r else m
def shrink(m, r): return nd.binary_erosion(m, disc(r), border_value=0) if r else m


def smooth(m, r):
    """Take off spurs and fill nicks smaller than r, without moving the edge."""
    p = np.pad(m, r * 2)
    p = nd.binary_closing(nd.binary_opening(p, disc(r)), disc(r))
    return p[r * 2:-r * 2, r * 2:-r * 2]


def mend(rgb, good):
    """Fill what is not `good` from what is around it."""
    hole = (~good).astype('uint8')
    bgr = np.clip(rgb, 0, 255).astype('uint8')
    return cv2.inpaint(bgr, hole, 4, cv2.INPAINT_TELEA).astype(np.float32)


def bleed(rgb, solid):
    """Carry the thing's own colour out past its edge, so no old background tints it."""
    i = nd.distance_transform_edt(~solid, return_distances=False, return_indices=True)
    out = rgb[tuple(i)]
    soft = np.stack([nd.gaussian_filter(out[..., k], 1.0) for k in range(3)], -1)
    return np.where(solid[..., None], rgb, soft)


def finish(rgb, mask, inset=1, soft=1.1):
    """The thing's colour carried to a smooth, half-transparent edge."""
    mask = shrink(np.pad(mask, 4), inset)
    a = nd.gaussian_filter(mask.astype(np.float32), soft)
    a = np.clip((a - .5) * 2.1 * soft + .5, 0, 1)[4:-4, 4:-4]
    core = shrink(np.pad(mask, 0), 1)[4:-4, 4:-4]
    return bleed(rgb, core), a


def write(path, rgb, a):
    rgb = np.where((a > 0)[..., None], rgb, 0)
    im = Image.fromarray(np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).round().astype('uint8'), 'RGBA')
    out = os.path.join(ROOT, path)
    im.save(out, **({'quality': 88, 'method': 6, 'alpha_quality': 100} if out.endswith('.webp') else {'optimize': True}))


def under(shadow, over_rgb, over_a, colour=(20, 14, 12)):
    """A thing laid over its own shadow, as one picture."""
    a = over_a + shadow * (1 - over_a)
    c = (over_rgb * over_a[..., None] + np.array(colour, np.float32) * (shadow * (1 - over_a))[..., None]) / np.maximum(a, 1e-4)[..., None]
    return c, a


# ——— the ones that need their own way ———

def kraft(rgb, a):
    m = (a > .5) & (sat(rgb) > .13)
    m = smooth(nd.binary_fill_holes(pieces(m)), 4)
    return finish(rgb, m, 2, 1.3)


def note(rgb, a):
    """The yellow note, and the shadow it threw on white made into a real one."""
    m = (a > .5) & (sat(rgb) > .27) & (lum(rgb) > 178)
    m = smooth(nd.binary_fill_holes(pieces(m)), 5)
    c, k = finish(rgb, m, 2, 1.3)
    s = np.where(a > .5, 1 - lum(rgb) / 252, 0)
    s = nd.gaussian_filter(np.where(m, 0, np.clip(s, 0, .75)), 1.6)
    y, x = np.mgrid[0:a.shape[0], 0:a.shape[1]]
    near = np.clip((np.minimum.reduce([x, y, a.shape[1] - 1 - x, a.shape[0] - 1 - y]) - 1) / 9, 0, 1)
    # light: on a dark wall a heavy one reads as a second, black piece of paper
    return under(s * near * .4, c, k, (52, 34, 6))


def spiral(rgb, a):
    """A pad on its board: the white box goes, the rings and the paper stay."""
    h, w = a.shape
    brown = pieces(nd.binary_closing((a > .5) & (sat(rgb) > .5) & (rgb[..., 0] > 60) & (lum(rgb) < 125), disc(2)))
    ys, xs = np.where(brown)
    x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
    board = np.zeros((h, w), 'uint8')
    r = 8
    cv2.rectangle(board, (x0 + r, y0), (x1 - r, y1), 1, -1)
    cv2.rectangle(board, (x0, y0 + r), (x1, y1 - r), 1, -1)
    for cx, cy in ((x0 + r, y0 + r), (x1 - r, y0 + r), (x0 + r, y1 - r), (x1 - r, y1 - r)):
        cv2.circle(board, (int(cx), int(cy)), r, 1, -1)
    board = board.astype(bool)
    left = np.zeros_like(board); left[y0:y1, :x0 + 2] = True
    wire = left & (a > .5) & (lum(rgb) < 178)
    wire = pieces(nd.binary_closing(wire, disc(1)), 60, .15)
    page = board & ~brown
    good = (a > .5) & board
    rgb = mend(rgb, good | ~board | wire)
    # the specks beside the rings and at the ends of the rules
    clean = np.stack([nd.median_filter(rgb[..., k], 3) for k in range(3)], -1)
    torn = grow(page & (a <= .5), 1) & page
    rgb = np.where(torn[..., None], clean, rgb)
    return finish(rgb, board | wire, 0, .8)


def book(tol):
    """A book photographed on white: everything white that the edge can reach is table."""
    def go(rgb, a):
        table = outside((rgb.min(-1) > tol))
        m = smooth(nd.binary_fill_holes(pieces(~table)), 4)
        return finish(rgb, m, 2, 1.2)
    return go


def openbook(rgb, a):
    """Cream pages on white, too alike to follow the edge exactly; but an open book is a plain shape."""
    m = pieces(nd.binary_opening(~outside(rgb.min(-1) > 249), disc(7)))
    pts = np.argwhere(m)[:, ::-1].astype(np.int32)
    m = cv2.fillConvexPoly(np.zeros(a.shape, 'uint8'), cv2.convexHull(pts), 1).astype(bool)
    return finish(rgb, m, 3, 1.2)


def redspiral(rgb, a):
    table = outside(lum(rgb) < 34)
    m = smooth(nd.binary_fill_holes(pieces(~table)), 3)
    return finish(rgb, m, 1, 1.0)


def burgundy(rgb, a):
    m = (rgb[..., 0] - rgb[..., 1] > 55) & (lum(rgb) < 120)
    m = smooth(nd.binary_fill_holes(pieces(nd.binary_closing(m, disc(4)))), 5)
    return finish(rgb, m, 1, 1.0)


def pinknote(rgb, a):
    """The card's corner had been eaten away. Its three straight edges say where it was."""
    solid = pieces(nd.binary_opening(a > .5, disc(2)))
    card = pieces(nd.binary_opening((a > .5) & (sat(rgb) < .1) & (lum(rgb) > 200), disc(5)))
    pts = np.argwhere(card)[:, ::-1].astype(np.int32)
    whole = np.zeros(a.shape, 'uint8')
    cv2.fillPoly(whole, [cv2.boxPoints(cv2.minAreaRect(pts)).astype(np.int32)], 1)
    whole = whole.astype(bool) & grow(cv2.fillConvexPoly(np.zeros(a.shape, 'uint8'), cv2.convexHull(pts), 1).astype(bool), 6)
    m = smooth(nd.binary_fill_holes(solid | whole), 4)
    good = (a > .98)
    torn = grow(whole & ~good, 3) & whole
    flat = mend(rgb, ~(torn & m) & good)
    grain = np.random.default_rng(4).normal(0, 1.1, a.shape)[..., None]
    rgb = np.where(torn[..., None], np.stack([nd.gaussian_filter(flat[..., k], 1.5) for k in range(3)], -1) + grain, flat)
    return finish(rgb, m, 2, 1.2)


def whitecard(rgb, a):
    """A strip of the table is still on its right, and along the top of the card."""
    m = a > .5
    m[:, 563:] = False
    grey = (lum(rgb) < 190) & (np.arange(a.shape[0])[:, None] < 124)
    m &= ~grow(grey & outside(grey | ~m), 1)
    m = smooth(nd.binary_fill_holes(pieces(m)), 3)
    return finish(rgb, m, 1, 1.0)


def charm(tint=.2, bridge=5):
    return lambda rgb, a: diecut(rgb, a, tint, bridge)


def diecut(rgb, a, tint, bridge):
    """A die-cut sticker: only itself, its white insides given back, and no paper round it."""
    colour = (a > .5) & ((sat(rgb) > tint) | (lum(rgb) < 150))
    lab, n = nd.label(nd.binary_closing(np.pad(colour, 6), disc(3))[6:-6, 6:-6], FULL)
    size = nd.sum(colour, lab, range(1, n + 1))
    m = lab == 1 + int(np.argmax(size))
    p = np.pad(m, 20)
    p = nd.binary_fill_holes(nd.binary_closing(p, disc(bridge)))
    m = nd.binary_opening(p, disc(4))[20:-20, 20:-20]
    m = pieces(m)
    lost = m & (a <= .5)
    rgb = np.where(lost[..., None], np.array([254, 252, 244], np.float32), rgb)
    # single specks of dark left where the white was torn
    pale = nd.percentile_filter(lum(rgb), 50, 5)
    speck = m & grow(lost, 1) & (pale > 225)
    rgb = np.where(speck[..., None], np.array([254, 252, 244], np.float32), rgb)
    return finish(rgb, m, 1, .9)


def star(rgb, a):
    """Foil and folded stars: whole ones only, no cut-off corner of the next one along."""
    m = nd.binary_opening(np.pad(a > .5, 3), disc(1))[3:-3, 3:-3]
    lab, n = nd.label(m, FULL)
    size = nd.sum(m, lab, range(1, n + 1))
    m = np.isin(lab, [i + 1 for i in range(n) if size[i] > .62 * size.max()])
    p = np.pad(m, 8)
    m = nd.binary_fill_holes(nd.binary_closing(p, disc(3)))[8:-8, 8:-8]
    rgb = mend(rgb, ~(m & (a < .9)))
    return finish(rgb, m, 1, .9)


def foil(rgb, a):
    """Stars that touch: the paper showing between them goes too."""
    m = (a > .5) & ~((sat(rgb) < .42) & (lum(rgb) > 165))
    m = nd.binary_opening(np.pad(m, 3), disc(1))[3:-3, 3:-3]
    lab, n = nd.label(m, FULL)
    size = nd.sum(m, lab, range(1, n + 1))
    m = np.isin(lab, [i + 1 for i in range(n) if size[i] > .62 * size.max()])
    m = nd.binary_closing(np.pad(m, 4), disc(1))[4:-4, 4:-4]
    lab, n = nd.label(~m, CROSS)
    size = nd.sum(~m, lab, range(1, n + 1))
    m |= np.isin(lab, [i + 1 for i in range(n) if size[i] < 14])
    return finish(rgb, m, 1, .9)


def antique(rgb, a):
    """Only the pale reflection under it is wrong."""
    m = a > .5
    low = np.arange(a.shape[0])[:, None] > a.shape[0] * .86
    out = ~m
    for _ in range(16):
        out |= nd.binary_dilation(out, FULL) & low & ((sat(rgb) < .3) | ~m)
    m &= ~out
    m = np.where(low, smooth(m, 4), m)
    m = pieces(m, 8, .001)
    h = a.shape[0]
    foot = np.where(m.any(1))[0].max()
    wide = [y for y in range(int(h * .86), h) if m[y].sum() > .75 * m[int(h * .9)].sum()]
    m[max(wide) + 1:foot + 1] = False
    return finish(rgb, m, 0, .8)


def olympia(rgb, a):
    """The table can be seen through the frame under its keys, so it has to be clear there."""
    low = np.arange(a.shape[0])[:, None] > a.shape[0] * .7
    white = low & (rgb.min(-1) > 222) & (sat(rgb) < .06)
    lab, n = nd.label(nd.binary_opening(white, disc(1)), FULL)
    size = nd.sum(white, lab, range(1, n + 1))
    gap = grow(np.isin(lab, [i + 1 for i in range(n) if size[i] > 420]), 1) & (lum(rgb) > 150)
    m = (a > .5) & ~gap
    c, k = finish(rgb, m, 0, .8)
    return c, np.where(grow(gap, 3), k, a)


def seal(rgb, a):
    m = smooth(nd.binary_fill_holes(pieces(a > .5)), 3)
    h, w = a.shape
    # some were photographed right up to the edge of the picture: that side stays straight
    p = np.pad(m, 6, mode='edge')
    c, k = finish(np.pad(rgb, ((6, 6), (6, 6), (0, 0)), mode='edge'), p, 1, 1.0)
    return c[6:-6, 6:-6], k[6:-6, 6:-6]


def whitestar(rgb, a):
    """Half of the white star was thrown away with its background. It is refolded from the pale blue one."""
    c, k = star(*original(A + 'st/star-paper-14.png'))
    h, w = a.shape
    fit = lambda v: cv2.resize(v[:, ::-1].astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
    c, k = fit(c), fit(k)
    v = lum(c)
    lo, hi = np.percentile(v[k > .9], (2, 98))
    v = 196 + np.clip((v - lo) / (hi - lo), 0, 1) * 56
    return np.stack([v, v, v * .985], -1), k


def ink(rgb, a):
    """A rubber-stamp mark is ink and nothing else, so its paper becomes clear."""
    m = a > .4
    lab, n = nd.label(grow(m, 3), FULL)
    h, w = a.shape
    size = nd.sum(m, lab, range(1, n + 1))
    edge = set(np.unique(np.concatenate([lab[:, :2].ravel(), lab[:, -2:].ravel(), lab[:2].ravel()])))
    for i in range(1, n + 1):
        if i in edge and size[i - 1] < .3 * size.max():
            m &= lab != i
    v = lum(rgb)
    dark = np.percentile(v[m], 22)
    colour = np.median(rgb[m & (v <= dark + 2)], 0)
    k = np.clip((246 - v) / (246 - max(dark, 1)), 0, 1) * m
    return np.broadcast_to(colour, rgb.shape), np.clip(k * 1.05, 0, 1)


def nippon(rgb, a):
    """A round stamp with a scalloped white border; only the border's outline was left."""
    h, w = a.shape
    pic = pieces(nd.binary_opening(a > .5, disc(3)))
    ys, xs = np.where(a > .3)
    ring = (a > .3)
    ring[int(h * .94):] = False; ring[:int(h * .045)] = False
    ys, xs = np.where(ring)
    (cx, cy), r = cv2.minEnclosingCircle(np.stack([xs, ys], 1).astype(np.float32))
    r = min(r, w / 2 - 1)
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    n = 46
    t = np.arctan2(y - cy, x - cx); d = np.hypot(x - cx, y - cy)
    step = 2 * np.pi / n
    near = (np.round(t / step)) * step
    bite = np.hypot(x - cx - r * np.cos(near), y - cy - r * np.sin(near)) < r * step * .30
    m = (d < r) & ~bite
    whole = nd.binary_fill_holes(nd.binary_closing(np.pad(pic, 30), disc(24)))[30:-30, 30:-30]
    good = (a > .9) & pic
    inner = mend(rgb, ~(whole & ~good))
    inner = np.where((whole & ~good)[..., None], inner * .4 + np.array([250, 249, 240]) * .6, inner)
    soft = np.clip((nd.gaussian_filter(shrink(whole, 1).astype(np.float32), 1) - .5) * 2.4 + .5, 0, 1)[..., None]
    paper = np.array([250, 247, 238], np.float32) + np.random.default_rng(62).normal(0, 1.2, a.shape)[..., None]
    return finish(inner * soft + paper * (1 - soft), m, 0, .8)


def jelly(rgb, a):
    """Clear water between the tentacles instead of white card."""
    white = (rgb.min(-1) > 232) & (sat(rgb) < .07)
    lab, n = nd.label(nd.binary_opening(white, disc(1)), FULL)
    size = nd.sum(white, lab, range(1, n + 1))
    gap = grow(np.isin(lab, [i + 1 for i in range(n) if size[i] > 10]), 1)
    clear = np.clip((250 - rgb.min(-1)) / 60, 0, 1)
    k = np.where(grow(gap, 1), np.minimum(a, clear), a)
    k = np.where(pieces(k > .15, 40, .0005), k, 0)
    tint = (rgb - 255 * (1 - k[..., None])) / np.maximum(k, .12)[..., None]
    return np.where((k < 1)[..., None], np.clip(tint, 60, 255), rgb), k


def omont(rgb, a):
    white = (rgb.min(-1) > 236) & (sat(rgb) < .05)
    m = (a > .5) & ~outside((a <= .5) | white)
    m = pieces(nd.binary_opening(m, disc(2)))
    return finish(rgb, m, 1, .9)


def trim(depth, inset=1, soft=1.1, pale=205, r=3):
    """Something coloured: strip up to `depth` pixels of white fringe from outside in."""
    def go(rgb, a):
        m = nd.binary_fill_holes(pieces(nd.binary_opening(a > .5, disc(1))))
        fringe = (lum(rgb) > pale) & (sat(rgb) < .22)
        out = ~m
        for _ in range(depth):
            out |= nd.binary_dilation(out, FULL) & (fringe | ~m)
        # a photograph that runs to the very edge of its file has fringe there too
        m = smooth(nd.binary_fill_holes(pieces(m & ~out)), r)
        return finish(rgb, m, inset, soft)
    return go


def tidy(inset=1, soft=1.1, r=3):
    """Something pale: there is no fringe to find, only a ragged edge to smooth."""
    def go(rgb, a):
        m = smooth(nd.binary_fill_holes(pieces(a > .5)), r)
        rgb = mend(rgb, ~(m & (a < .6)))
        return finish(rgb, m, inset, soft)
    return go


def redolympia(rgb, a):
    """The paper arm is its own; the scrap floating beside it is not."""
    c, k = trim(3, 1, 1.0, 205, 2)(rgb, a)
    return c, k * pieces(k > .1)


def indexcard(rgb, a):
    """The punched holes are real ones; everything else is mended."""
    m = pieces(a > .5)
    lab, n = nd.label(~m, CROSS)
    size = nd.sum(~m, lab, range(1, n + 1))
    holes = np.isin(lab, [i + 1 for i in range(n) if 40 < size[i] < 900])
    whole = smooth(nd.binary_fill_holes(m), 2)
    rgb = mend(rgb, ~(whole & (a < .6) & ~holes))
    return finish(rgb, whole & ~holes, 1, .9)


JOBS = {
    'notebook-open.png': trim(5, 1, 1.0, 205, 2),
    'typewriter-olympia.png': redolympia,
    'paper/p-kraft-stack.png': kraft,
    'paper/p-note-yellow.png': note,
    'paper/p-index-card.png': indexcard,
    'paper/p-card-bow.png': tidy(2, 1.2),
    'paper/p-card-thankyou.png': trim(3),
    'diary/d-spiral-blue.png': spiral,
    'diary/d-green-blank.png': trim(3, 1, 1.0, 215, 1),
    'diary/d-clipboard.png': trim(2, 1, 1.0, 215, 1),
    'env/env-pink-note.png': pinknote,
    'env/env-pink-floral.png': trim(4),
    'env/env-red-card.png': trim(4),
    'env/env-red-note.png': tidy(1, .9),
    'env/env-cream-heart.png': tidy(2),
    'env/env-cream-mono.png': tidy(1),
    'env/env-cream-open.png': tidy(1),
    'env/env-white-card.png': whitecard,
    'sm/card-floral.png': trim(3),
    'sm/envelope-floral.png': trim(3),
    'sm/stamp-nippon.png': nippon,
    'sm/jellyfish.png': jelly,
    'tw/tw-omont.png': omont,
    'tw/tw-antique.png': antique,
    'tw/tw-olympia-black.png': olympia,
    'sm/seal-sun.png': seal,
    'sm/seal-flower.png': seal,
    'st/star-paper-04.png': whitestar,
}
# photographs that never had a cut edge at all: from → to
CUT = {
    'public/assets/diary/d-vintage-blank.jpg': ('public/assets/diary/d-vintage-blank.webp', book(246)),
    'public/assets/diary/d-red-spiral.jpg': ('public/assets/diary/d-red-spiral.webp', redspiral),
    'public/uploads/tidings/notebookview2.jpeg': ('public/uploads/tidings/notebookview2.webp', openbook),
    'public/assets/env/env-burgundy-gold.jpg': ('public/assets/env/env-burgundy-gold.webp', burgundy),
}
names = subprocess.run(['git', '-C', ROOT, 'ls-tree', '--name-only', FIRST, A + 'st/', A], check=True, capture_output=True, text=True).stdout.split()
for p in names:
    n = p[len(A):]
    b = os.path.basename(n)
    if n in JOBS or not b.endswith('.png'):
        continue
    if b.startswith('charm-'):
        JOBS[n] = {'charm-07.png': charm(.1), 'charm-19.png': charm(.12), 'charm-25.png': charm(.12), 'charm-24.png': charm(.2, 15)}.get(b, charm())
    elif b.startswith(('star-gold', 'star-foil')):
        JOBS[n] = foil
    elif b.startswith('star-'):
        JOBS[n] = star
    elif b.startswith('seal-'):
        JOBS[n] = seal
    elif b.startswith('mark-'):
        JOBS[n] = ink

if __name__ == '__main__':
    want = sys.argv[1:]
    jobs = [(A + n, A + n, f) for n, f in JOBS.items()] + [(p, q, f) for p, (q, f) in CUT.items()]
    for src, out, f in jobs:
        if want and not any(w in src for w in want):
            continue
        rgb, a = original(src)
        c, k = f(rgb, a)
        assert c.shape[:2] == k.shape == a.shape, src
        write(out, c, k)
    # the kraft postcard is cut from the middle of the top sheet, clear of the edges of the stack
    rgb, _ = original(A + 'paper/p-kraft-stack.png')
    card = Image.fromarray(np.clip(rgb[150:475, 62:562], 0, 255).astype('uint8')).resize((1000, 650), Image.LANCZOS)
    card.save(os.path.join(ROOT, A, 'paper/p-kraft-card.webp'), quality=86, method=6)
    print('done')
