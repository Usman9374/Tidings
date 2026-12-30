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


def grain(name, n=256):
    """Paper tooth, to lay over a flat colour."""
    v = wrapnoise(n, .8) * 7 + wrapnoise(n, 5) * 5
    a = np.zeros((n, n, 4))
    a[..., :3] = np.where(v[..., None] > 0, 255, 70)
    a[..., 3] = np.clip(np.abs(v), 0, 26)
    save(a, name, optimize=True)


grain('grain.png')

svg = {
    'bow.svg': '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 84"><g stroke="#160f0e" stroke-width="4" stroke-linejoin="round"><path fill="#6d1a24" d="M52 44 30 80l13-4 6 7 13-33zM68 44l22 36-13-4-6 7-13-33z"/><path fill="#a5323b" d="M57 34C44 14 22 2 10 8 1 13 3 54 14 60c11 5 32-8 43-20zM63 34c13-20 35-32 47-26 9 5 7 46-4 52-11 5-32-8-43-20z"/><rect x="48" y="24" width="24" height="25" rx="8" fill="#c4545a"/></g><path fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".3" d="M15 18c5-3 12-1 18 3M105 18c-4-2-8-2-12-1"/><path fill="none" stroke="#6d1a24" stroke-width="3.500" stroke-linecap="round" d="M46 33c-9-4-17-5-24-3M46 42c-8 2-14 5-19 8M74 33c9-4 17-5 24-3M74 42c8 2 14 5 19 8"/></svg>''',
}
for name, text in svg.items():
    open(os.path.join(OUT, name), 'w').write(text)
