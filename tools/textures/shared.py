"""Tidings — the cloth, paper and trimmings every page shares.

Run: python3 tools/textures/shared.py   (needs Pillow and numpy)
Everything is drawn from numbers here; nothing is read from any other picture.
"""
import os
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'assets', 'wall', 'shared')
os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(29)
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
save = lambda a, name, **k: Image.fromarray(np.clip(a, 0, 255).astype('uint8')).save(os.path.join(OUT, name), **k)


def wrapnoise(n, blur):
    """Noise that meets itself at the edges, so it tiles without a seam."""
    a = rng.normal(size=(n, n))
    f = np.fft.fft2(a)
    k = np.hypot(*np.meshgrid(np.fft.fftfreq(n), np.fft.fftfreq(n)))
    a = np.real(np.fft.ifft2(f * np.exp(-(k * blur * 4) ** 2)))
    return (a - a.mean()) / a.std()


def gingham(name, ground, ink, check=26):
    """Two sets of dyed threads crossing: pale, middling where one crosses, full where both do."""
    n = check * 2 * 2 * 2                       # two repeats, drawn at twice the size
    y, x = np.mgrid[0:n, 0:n]
    c = check * 2
    warp = ((x // c) % 2 == 0).astype(float)
    weft = ((y // c) % 2 == 0).astype(float)
    over = ((x // 2 + y // 2) % 2 == 0)          # which thread is on top, here
    dyed = np.where(over, warp, weft)
    mixed = 0.35 * dyed + 0.65 * (warp + weft) / 2
    g, i = rgb(ground), rgb(ink)
    a = g + (i - g) * mixed[..., None]
    thread = np.where(over, np.sin(x * np.pi / 2 + .6), np.sin(y * np.pi / 2 + .6)) * 2.2
    a += (thread + wrapnoise(n, 1.2) * 1.3 + wrapnoise(n, 14) * 1.1)[..., None]
    save(a, name, quality=88)


def dots(name, ground, ink, step=22, r=3.1):
    n = step * 2 * 2 * 2
    y, x = np.mgrid[0:n, 0:n] / 2.0
    d = np.minimum(np.hypot((x % (step * 2)) - step / 2, (y % (step * 2)) - step / 2),
                   np.hypot((x % (step * 2)) - step * 1.5, (y % (step * 2)) - step * 1.5))
    m = np.clip(r - d + .5, 0, 1)
    a = rgb(ground) + (rgb(ink) - rgb(ground)) * m[..., None]
    a += (wrapnoise(n, 1) * 1.1 + wrapnoise(n, 9) * 1.0)[..., None]
    save(a, name, quality=88)


def grain(name, n=256):
    """Paper tooth, to lay over a flat colour."""
    v = wrapnoise(n, .8) * 7 + wrapnoise(n, 5) * 5
    a = np.zeros((n, n, 4))
    a[..., :3] = np.where(v[..., None] > 0, 255, 70)
    a[..., 3] = np.clip(np.abs(v), 0, 26)
    save(a, name, optimize=True)


gingham('gingham-pink.webp', '#fff6f2', '#f5a9bf')
gingham('gingham-butter.webp', '#fffaf0', '#fbd98a')
gingham('gingham-sky.webp', '#f8fcfd', '#a9d9ea')
gingham('gingham-leaf.webp', '#fafcf3', '#bcdca0')
gingham('gingham-lilac.webp', '#fdf9ff', '#cdb9ec')
dots('dots-cream.webp', '#fff8ec', '#f6b9c8')
dots('dots-rasp.webp', '#c92f5c', '#e0668a')
grain('grain.png')

svg = {
    # crocheted edging: loops hung off a band, with eyelets you can see through
    'lace.svg': '''<svg xmlns="http://www.w3.org/2000/svg" width="44" height="30" viewBox="0 0 44 30"><path fill="#fffdf8" fill-rule="evenodd" d="M0 0h44v9c0 12-9.500 20-22 20S0 21 0 9zM22 9.500a5.200 5.200 0 1 0 0 10.400 5.200 5.200 0 0 0 0-10.400zM8.500 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm27 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM12.500 17a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zm19 0a1.700 1.700 0 1 0 0 3.400 1.700 1.700 0 0 0 0-3.400zM22 22.600a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3zM0 3.600a1.300 1.300 0 0 0 0 2.600zM44 3.600v2.600a1.300 1.300 0 0 1 0-2.600zM11 3.300a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600zm11 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600zm11 0a1.300 1.300 0 1 0 0 2.600 1.300 1.300 0 0 0 0-2.600z"/><path fill="none" stroke="#d99aa9" stroke-width="1.3" d="M0 9c0 12 9.500 19.500 22 19.500S44 21 44 9"/></svg>''',
    # a row of round scallops, as a mask
    'scallop.svg': '''<svg xmlns="http://www.w3.org/2000/svg" width="28" height="14" viewBox="0 0 28 14"><path d="M0 0h28a14 14 0 0 1-28 0z"/></svg>''',
    'airmail.svg': '''<svg xmlns="http://www.w3.org/2000/svg" width="64" height="10" viewBox="0 0 64 10"><path fill="#fffdf8" d="M0 0h64v10H0z"/><path fill="#d9365f" d="M4 0h16l-6 10H-2z"/><path fill="#3a94bd" d="M36 0h16l-6 10H30z"/></svg>''',
    'bow.svg': '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 84"><g stroke="#3b1226" stroke-width="4" stroke-linejoin="round"><path fill="#b0234f" d="M52 44 30 80l13-4 6 7 13-33zM68 44l22 36-13-4-6 7-13-33z"/><path fill="#ef6f93" d="M57 34C44 14 22 2 10 8 1 13 3 54 14 60c11 5 32-8 43-20zM63 34c13-20 35-32 47-26 9 5 7 46-4 52-11 5-32-8-43-20z"/><rect x="48" y="24" width="24" height="25" rx="8" fill="#f9a3ba"/></g><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".75" d="M15 18c5-3 12-1 18 3M105 18c-4-2-8-2-12-1"/><path fill="none" stroke="#b0234f" stroke-width="3.500" stroke-linecap="round" d="M46 33c-9-4-17-5-24-3M46 42c-8 2-14 5-19 8M74 33c9-4 17-5 24-3M74 42c8 2 14 5 19 8"/></svg>''',
}
for name, text in svg.items():
    open(os.path.join(OUT, name), 'w').write(text)
