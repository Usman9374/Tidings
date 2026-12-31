"""Painted backgrounds: the bottom of the sea, at night, in gouache.

Tidings' own paintings, every one of them worked out here from curves and noise.
Nothing is read from, or traced off, anybody else's picture. Each is painted
twice, once wide and once tall, with the middle kept quiet for a letter to lie on.

Run: python3 tools/textures/scenes.py [garden|reef|forest|side]
"""
import cv2
from kit import *

OUT = os.path.join(HOME, '..', 'scenes')


class Sheet:
    """A sheet of paper being painted on, back to front. Places on it are 0–1 across and down."""

    def __init__(self, w, h, seed):
        self.w, self.h = w, h
        self.r = np.random.default_rng(seed)
        self.a = np.zeros((h, w, 3))
        self.y, self.x = np.mgrid[0:h, 0:w].astype(np.float32)
        self.u = min(w, h * 1.25) / 1000          # how big a thing is drawn
        # how the brush was moving, and how dry it was
        self.long = noise(h, w, 4, self.r, (.9, 7)) * .3 + noise(h, w, 10, self.r, (.8, 4)) * .8
        self.tall = noise(h, w, 4, self.r, (7, .9)) * .3 + noise(h, w, 10, self.r, (4, .8)) * .8
        self.mott = noise(h, w, 44, self.r) * .8 + noise(h, w, 15, self.r) * .4
        self.wx = (noise(h, w, 9, self.r) * 2.3 + noise(h, w, 3, self.r) * .5).astype(np.float32) * self.u
        self.wy = (noise(h, w, 9, self.r) * 2.3 + noise(h, w, 3, self.r) * .5).astype(np.float32) * self.u

    def shape(self, draw, soft=.8, hand=1.0):
        """A mask drawn with PIL, its edge as unsteady as a hand's."""
        m = Image.new('L', (self.w, self.h), 0)
        draw(ImageDraw.Draw(m))
        m = np.asarray(m, np.float32) / 255
        m = cv2.remap(m, self.x + self.wx * hand, self.y + self.wy * hand, cv2.INTER_LINEAR)
        return cv2.GaussianBlur(m, (0, 0), max(.4, soft))

    def lay(self, mask, tones, shade, stroke='long', steps=4, rough=.16, fade=None, haze=0, edge=2.0):
        """Fill a mask with a few tones, the darkest where `shade` is 0 and the lightest where it is 1."""
        brush = {'long': self.long, 'tall': self.tall}[stroke]
        v = np.clip(shade + brush * rough * .55 + self.mott * rough * .5, 0, .999) * (len(tones) - 1)
        i = np.floor(v).astype(int); t = v - i
        t = np.clip((t - .5) * edge + .5 + brush * .1, 0, 1)      # paint goes on in patches, with short blends
        c = np.array([rgb(k) for k in tones])
        col = c[i] + (c[np.minimum(i + 1, len(tones) - 1)] - c[i]) * t[..., None]
        if haze:
            col = mix(col, np.broadcast_to(rgb(fade), col.shape), np.full(mask.shape, haze))
        self.a = over(self.a, col, mask)

    def glow(self, cx, cy, rx, ry, colour, k, power=2):
        d = np.hypot((self.x / self.w - cx) / rx, (self.y / self.h - cy) / ry)
        self.a = over(self.a, np.broadcast_to(rgb(colour), self.a.shape), k * np.exp(-d ** power))

    # — things —

    def water(self, tones, cx=.5, cy=.06, reach=1.15):
        d = np.hypot((self.x / self.w - cx) * 1.05, (self.y / self.h - cy)) / reach
        self.lay(np.ones((self.h, self.w)), tones, 1 - np.clip(d, 0, 1) ** .8, rough=.13, edge=1.15)

    def bloom(self, cx, cy, r, petals, turn, tones, k=.5, lean=.72):
        """The big soft flowers that hang in the water where clouds would be."""
        R = r * 1000 * self.u
        dx = self.x + self.wx * 1.6 - cx * self.w; dy = (self.y + self.wy * 1.6 - cy * self.h) / lean
        d = np.hypot(dx, dy); t = np.arctan2(dy, dx) + turn
        edge = R * (.56 + .44 * np.abs(np.cos(t * petals / 2)) ** .55)
        m = np.clip((edge - d) / (7 * self.u) + .5, 0, 1)
        ray = np.abs(np.cos(t * petals / 2)) ** 3
        self.lay(m * k, tones, np.clip(.22 + .72 * d / np.maximum(edge, 1) - .2 * ray, 0, 1), rough=.16, edge=1.4)
        eye = np.clip((R * .17 - d) / (5 * self.u) + .5, 0, 1)
        self.lay(eye * k, tones, np.full(m.shape, .9), rough=.3)

    def hill(self, base, bumps, tones, haze=0, fade=None, stroke='long', top=.8):
        X = np.linspace(0, 1, self.w)
        ridge = base + sum(a * np.sin(X * f * 6.283 + p) for a, f, p in bumps)
        ridge = ridge * self.h + self.wy[int(base * self.h) % self.h] * 1.6
        d = self.y - ridge[None, :]
        m = np.clip(d / 1.6 + .5, 0, 1)
        depth = np.clip(d / (self.h * .22), 0, 1)
        self.lay(m, tones, top - .75 * depth ** .7, stroke, haze=haze, fade=fade)
        return ridge

    def kelp(self, cx, foot, tall, wide, tones, sway=1.0, lean=0, haze=0, fade=None):
        n = 46; L = tall * self.h; W = wide * 1000 * self.u
        p = self.r.uniform(0, 6.28); left, right, mid = [], [], []
        for i in range(n + 1):
            t = i / n
            x = cx * self.w + lean * L * t * t + sway * W * 1.1 * np.sin(t * 5.2 + p) * t ** .6
            y = foot * self.h - L * t
            w = W * (.35 + .75 * np.sin(np.pi * min(1, t * .94 + .06)) ** .7) * (1 + .22 * np.sin(t * 34 + p)) * (1 - t ** 5)
            left.append((x - w * .5, y)); right.append((x + w * .5, y)); mid.append((x, y, w))
        m = self.shape(lambda d: d.polygon(left + right[::-1], fill=255))
        lit = self.shape(lambda d: d.polygon([(x - w * .5, y) for x, y, w in mid] + [(x - w * .02, y) for x, y, w in mid[::-1]], fill=255), 2)
        rib = self.shape(lambda d: d.line([(x, y) for x, y, w in mid], fill=255, width=max(1, round(W * .07))), .8)
        up = np.clip((foot * self.h - self.y) / L, 0, 1)
        self.lay(m, tones, np.clip(.14 + .42 * lit + .34 * up, 0, 1), 'tall', haze=haze, fade=fade)
        self.lay(m * rib * .55, tones, np.full(m.shape, .98), 'tall', haze=haze, fade=fade)

    def tubes(self, cx, foot, size, tones, count=4, haze=0, fade=None, mouth=None):
        """A clump of tube sponges."""
        for k in self.r.permutation(count):
            s = (k - (count - 1) / 2)
            H = size * 1000 * self.u * self.r.uniform(.62, 1.0) * (1 - .12 * abs(s)); W = size * 1000 * self.u * self.r.uniform(.2, .27)
            x0 = cx * self.w + s * W * .82; y0 = foot * self.h; lean = s * .13
            x1 = x0 + lean * H; y1 = y0 - H
            body = [(x0 - W * .36, y0), (x1 - W * .52, y1), (x1 + W * .52, y1), (x0 + W * .36, y0)]
            e = (x1 - W * .54, y1 - W * .23, x1 + W * .54, y1 + W * .23)
            m = self.shape(lambda d: (d.polygon(body, fill=255), d.ellipse(e, fill=255)))
            ax = x0 + (x1 - x0) * np.clip((y0 - self.y) / H, 0, 1)
            across = np.clip((self.x - ax) / W + .5, 0, 1)
            self.lay(m, tones, np.clip(.92 - .85 * np.abs(across - .3) ** .8, 0, 1), 'tall', haze=haze, fade=fade)
            i = (x1 - W * .36, y1 - W * .13, x1 + W * .36, y1 + W * .14)
            self.lay(self.shape(lambda d: d.ellipse(i, fill=255)), [mouth or tones[0], tones[0]], np.full(m.shape, .3), haze=haze, fade=fade)
            for _ in range(9):
                t = self.r.uniform(.1, .84); q = self.r.uniform(-.3, .3)
                px, py, pr = x0 + lean * H * t + q * W, y0 - H * t, W * self.r.uniform(.03, .065)
                self.lay(self.shape(lambda d: d.ellipse((px - pr, py - pr * 1.3, px + pr, py + pr * 1.3), fill=255), .5, .3) * .7, [tones[0], tones[1]], np.full(m.shape, .3), haze=haze, fade=fade)

    def fan(self, cx, foot, size, tones, lean=0, haze=0, fade=None, thick=1.0):
        """Branching coral."""
        lines = []
        def grow(x, y, a, L, w, n):
            x1, y1 = x + L * np.sin(a), y - L * np.cos(a)
            lines.append((x, y, x1, y1, w))
            if n:
                for s in ((-1, 1) if self.r.random() < .8 else (-1, 0, 1)):
                    grow(x1, y1, a + s * self.r.uniform(.24, .5) + self.r.normal() * .07, L * self.r.uniform(.72, .88), w * .74, n - 1)
        S = size * 1000 * self.u
        for k in (-1, 0, 1):
            grow(cx * self.w + k * S * .05, foot * self.h, lean + k * .42, S * .27, S * .072 * thick, 5)
        def draw(d, k=1, o=0):
            for x, y, x1, y1, w in lines:
                q = max(1, w * k)
                d.line((x + o * w, y, x1 + o * w, y1), fill=255, width=max(1, round(q)))
                d.ellipse((x1 + o * w - q / 2, y1 - q / 2, x1 + o * w + q / 2, y1 + q / 2), fill=255)
        m = self.shape(draw, .7, .7); lit = self.shape(lambda d: draw(d, .42, -.2), .8, .7)
        up = np.clip((foot * self.h - self.y) / S, 0, 1)
        self.lay(m, tones, np.clip(.1 + .5 * lit + .36 * up, 0, 1), 'tall', haze=haze, fade=fade)

    def dome(self, cx, foot, r, tones, tall=.8, dots=60, haze=0, fade=None):
        """A cushion of coral, or a boulder if it has no dots."""
        R = r * 1000 * self.u; X, Y = cx * self.w, foot * self.h
        dx = (self.x + self.wx * 1.5 - X) / R; dy = (self.y + self.wy * 1.5 - Y) / (R * tall)
        lump = 1 + .07 * np.sin(np.arctan2(dy, dx) * 7 + cx * 40) + .04 * np.sin(np.arctan2(dy, dx) * 13)
        d = np.hypot(dx, dy) / lump
        m = np.clip((1 - d) * R / 1.6, 0, 1) * (self.y < Y + R * .1)
        self.lay(m, tones, np.clip(.88 - .72 * np.hypot(dx + .34, dy + .62), 0, 1), haze=haze, fade=fade)
        for _ in range(dots):
            a, q = self.r.uniform(-np.pi, 0), self.r.uniform(.1, .92) ** .6
            x, y, s = X + np.cos(a) * q * R * .92, Y + np.sin(a) * q * R * tall * .92, R * self.r.uniform(.022, .045) * (1.15 - q * .5)
            self.spot(x, y, s, tones[-1] if np.sin(a) < -.35 and np.cos(a) < .45 else tones[1], .75)

    def spot(self, x, y, s, colour, k=1.0):
        p = int(s * 2 + 4); x0, y0 = int(x) - p, int(y) - p
        if x0 < 0 or y0 < 0 or x0 + 2 * p >= self.w or y0 + 2 * p >= self.h: return
        yy, xx = np.mgrid[0:2 * p, 0:2 * p]
        m = np.clip(s - np.hypot(xx - (x - x0), (yy - (y - y0)) * 1.1) + .5, 0, 1) * k
        b = self.a[y0:y0 + 2 * p, x0:x0 + 2 * p]
        self.a[y0:y0 + 2 * p, x0:x0 + 2 * p] = b * (1 - m[..., None]) + rgb(colour) * m[..., None]

    def sand(self, base, tones, lit=.5):
        """The floor: raked by the tide, brightest where the light comes down on it."""
        X = np.linspace(0, 1, self.w)
        ridge = (base + .012 * np.sin(X * 7 + 1) + .007 * np.sin(X * 17)) * self.h
        d = (self.y - ridge[None, :]) / (self.h * (1 - base))
        m = np.clip((self.y - ridge[None, :]) / 1.8 + .5, 0, 1)
        far = np.clip(d, .015, 1)
        rip = np.sin(15 * np.log(far + .16) * 2.1 + 2.2 * np.sin(self.x / self.w * 7 + d * 3) + self.mott * 1.3)
        pool = np.exp(-(((self.x / self.w - lit) / .42) ** 2) - ((d - .3) / .75) ** 2)
        self.lay(m, tones, np.clip(.16 + .62 * pool + .085 * rip * (1 - far * .4), 0, 1), rough=.12, edge=1.3)
        for _ in range(int(900 * self.w * self.h / 2.3e6)):
            x, y = self.r.uniform(0, self.w), self.r.uniform(base * 1.02, 1) * self.h
            self.spot(x, y, self.r.uniform(.5, 1.7) * self.u * (y / self.h), tones[self.r.choice([0, 0, 1, -1])], .6)

    def bubbles(self, cx, foot, count, colour, spread=.02, tall=.4):
        for i in range(count):
            t = i / count
            x = (cx + spread * np.sin(t * 9 + cx * 30) + self.r.normal() * spread * .4) * self.w; y = (foot - tall * t) * self.h
            s = self.r.uniform(3, 11) * self.u * (.6 + t * .7)
            ring = self.shape(lambda d: d.ellipse((x - s, y - s, x + s, y + s), outline=255, width=max(1, round(1.5 * self.u))), .6, .25)
            self.a = over(self.a, np.broadcast_to(rgb(colour), self.a.shape), ring * .7)
            self.spot(x - s * .36, y - s * .4, max(.8, s * .17), '#f3ead0', .85)

    def rays(self, colour, cx=.5, k=.12):
        a = np.arctan2(self.x / self.w - cx, self.y / self.h + .25)
        v = np.clip(np.sin(a * 23 + 1) * .5 + np.sin(a * 41 + 2) * .4 + np.sin(a * 11) * .4, 0, 1)
        v = cv2.GaussianBlur(v.astype(np.float32), (0, 0), 7 * self.u)
        self.a = over(self.a, np.broadcast_to(rgb(colour), self.a.shape), v * k * np.clip(1.1 - self.y / self.h * 1.5, 0, 1))

    def finish(self, name, q=78):
        """A dry brush over all of it, darker corners, and the tooth of the paper."""
        a = self.a.astype(np.float32)
        d = np.hypot((self.x / self.w - .5) / .78, (self.y / self.h - .46) / .82)
        a *= (1 - .42 * np.clip(d - .52, 0, 1))[..., None]
        a = cv2.bilateralFilter(a, 7, 16, 3)
        a += (self.long * 1.2 + noise(self.h, self.w, .8, self.r) * 2.0)[..., None]
        os.makedirs(OUT, exist_ok=True)
        p = os.path.join(OUT, name + '.webp')
        Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(p, quality=q, method=6)
        print(name, (self.w, self.h), os.path.getsize(p) // 1024, 'KB')


WIDE, TALL = (1920, 1200), (1000, 1700)
NIGHT = ['#0a1f29', '#0e2c38', '#123c48', '#1a525c', '#2a6d70']
HAZE = '#12404b'
KELP = ['#0d2a26', '#1a4237', '#2f5f45', '#588054', '#8ea763']
WINE = ['#3a1520', '#62222c', '#8f3638', '#bc5546', '#e08a65']
BRASS = ['#4a3118', '#7a5322', '#a97a32', '#d0a14c', '#ecc983']
PLUM = ['#23192f', '#3b2846', '#5a3d60', '#7f5a7c', '#ab8199']
ROCK = ['#0b1f27', '#14303a', '#21454c', '#386064', '#5a7f7c']
SAND = ['#2b3a3a', '#4c5a50', '#7b7a5f', '#ab9c72', '#d3bf8e']


def garden():
    for tag, (w, h) in (('wide', WIDE), ('tall', TALL)):
        t = tag == 'tall'; s = Sheet(w, h, 11)
        s.water(NIGHT)
        s.rays('#7fc0b0', .5, .13)
        G = ['#16494f', '#28676a', '#4a8a80', '#86ab86']
        for (x, y, r, n, a) in ([(.13, .2, .15, 5, .3), (.83, .13, .19, 6, .9), (.48, .09, .085, 5, 1.4), (.66, .33, .06, 5, .2), (.3, .37, .055, 6, .5)] if not t else [(.16, .09, .17, 5, .3), (.86, .17, .2, 6, .9), (.5, .27, .075, 5, 1.4), (.1, .36, .06, 6, .5)]):
            s.bloom(x, y, r, n, a, G, .46)
        s.hill(.64, [(.05, .8, .5), (.025, 2.1, 2), (.012, 5, 1)], ROCK, .62, HAZE)
        for x in ((.05, .11, .9, .955) if not t else (.05, .94)):
            s.kelp(x, .74, .4, .04, KELP, .7, 0, .55, HAZE)
        s.fan(.2, .73, .17, PLUM, .1, .42, HAZE); s.tubes(.79, .74, .13, PLUM, 3, .42, HAZE)
        s.hill(.735, [(.022, 1.3, 2.4), (.012, 3.1, .4)], ROCK, .3, HAZE)
        s.sand(.775 if not t else .8, SAND)
        if not t:
            s.kelp(.045, .93, .66, .062, KELP, 1, .05); s.kelp(.1, .9, .46, .05, KELP, 1, -.02)
            s.kelp(.955, .95, .72, .066, KELP, 1, -.05); s.kelp(.895, .9, .42, .046, KELP, 1, .03)
            s.fan(.165, .885, .21, WINE, .05); s.tubes(.845, .9, .17, BRASS, 4, mouth='#2a1a10')
            s.dome(.02, .985, .13, ROCK, .8, 0); s.dome(.1, .97, .075, WINE, .75, 70); s.dome(.985, 1.0, .14, ROCK, .8, 0); s.dome(.905, .975, .068, PLUM, .75, 60)
            s.bubbles(.235, .7, 9, '#9fd0c4'); s.bubbles(.765, .66, 7, '#9fd0c4')
        else:
            s.kelp(.06, .93, .5, .06, KELP, 1, .03); s.kelp(.95, .94, .56, .064, KELP, 1, -.03)
            s.fan(.17, .9, .2, WINE, .05); s.tubes(.83, .91, .17, BRASS, 3, mouth='#2a1a10')
            s.dome(.03, .97, .12, ROCK, .8, 0); s.dome(.96, .975, .13, ROCK, .8, 0); s.dome(.2, .955, .065, PLUM, .75, 50)
            s.bubbles(.2, .72, 8, '#9fd0c4', .03, .3)
        s.finish('garden-' + tag)


def reef():
    """Dusk over a reef: wine and plum, with the last of the light behind it."""
    D = ['#1a1424', '#2f1c33', '#512842', '#7f3e4a', '#b56a55']
    H = '#42243c'
    for tag, (w, h) in (('wide', WIDE), ('tall', TALL)):
        t = tag == 'tall'; s = Sheet(w, h, 23)
        s.water(D, .5, .5, .95)
        P = ['#4b2a44', '#7a4251', '#a9645d', '#d99a72']
        for (x, y, r, n, a) in ([(.2, .15, .17, 6, .2), (.78, .2, .14, 5, .8), (.55, .1, .07, 5, .1)] if not t else [(.8, .1, .18, 6, .2), (.15, .2, .13, 5, .8), (.55, .32, .06, 5, .1)]):
            s.bloom(x, y, r, n, a, P, .4)
        s.hill(.62, [(.06, .7, 2.5), (.03, 2.3, .6)], PLUM, .5, H)
        s.fan(.28, .72, .2, PLUM, 0, .35, H); s.fan(.72, .73, .16, PLUM, .1, .35, H)
        s.hill(.74, [(.02, 1.6, 1), (.01, 4, 2)], PLUM, .2, H)
        s.sand(.79, ['#2d1f2d', '#543743', '#855a55', '#b78366', '#deb181'])
        s.fan(.08, .92, .32, WINE, .1, thick=1.1); s.tubes(.92, .93, .22, BRASS, 5, mouth='#2a1a10'); s.kelp(.17 if not t else .03, .93, .4, .045, ['#1c1d26', '#2b3a35', '#4a5a42', '#7b7f50', '#aba466'])
        s.dome(.8, .95, .09, WINE, .75, 80); s.dome(.02, 1.0, .13, PLUM, .8, 60)
        s.bubbles(.7, .62, 8, '#e3b59a')
        s.finish('reef-' + tag)


def forest():
    """Kelp, all the way up, with green light coming down through it."""
    D = ['#0b1d1c', '#10302b', '#1c4a3c', '#377052', '#7ba06a']
    H = '#1a4a40'
    for tag, (w, h) in (('wide', WIDE), ('tall', TALL)):
        t = tag == 'tall'; s = Sheet(w, h, 37)
        s.water(D, .5, .1, 1.05); s.rays('#cfd98e', .5, .2)
        for i in range(11 if not t else 6):
            x = (i + .5) / (11 if not t else 6) + s.r.uniform(-.03, .03)
            if .32 < x < .68: continue
            s.kelp(x, .85, s.r.uniform(.7, .95), .042, KELP, .8, 0, .52, H)
        s.hill(.78, [(.02, 1.1, 1), (.01, 3.7, 2)], ROCK, .35, H)
        s.sand(.82, ['#1c2c26', '#38493a', '#646a49', '#94905d', '#c3b780'])
        for x, k in (((.03, 1.05), (.1, .8), (.175, .62), (.97, 1.1), (.9, .85), (.835, .6)) if not t else ((.04, .9), (.15, .6), (.96, .95), (.86, .62))):
            s.kelp(x, .96, k * .92, .06, KELP, 1, 0)
        s.dome(.06, .99, .1, ROCK, .8, 0); s.dome(.93, .995, .12, ROCK, .8, 0); s.dome(.2, .955, .055, BRASS, .75, 50); s.fan(.8, .93, .15, WINE)
        s.bubbles(.27, .8, 10, '#cfe0a8', .02, .5)
        s.finish('forest-' + tag)


def side():
    """The panel down the left of the app: a garden on the sea bed at the foot of it,
    and nothing but dark water higher up, where the menu is read."""
    w, h = 640, 2200
    s = Sheet(w, h, 58)
    s.u = 1.0                                   # drawn larger than its narrow sheet would have it
    s.water(['#071a22', '#0a232d', '#0e303b', '#15434d', '#1f5a60'], .5, .62, .62)
    G = ['#143f48', '#21585c', '#3a7470', '#6b9580']
    s.bloom(.2, .475, .15, 5, .3, G, .4); s.bloom(.86, .555, .17, 6, .9, G, .42)
    s.hill(.735, [(.014, .8, .5), (.007, 2.1, 2)], ROCK, .5, HAZE)
    s.fan(.7, .79, .24, PLUM, .1, .38, HAZE); s.kelp(.4, .8, .2, .04, KELP, .8, 0, .5, HAZE)
    s.hill(.79, [(.008, 1.3, 2.4), (.004, 3.1, .4)], ROCK, .28, HAZE)
    s.sand(.835, SAND, .55)
    s.kelp(.03, .955, .42, .075, KELP, 1, .05); s.kelp(.17, .95, .25, .055, KELP, 1, -.03)
    s.kelp(.985, .96, .36, .075, KELP, 1, -.05)
    s.fan(.33, .915, .3, WINE, .04, thick=1.1); s.tubes(.79, .925, .2, BRASS, 3, mouth='#2a1a10')
    s.dome(.02, .985, .16, ROCK, .8, 0); s.dome(.95, .99, .16, ROCK, .8, 0); s.dome(.6, .955, .07, PLUM, .75, 50)
    s.bubbles(.6, .78, 9, '#9fd0c4', .04, .2)
    s.finish('side', 80)


run(garden, reef, forest, side)
