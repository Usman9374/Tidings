"""Board three: a crumpled backing sheet, and the edges where one board gives way to the next."""
from kit import *

rng = np.random.default_rng(31)


def crinkle():
    """Paper that has been screwed up and flattened: many small flat faces, each leaning its own way."""
    n = 560
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    wob = 3.5
    x2 = (x + noise(n, n, 20, rng) * wob).astype(np.float32); y2 = (y + noise(n, n, 20, rng) * wob).astype(np.float32)
    out = np.zeros((n, n))
    for cells, amp in ((7, .75), (26, .3)):
        p = rng.uniform(0, n, (cells, 2)); lean = rng.normal(size=(cells, 2)) / n; tone = rng.normal(size=cells) * .34
        d1 = np.full((n, n), 1e9, np.float32); d2 = d1.copy(); v = np.zeros((n, n))
        for (px, py), (lx, ly), t in zip(p, lean, tone):
            dx = (x2 - px + n / 2) % n - n / 2; dy = (y2 - py + n / 2) % n - n / 2
            d = np.hypot(dx, dy); near = d < d1
            d2 = np.where(near, d1, np.minimum(d2, d)); v = np.where(near, t + (dx * lx + dy * ly) * 1.5, v); d1 = np.where(near, d, d1)
        edge = d2 - d1
        out += amp * (v + 1.5 * np.exp(-(edge / 1.5) ** 2) - .8 * np.exp(-((edge - 5) / 4) ** 2))
    out += noise(n, n, 40, rng) * .3 + noise(n, n, 12, rng) * .1
    im = Image.fromarray(np.clip(light(out, .1), 0, 255).astype('uint8')).resize((1120, 1120), Image.BICUBIC)
    save(im, 'sticker/crinkle.webp', 62)


def gloss():
    """The white cracks and glare on a shiny label that has been creased."""
    w, h = 720, 400
    m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    for _ in range(9):
        x, y, a = rng.uniform(0, w), rng.uniform(0, h), rng.uniform(0, 6.3)
        for k in range(rng.integers(9, 26)):
            x1, y1 = x + 13 * np.cos(a), y + 13 * np.sin(a)
            d.line((x, y, x1, y1), fill=int(rng.uniform(110, 255)), width=int(rng.integers(1, 3)))
            if rng.random() < .35:
                b = a + rng.choice([-1, 1]) * rng.uniform(.6, 1.3); L = rng.uniform(8, 34)
                d.line((x1, y1, x1 + L * np.cos(b), y1 + L * np.sin(b)), fill=int(rng.uniform(70, 200)), width=1)
            x, y, a = x1, y1, a + rng.normal() * .38
    a = np.asarray(m.filter(ImageFilter.GaussianBlur(.7)), float) / 255
    a = np.maximum(a * .95, np.clip(cloud(h, w, rng, 70) - .35, 0, 1) * .55)
    save(rgba(np.array([255., 255, 255]), a), 'sticker/gloss.webp', 70)


def edge(name, above, fibre, depth=26, rough=1.0, shade=.4, W=1200):
    """A torn edge, W wide and repeating. `above` hangs over what is below, and shows its fibre where it tore."""
    x = np.arange(0, W + 1, 6)
    wave = lambda lo, hi, amp: sum(amp / (1 + (k - lo) * .22) * np.sin(2 * np.pi * k * x / W + rng.uniform(0, 6.3)) for k in range(lo, hi))
    a = 34 + (wave(2, 7, depth * .2) + wave(11, 42, 2.0 * rough) + wave(60, 95, .75 * rough))
    b = a + 7 + np.abs(wave(5, 24, 1.8 * rough)) + np.abs(wave(50, 90, .8 * rough))
    b[-1], a[-1] = b[0], a[0]
    path = lambda q: 'M0 0' + ''.join(f'L{i} {v:.1f}' for i, v in zip(x, q)) + f'L{W} 0Z'
    write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} 84" width="{W}" height="84"><defs><filter id="s" x="0" y="0" width="1" height="1.4"><feGaussianBlur stdDeviation="0 5"/></filter></defs><path d="{path(b + 7)}" fill="#2a0d1c" opacity="{shade}" filter="url(#s)"/><path d="{path(b)}" fill="{fibre}"/><path d="{path(a)}" fill="{above}"/></svg>''', f'shared/edge-{name}.svg')


def edges():
    edge('pink', '#f4ebe6', '#ffffff')
    edge('sheet', '#dedde3', '#ffffff', 30, 1.3, .6)


run(crinkle, gloss, edges)
