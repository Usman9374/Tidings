"""Board four: two-colour botanical print, a photocopied licence, a scrawl, a dark print and a moth."""
from kit import *

seed = lambda n: np.random.default_rng(n)


def botanic(n=1000):
    rng = seed(5)
    y, x = np.mgrid[0:n, 0:n].astype(float)
    wx, wy = x + noise(n, n, 26, rng) * 9, y + noise(n, n, 26, rng) * 9
    m = np.zeros((n, n), bool); vein = np.zeros((n, n))
    for cx, cy, R, k, a0, p in ((180, 210, 250, 7, .2, .5), (650, 120, 210, 5, 1, .6), (840, 560, 260, 8, .5, .42), (380, 640, 235, 6, .1, .55), (120, 900, 200, 5, .8, .5), (640, 890, 190, 9, 0, .5)):
        dx = (wx - cx + n / 2) % n - n / 2; dy = (wy - cy + n / 2) % n - n / 2
        r = np.hypot(dx, dy); t = np.arctan2(dy, dx) + a0 + r * .0011
        petal = np.abs(np.cos(t * k / 2))
        m |= r < R * (.2 + .8 * petal ** p) * (1 + .1 * np.sin(t * 3))
        vein = np.maximum(vein, (np.abs(np.sin(t * k / 2)) < .035 + 5 / (r + 40)) * (r < R * .62) * (r > R * .16) * 1.0)
    for cx, cy, L, a, w in ((430, 330, 200, .7, 32), (980, 330, 170, 2.1, 28), (520, 430, 150, -.6, 26), (930, 830, 190, 1.2, 30), (330, 60, 150, 2.6, 26), (60, 560, 170, .3, 30)):
        dx = (wx - cx + n / 2) % n - n / 2; dy = (wy - cy + n / 2) % n - n / 2
        u = (dx * np.cos(a) + dy * np.sin(a)) / L; v = -dx * np.sin(a) + dy * np.cos(a)
        m |= np.abs(v) < w * np.clip(1 - u * u, 0, 1) ** .8
    m = np.asarray(Image.fromarray((m * (1 - vein) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.3)), float) / 255
    k = 2 * np.pi * 125 / n
    screen = (np.sin((x + y) * k / 1) * np.sin((x - y) * k / 1) + 1) / 2
    tone = np.clip(.42 + noise(n, n, 70, rng) * .16, .1, .8)
    dark = mix(np.ones((n, n, 3)) * rgb('#4b1c8c'), np.ones((n, n, 3)) * rgb('#a578d8'), np.clip((tone - screen) * 3.4 + .3, 0, 1))
    soft = np.clip((noise(n, n, 60, rng) - .75) * 1.5, 0, 1)
    pale = mix(np.ones((n, n, 3)) * rgb('#bd98e6'), np.ones((n, n, 3)) * rgb('#7b46bd'), np.clip((screen - .55) * 4, 0, 1) * soft * .8)
    a = mix(dark, pale, np.clip((m - .5) * 5 + .5, 0, 1)) + (rng.normal(size=(n, n)) * 13)[..., None]
    save(a, 'halftone/botanic.webp', 58)


def licence(w=1000, h=536):
    rng = seed(6)
    y, x = np.mgrid[0:h, 0:w].astype(float)
    a = .62; u, v = x * np.cos(a) - y * np.sin(a), x * np.sin(a) + y * np.cos(a)
    screen = (np.sin(u * .86) * np.sin(v * .86) + 1) / 2 + rng.normal(size=(h, w)) * .05
    tone = .87 + noise(h, w, 34, rng) * .075 + noise(h, w, 9, rng) * .035 - .1 * np.clip(1 - y / h * 3, 0, 1)
    ink = np.clip((screen - tone) * 7, 0, 1)
    grey = np.clip((screen - tone + .2) * 1.6, 0, .24)
    save(255 * (1 - np.maximum(ink * .95, grey))[..., None] * np.array([.965, .965, .965]) + (rng.normal(size=(h, w)) * 7)[..., None], 'halftone/licence.webp', 60)


def scrawl():
    """Written across it in fat crayon, dragged over something ribbed."""
    rng = seed(8)
    X, Y, w, h = 275, -8, 600, 486
    lines = [[(345, 218), (318, 262), (292, 325), (305, 375), (330, 430), (350, 462)], [(300, 395), (340, 366), (380, 326)], [(372, 380), (386, 405), (400, 428)], [(384, 400), (396, 380), (414, 368)], [(425, 345), (442, 372), (462, 398)], [(420, 290), (412, 274), (428, 262), (446, 270), (440, 290), (422, 294)], [(462, 336), (488, 322), (482, 300), (464, 306), (458, 338), (476, 366), (506, 360)], [(503, 316), (516, 340), (526, 362)], [(514, 338), (530, 312), (558, 318), (582, 345), (606, 360)], [(583, 140), (600, 190), (625, 250), (648, 302)], [(642, 292), (614, 262), (588, 270), (588, 300), (620, 314), (650, 306)], [(648, 112), (654, 170), (672, 226), (696, 270), (726, 288)], [(705, 160), (735, 192), (764, 214)], [(771, 150), (766, 215), (772, 300), (771, 380)], [(700, 4), (722, 36), (742, 62)], [(800, 4), (742, 56), (688, 108)], [(748, 78), (790, 86), (826, 112), (864, 110)], [(838, 46), (828, 100), (812, 154)]]
    S = 2; core = Image.new('L', (w * S, h * S), 0); d = ImageDraw.Draw(core)
    for q in lines:
        for i, (px, py) in enumerate(catmull(q)):
            r = 7.2 * S * (1 + .1 * np.sin(i * .13)); d.ellipse(((px - X) * S - r, (py - Y) * S - r, (px - X) * S + r, (py - Y) * S + r), fill=255)
    core = core.resize((w, h), Image.LANCZOS)
    c = np.asarray(core, float) / 255
    wide = np.asarray(core.filter(ImageFilter.GaussianBlur(4.6)), float) / 255
    y = np.mgrid[0:h, 0:w][0]
    rib = (np.sin(y * 2.05 + noise(h, w, 16, rng) * .7) + 1) / 2 + noise(h, w, 2.4, rng, (1, .15)) * .16
    a = np.maximum(np.clip(c * 1.5 - .1, 0, 1) * (1 - .3 * np.clip(noise(h, w, 1.2, rng) - 1.2, 0, 1)), np.clip((wide * 2.5 - rib) * 3, 0, 1) * (wide > .1))
    save(rgba(rgb('#e455bb'), a), 'halftone/scrawl.webp', 78)


def scene(w=900, h=708):
    """A desk after dark, printed in two inks: a curtain, a lamp, a map of nowhere pinned up behind."""
    rng = seed(12)
    y, x = np.mgrid[0:h, 0:w].astype(float); X, Y = x / w, y / h
    v = .36 + .3 * np.exp(-(((X - .3) / .34) ** 2 + ((Y - .46) / .4) ** 2)) + noise(h, w, 60, rng) * .04
    v += (X < .24) * (.09 * np.sin(X * 95 + noise(h, w, 50, rng) * .5) - .02)
    land = noise(h, w, 34, rng)
    onmap = (X > .56 + .05 * Y) * (Y < .66)
    v = np.where(onmap, .27 + .05 * (land > .2), v)
    v -= onmap * .16 * (np.abs(land - .2) < .05)
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for _ in range(11):
        px, py, a = rng.uniform(.6, 1) * w, rng.uniform(0, .6) * h, rng.uniform(0, 6.3); q = []
        for _ in range(26): q.append((px, py)); px += 17 * np.cos(a); py += 17 * np.sin(a); a += rng.normal() * .32
        d.line(q, fill=150, width=2)
    v -= onmap * np.asarray(m, float) / 255 * .22
    v -= .2 * (np.abs(X - (.575 + .05 * Y)) < .012) * (Y < .66)
    v += .3 * ((np.abs(X - .92 - .02 * Y) < .003) * (Y < .5))
    v -= .16 * np.clip((Y - .72 - .03 * X) * 30, 0, 1)
    v += np.clip(rng.normal(size=(h, w)) * .05, -.12, .12) - .12 * np.clip(np.hypot(X - .5, Y - .5) - .35, 0, 1) * 2
    for _ in range(34):
        px, py, L, a = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(4, 34), rng.normal() * .3 + 1.4
        t = np.abs((x - px) * np.sin(a) - (y - py) * np.cos(a)) < .7; v += .22 * t * (np.hypot(x - px, y - py) < L)
    v = np.clip(v, 0, 1)
    ink = np.stack([np.interp(v, (0, .3, .55, .8, 1), k) for k in ((34, 84, 142, 196, 232), (20, 38, 66, 118, 178), (44, 102, 146, 190, 222))], -1)
    ink = mix(ink, np.ones_like(ink) * rgb('#7a35b0'), .28 * np.clip(1.2 - np.hypot(X - .62, Y - .2) * 1.6, 0, 1))
    save(ink, 'halftone/scene.webp', 66)


def moth():
    rng = seed(14)
    w, h = 460, 470; S = 2
    im = Image.new('L', (w * S, h * S), 0); d = ImageDraw.Draw(im); cut = Image.new('L', (w * S, h * S), 0); e = ImageDraw.Draw(cut)
    cx, cy = 230, 200
    P = lambda q, s: [((cx + s * u) * S, (cy + v) * S) for u, v in q]
    fat = lambda q, r0, r1, s, dr=None: [(dr or d).ellipse((px * S - r * S, py * S - r * S, px * S + r * S, py * S + r * S), fill=255) for c in [catmull([(cx + s * u, cy + v) for u, v in q], .7)] for i, (px, py) in enumerate(c) for r in [r0 + (r1 - r0) * i / len(c)]]
    for s in (-1, 1):
        d.polygon(P(catmull([(4, -26), (60, -88), (138, -128), (196, -130), (206, -112), (176, -70), (168, -34), (132, -4), (78, 14), (10, 10), (4, -26)], 3), s), fill=255)
        d.polygon(P(catmull([(6, 0), (72, 14), (122, 22), (134, 56), (108, 92), (92, 132), (98, 196), (84, 238), (70, 214), (66, 160), (44, 104), (16, 60), (6, 0)], 3), s), fill=255)
        fat([(6, -62), (22, -98), (52, -126), (76, -128)], 3.2, 1.4, s)
        for i in range(12): fat([(14 + i * 5, -84 - i * 3.6), (10 + i * 5.4, -96 - i * 4)], 1.4, .8, s)
        fat([(8, 10), (44, 62), (30, 112), (48, 146)], 4, 1.6, s); fat([(6, -30), (54, -62), (92, -44)], 3.4, 1.4, s)
        for q, r in ((([(118, -76), (126, -84), (136, -78), (130, -68), (118, -76)]), 3), ([(88, 48), (98, 42), (104, 54), (94, 62), (88, 48)], 3)): fat(q, r, r, s, e)
        for q in ([(24, -30), (80, -62), (150, -104)], [(24, -16), (90, -34), (160, -56)], [(22, -2), (80, -6), (130, -18)], [(22, 20), (62, 44), (88, 92)], [(18, 28), (48, 70), (72, 130)]): fat(q, 1.0, 2.2, s, e)
    d.ellipse(((cx - 13) * S, (cy - 64) * S, (cx + 13) * S, (cy - 34) * S), fill=255); d.ellipse(((cx - 19) * S, (cy - 44) * S, (cx + 19) * S, (cy + 16) * S), fill=255); d.ellipse(((cx - 15) * S, (cy + 2) * S, (cx + 15) * S, (cy + 104) * S), fill=255)
    a = np.asarray(im.resize((w, h), Image.LANCZOS), float) / 255; c = np.asarray(cut.resize((w, h), Image.LANCZOS), float) / 255
    def moved(m, dx, dy, rough):
        y, x = np.mgrid[0:h, 0:w]
        return m[np.clip(y - dy + noise(h, w, 5, rng) * rough, 0, h - 1).astype(int), np.clip(x - dx + noise(h, w, 5, rng) * rough, 0, w - 1).astype(int)]
    g, p, k = moved(a, -9, 5, 1.3), moved(a, 6, -5, 1.3), moved(a * (1 - c), 0, 0, 1)
    out = np.zeros((h, w, 4)); out[..., :3] = rgb('#28e463'); al = g * .92
    for m, col, o in ((p, '#8c0f63', .95), (k, '#291158', 1)):
        t = m * o; out[..., :3] = out[..., :3] * (1 - t[..., None]) + rgb(col) * t[..., None]; al = np.maximum(al, t)
    out[..., :3] += (rng.normal(size=(h, w)) * 9)[..., None]; out[..., 3] = al * 255
    save(out, 'halftone/moth.webp', 80)


run(botanic, licence, scrawl, scene, moth)
