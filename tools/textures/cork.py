"""The cork the wall's letters are pinned to."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from kit import *

rng = np.random.default_rng(7)


def cork(n=1024):
    S = 2
    im = Image.new('RGB', (n * S, n * S), '#cfa273')
    d = ImageDraw.Draw(im)
    tins = [rgb(c) for c in ('#d9b186', '#cfa274', '#c4935f', '#dcb68b', '#b98652', '#d2a678', '#e2bd92', '#c99a69', '#aa7746')]
    for i in range(30000):
        x, y = rng.uniform(0, n * S, 2)
        L, W, a = rng.uniform(7, 17), rng.uniform(4, 9), rng.uniform(0, np.pi)
        c = tins[rng.choice(9, p=[.17, .17, .13, .13, .08, .14, .07, .08, .03])] + rng.normal(0, 4)
        t = np.sort(rng.uniform(0, 2 * np.pi, 6))
        k = rng.uniform(.75, 1.15, 6)
        px = L * np.cos(t) * k; py = W * np.sin(t) * k
        q = np.stack([x + px * np.cos(a) - py * np.sin(a), y + px * np.sin(a) + py * np.cos(a)], 1)
        near = lambda v: [0] + ([n * S] if v < 24 else []) + ([-n * S] if v > n * S - 24 else [])
        for ox in near(x):
            for oy in near(y):
                r = q + (ox, oy)
                d.polygon([tuple(v + 1.2) for v in r], fill=tuple(int(v) for v in np.clip(c * .84, 0, 255)))
                d.polygon([tuple(v) for v in r], fill=tuple(int(v) for v in np.clip(c, 0, 255)))
    a = np.asarray(im.resize((n, n), Image.LANCZOS), float)
    a += (noise(n, n, 1, rng) * 3 + noise(n, n, 40, rng) * 2.5)[..., None]
    save(a, 'cork/cork.webp', 70)


run(cork)
