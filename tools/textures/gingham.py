"""Board five: a gingham cloth with torn paper, glitter, sweets, beads and tin stars left on it."""
from kit import *

seed = lambda n: np.random.default_rng(n)


def cloth(n=960, stripe=48, t=4):
    rng = seed(3)
    y, x = np.mgrid[0:n, 0:n].astype(float)
    xw, yw = (x + noise(n, n, 5, rng) * .8) % n, (y + noise(n, n, 5, rng) * .8) % n
    i, j = (xw // t).astype(int), (yw // t).astype(int)
    pur, whi = rgb('#8c62b8'), rgb('#faf6fd')
    tone = 1 + rng.normal(size=(n // t + 1, 2)) * .035
    warp = np.where((xw // stripe % 2 == 1)[..., None], pur, whi) * tone[i, 0][..., None]
    weft = np.where((yw // stripe % 2 == 1)[..., None], pur, whi) * tone[j, 1][..., None]
    over_ = (i + j) % 2 == 0
    u = np.where(over_, xw % t, yw % t) / t - .5; v = np.where(over_, yw % t, xw % t) / t - .5
    a = np.where(over_[..., None], warp, weft) * (1.05 - .95 * u ** 2 - .75 * v ** 2)[..., None]
    a *= (1 + noise(n, n, 70, rng) * .035 + noise(n, n, 1, rng) * .03)[..., None]
    save(a, 'gingham/cloth.webp', 66)


def torn(w, h, rng, pad=16, rough=1.0):
    """The mask of a sheet torn on every side, and the paler fibre just inside the tear."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    d = np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) - pad
    d += (noise(h, w, 34, rng) * 7 + noise(h, w, 7, rng) * 2.2 + noise(h, w, 1.6, rng) * .9) * rough
    return np.clip(d + .5, 0, 1), np.clip(1 - (d - 3 - np.abs(noise(h, w, 11, rng)) * 3.4) / 1.5, 0, 1)


def papers():
    rng = seed(4)
    def sheet(name, w, h, c, specks=0, wash=.022, rough=1.0):
        m, f = torn(w, h, rng, rough=rough)
        a = np.ones((h, w, 3)) * rgb(c) * (1 + noise(h, w, 80, rng) * wash + noise(h, w, 1, rng) * .022)[..., None]
        if specks:
            s = np.clip(noise(h, w, 1.7, rng) - 2.6, 0, 1) + np.clip(noise(h, w, 4, rng) - 3.0, 0, 1) * .6
            a *= (1 - np.clip(s, 0, 1) * .5)[..., None]
        a = over(a, np.ones_like(a) * np.clip(rgb(c) * .5 + 140, 0, 255), f * .8)
        save(np.dstack([a, m * 255]), f'gingham/{name}.webp', 74)
    sheet('paper-plum', 720, 660, '#8a62a8', 1, .035)
    sheet('paper-lilac', 700, 620, '#d3b1ef')
    sheet('paper-pink', 520, 400, '#f7b8c4', 1, .025, .8)


def glitter(w=600, h=640):
    rng = seed(9)
    dens = np.clip(cloud(h, w, rng, 130) * .42 + 1.3 - 2.0 * np.hypot(np.mgrid[0:h, 0:w][1] / w - .5, np.mgrid[0:h, 0:w][0] / h - .5) ** 1.3, 0, 1.4)
    im = Image.new('RGBA', (w * 2, h * 2), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    cols = ['#d23bb0', '#8f1f86', '#f58fd6', '#fbd3f0', '#b42a9a', '#ffffff', '#6a1866', '#e85cc0', '#c79be6']
    pal = [tuple(int(v) for v in rgb(c)) for c in cols]
    for px, py, u, k, r in zip(rng.uniform(4, w - 4, 26000), rng.uniform(4, h - 4, 26000), rng.random(26000), rng.integers(0, 9, 26000), rng.gamma(5, .42, 26000)):
        if u < dens[int(py), int(px)] ** 2:
            a0 = u * 40; r = min(r, 4.2)
            d.polygon([(px * 2 + 2 * r * np.cos(a0 + i * 1.047), py * 2 + 2 * r * np.sin(a0 + i * 1.047)) for i in range(6)], fill=pal[k] + (255,))
    save(im.resize((w, h), Image.LANCZOS), 'gingham/glitter.webp', 72)


def relief(H, c0, c1, c2, rng, gloss=1.0, sugar=0.0, clear=.0, size=1.0):
    """Light a height map: c0 in the shade, c1 its own colour, c2 where light comes through."""
    gy, gx = np.gradient(H); nz = 1 / np.sqrt(1 + (gx * size) ** 2 + (gy * size) ** 2); nx, ny = -gx * size * nz, -gy * size * nz
    lit = np.clip(-nx * .45 - ny * .6 + nz * .62, 0, 1)
    thru = np.clip(nx * .5 + ny * .7 + (1 - nz) * .4, 0, 1)
    h, w = H.shape
    a = mix(np.ones((h, w, 3)) * rgb(c0), np.ones((h, w, 3)) * rgb(c1), np.clip(lit * 1.5, 0, 1))
    a = mix(a, np.ones((h, w, 3)) * rgb(c2), np.clip(thru * 1.1, 0, 1) * .85)
    spec = np.clip(-nx * .42 - ny * .6 + nz * .68, 0, 1) ** 46 * gloss
    a = a + (spec * 235)[..., None]
    if sugar: a = a + ((np.clip(noise(h, w, .8, rng) - .8, 0, 2) * 60 - np.clip(-noise(h, w, .8, rng) - 1, 0, 2) * 22) * sugar)[..., None]
    return a


def shadowed(a, m, dx, dy, blur, colour, k):
    s = np.asarray(Image.fromarray((np.roll(m, (dy, dx), (0, 1)) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(blur)), float) / 255 * k
    al = m + s * (1 - m)
    c = (a * m[..., None] + rgb(colour) * (s * (1 - m))[..., None]) / np.maximum(al, 1e-3)[..., None]
    return np.dstack([np.clip(c, 0, 255), al * 255])


def sweets():
    rng = seed(16)
    S = 2; w, h = 190 * S, 250 * S
    y, x = np.mgrid[0:h, 0:w] / S
    parts = [(95, 58, 37, 34), (66, 27, 15, 15), (123, 27, 15, 15), (95, 70, 17, 13), (95, 128, 42, 48), (52, 108, 19, 22), (139, 108, 19, 22), (62, 180, 27, 30), (129, 180, 27, 30), (95, 160, 38, 34)]
    H = np.zeros((h, w)); body = np.zeros((h, w))
    for cx, cy, rx, ry in parts:
        q = 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2
        H += np.exp(7 * np.sqrt(np.clip(q, 0, 1)) * min(rx, ry) / 34) - 1; body = np.maximum(body, q)
    H = np.log1p(H) / 7 * 34
    H = soften(H, 2.6 * S)
    m = np.clip(np.asarray(Image.fromarray((np.clip(body * 9, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.6 * S)), float) / 255 * 4 - 1.3, 0, 1)
    for name, c in {'gold': ('#b9681a', '#e9a640', '#ffd98c'), 'grape': ('#3f2c93', '#7a63d2', '#c9a4f2')}.items():
        a = relief(H * S, *c, rng, 1.0, size=.9)
        im = Image.fromarray(np.clip(shadowed(a, m, 5 * S, 9 * S, 5 * S, c[0], .5), 0, 255).astype('uint8')).resize((w // S, h // S), Image.LANCZOS)
        save(im, f'gingham/bear-{name}.webp', 84)
    w, h = 130 * S, 120 * S
    y, x = np.mgrid[0:h, 0:w] / S
    X, Y = (x - 62) / 42, (56 - y) / 40
    f = np.full((h, w), -1.0)
    for k in np.linspace(.03, 1, 26): f = np.where(((X / k) ** 2 + (Y / k) ** 2 - 1) ** 3 - (X / k) ** 2 * (Y / k) ** 3 <= 0, np.maximum(f, 1 - k), f)
    H = soften(np.sqrt(np.clip(1 - (1 - np.clip(f, 0, 1)) ** 2, 0, 1)) * 24, 3.4 * S)
    m = np.clip(np.asarray(Image.fromarray(((f >= 0) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(2.4 * S)), float) / 255 * 4 - 1.2, 0, 1)
    for name, c in {'pink': ('#d0368c', '#f77cc0', '#ffc0e4'), 'peach': ('#ef9a4e', '#ffc98d', '#ffd0dc')}.items():
        a = relief(H * S, *c, rng, .35, .9, size=.8)
        save(Image.fromarray(np.clip(shadowed(a, m, 5 * S, 8 * S, 3 * S, '#b04a78', .6), 0, 255).astype('uint8')).resize((w // S, h // S), Image.LANCZOS), f'gingham/sweet-{name}.webp', 84)


def beads():
    rng = seed(18); n = 116
    y, x = np.mgrid[0:n, 0:n].astype(float)
    r = 17; q = np.hypot(np.maximum(np.abs(x - 54) - (45 - r), 0), np.maximum(np.abs(y - 52) - (45 - r), 0)) - r
    m = np.clip(.5 - q, 0, 1); H = np.clip(-q / 9, 0, 1) ** .6 * 7
    for name, c in {'pink': ('#d9457f', '#f089b1', '#fbd0e0'), 'blue': ('#3f7fc9', '#7db2ea', '#cfe4fa'), 'lilac': ('#a77cb6', '#cfaedd', '#f1dff5'), 'orange': ('#e2822d', '#f8ae5c', '#fbc7b6')}.items():
        a = relief(H, *c, rng, .7, size=.8)
        swirl = np.clip(cloud(n, n, rng, 34) * .5 + .3, 0, 1)
        a = over(a, np.ones((n, n, 3)) * rgb(c[2]), swirl * .6)
        a = over(a, np.ones((n, n, 3)) * 255, np.clip(1 - np.abs(y - 19) / 6, 0, 1) * (np.abs(x - 54) < 35) * .6)
        a = over(a, np.ones((n, n, 3)) * rgb(c[0]), np.clip(1 - np.abs(y - 27) / 2, 0, 1) * (np.abs(x - 54) < 40) * .5)
        save(shadowed(a, m, 3, 6, 4, '#40206a', .55), f'gingham/bead-{name}.webp', 84)


def stars():
    rng = seed(20); S = 3; n = 110 * S
    for name, tilt, c in (('a', .1, (176, 214, 238)), ('b', .75, (150, 200, 240)), ('c', -.35, (44, 96, 190))):
        def poly(R, ox=0, oy=0): return [(n / 2 + ox + (R if i % 2 == 0 else R * .47) * S * np.cos(tilt + i * np.pi / 5 - np.pi / 2), n / 2 + oy + (R if i % 2 == 0 else R * .47) * S * np.sin(tilt + i * np.pi / 5 - np.pi / 2)) for i in range(10)]
        side = Image.new('L', (n, n), 0); [ImageDraw.Draw(side).polygon(poly(41, k * .5, k), fill=255) for k in range(0, 5 * S)]
        top = Image.new('L', (n, n), 0); ImageDraw.Draw(top).polygon(poly(41), fill=255)
        s, t = (np.asarray(k.filter(ImageFilter.GaussianBlur(S * .9)), float) / 255 for k in (side, top)); s, t = np.clip(s * 3 - 1, 0, 1), np.clip(t * 3 - 1, 0, 1)
        y, x = np.mgrid[0:n, 0:n] / n
        v = np.interp((x * .5 + y * .9 - .45 + noise(n, n, 40, rng) * .07) * 1.5, (0, .45, 1), c[::-1]) + noise(n, n, 5, rng, (1, .08)) * 7
        a = np.ones((n, n, 3)) * 118; a = over(a, v[..., None] * np.array([1, .995, 1.02]), t)
        rim = np.clip(t - np.roll(t, (2 * S // 2, 2 * S // 2), (0, 1)), 0, 1); a = over(a, np.ones_like(a) * 252, rim * .8)
        save(Image.fromarray(np.clip(shadowed(a, s, 2 * S, 4 * S, 3 * S, '#3a2358', .5), 0, 255).astype('uint8')).resize((110, 110), Image.LANCZOS), f'gingham/tin-{name}.webp', 84)


def heart(w=300, h=300):
    """A heart cut out of pink paper, crumpled, and flattened again."""
    rng = seed(23)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    px, py = rng.uniform(0, w, 46), rng.uniform(0, h, 46); gx, gy, tone = rng.normal(size=46) * .009, rng.normal(size=46) * .009, rng.normal(size=46) * .2
    d = np.stack([np.hypot(x + noise(h, w, 9, rng) * 2 - a, y - b) for a, b in zip(px, py)]); o = np.argsort(d, 0)[:2]
    d1, d2 = np.take_along_axis(d, o, 0); k = o[0]
    f = tone[k] + (x - px[k]) * gx[k] + (y - py[k]) * gy[k] + .55 * np.exp(-((d2 - d1) / 1.6) ** 2) - .25 * np.exp(-((d2 - d1 - 3) / 2.4) ** 2)
    X, Y = (x - 146) / 104 + noise(h, w, 16, rng) * .02, (150 - y) / 104 + noise(h, w, 16, rng) * .02
    m = np.clip(-((X ** 2 + Y ** 2 - 1) ** 3 - X ** 2 * Y ** 3) * 26 + .5, 0, 1)
    a = np.ones((h, w, 3)) * rgb('#f7a9b9') * (1 + soften(f, 1.1) * .1 + noise(h, w, 1, rng) * .02)[..., None]
    save(shadowed(a, m, 4, 9, 6, '#5a2a5e', .5), 'gingham/heart.webp', 80)


def drawn():
    W, H = 900, 330
    holes = ''.join(f'<path d="M{x} -2v13a8.500 8.500 0 1 0 11 0v-13z"/>' for x in range(26, W, 37))
    rules = ''.join(f'<path d="M{x} 40V{H}"/>' for x in range(30, W, 27))
    write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs><mask id="m"><rect width="{W}" height="{H}" fill="#fff"/><g fill="#000">{holes}</g></mask></defs><g mask="url(#m)"><rect width="{W}" height="{H}" fill="#dcbbe3"/><g stroke="#b98ac6" stroke-width="1.800">{rules}</g><path d="M0 96H{W}" stroke="#a874ba" stroke-width="2.200"/></g></svg>', 'gingham/lined.svg')
    write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 88"><defs><linearGradient id="g" x1="0" x2="1"><stop offset="0" stop-color="#d8b3dd"/><stop offset=".5" stop-color="#a97bb5"/><stop offset="1" stop-color="#8a5c99"/></linearGradient><filter id="s" x="-40%" y="-20%" width="190%" height="150%"><feDropShadow dx="2.500" dy="3.500" stdDeviation="1.600" flood-color="#3a1f52" flood-opacity=".5"/></filter></defs><path d="M14 26v40a8.500 8.500 0 0 0 17 0V20a12.500 12.500 0 0 0-25 0v46a0 0 0 0 0 0 0" fill="none" stroke="url(#g)" stroke-width="4.200" stroke-linecap="round" filter="url(#s)"/></svg>', 'gingham/clip.svg')
    bite = ''.join(f'a9 9 0 0 0 {-18} 0' for _ in range(9))
    write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 130"><path d="M10 0L190 14 172 108{bite}Z" fill="#f5eeda"/><path d="M10 0L190 14 188 24 9 9Z" fill="#fff" opacity=".6"/></svg>', 'gingham/scrap.svg')
    z = 'M0 34' + ''.join(f'L{x + 9} 14L{x + 18} 34' for x in range(0, 72, 18))
    write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 34" width="72" height="34"><path d="{z}Z" fill="#000"/></svg>', 'shared/pinked.svg')
    write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 60" width="72" height="60"><defs><filter id="b" x="0" width="1" y="-.3" height="1.6"><feGaussianBlur stdDeviation="2 4"/></filter></defs><path d="{z.replace("M0 34", "M-20 34H0")}H92V60H-20Z" fill="#200a3c" opacity=".6" filter="url(#b)"/></svg>', 'shared/pinked-shade.svg')
    write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 70 62" width="70" height="62"><path d="M0 0H31V24A15 15 0 1 0 39 24V0H70V62H0Z" fill="#000"/></svg>', 'shared/spiral.svg')


run(cloth, papers, glitter, sweets, beads, stars, heart, drawn)
