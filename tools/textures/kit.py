"""What the texture scripts share: noise that tiles, colour, crayon, saving."""
import os
import sys
from multiprocessing import get_context
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

HOME = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'assets', 'wall')
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def save(a, path, q=84):
    p = os.path.join(HOME, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im = a if isinstance(a, Image.Image) else Image.fromarray(np.clip(a, 0, 255).astype('uint8'))
    im.save(p, quality=q, method=6)
    print(path, im.size, os.path.getsize(p) // 1024, 'KB')


def write(text, path):
    p = os.path.join(HOME, path)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w').write(text)


def noise(h, w, blur, rng, stretch=(1, 1)):
    f = np.fft.fft2(rng.normal(size=(h, w)))
    fy, fx = np.meshgrid(np.fft.fftfreq(h) * stretch[0], np.fft.fftfreq(w) * stretch[1], indexing='ij')
    a = np.real(np.fft.ifft2(f * np.exp(-(np.hypot(fx, fy) * blur * 4) ** 2)))
    return (a - a.mean()) / a.std()


def cloud(h, w, rng, first=90, octaves=5):
    return sum(noise(h, w, first / 2 ** i, rng) * 0.55 ** i for i in range(octaves)) / 1.6


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def over(base, top, alpha):
    return base * (1 - alpha[..., None]) + top * alpha[..., None]


def rgba(colour, alpha):
    a = np.zeros(alpha.shape + (4,))
    a[..., :3] = colour
    a[..., 3] = np.clip(alpha, 0, 1) * 255
    return a


def folds(h, w, rng, lines, wrinkle=1.0):
    """Light falling across a sheet that has been folded: + is lit, - is in shade."""
    y, x = np.mgrid[0:h, 0:w].astype(float)
    a = noise(h, w, 60, rng) * .35 * wrinkle + noise(h, w, 26, rng) * .2 * wrinkle
    for (x0, y0, x1, y1, s) in lines:
        x0, x1, y0, y1 = x0 * w, x1 * w, y0 * h, y1 * h
        n = np.hypot(x1 - x0, y1 - y0)
        d = ((x - x0) * (y1 - y0) - (y - y0) * (x1 - x0)) / n
        d = d + noise(h, w, 9, rng) * 1.1
        a += s * (np.exp(-(d / 1.3) ** 2) * 2.6 - np.exp(-((d - 5) / 5) ** 2) * 1.0 + np.exp(-np.abs(d) / 60) * np.sign(d) * .45)
    return a


def light(a, strength):
    """A fold map as a see-through layer: white where it is lit, dark where it isn't."""
    out = np.zeros(a.shape + (4,))
    out[..., :3] = np.where(a[..., None] > 0, 255, 60)
    out[..., 3] = np.clip(np.abs(a) * strength, 0, 1) * 255
    return out


def crayon(w, h, paths, width, colour, rng, rough=.55):
    """Lines drawn hard with something waxy, on paper with a tooth."""
    S = 2
    m = Image.new('L', (w * S, h * S), 0)
    d = ImageDraw.Draw(m)
    for pts in paths:
        p = catmull(pts)
        for i, (x, y) in enumerate(p):
            r = width * S / 2 * (1 + .16 * np.sin(i * .21) + .12 * rng.normal())
            d.ellipse((x * S - r, y * S - r, x * S + r, y * S + r), fill=255)
    m = np.asarray(m.filter(ImageFilter.GaussianBlur(S)).resize((w, h), Image.LANCZOS), float) / 255
    tooth = noise(h, w, 1.1, rng) * .7 + noise(h, w, 2.6, rng, (1, .4)) * .6
    return rgba(rgb(colour), np.clip((m * 1.9 - rough) * 1.5 - np.clip(tooth, -.4, 3) * .42, 0, 1) * (m > .04))


def soften(a, r):
    fy, fx = np.meshgrid(np.fft.fftfreq(a.shape[0]), np.fft.fftfreq(a.shape[1]), indexing='ij')
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * r) ** 2 * (fx ** 2 + fy ** 2))))


def catmull(pts, step=1.2):
    p = [np.array(q, float) for q in pts]
    p = [2 * p[0] - p[1]] + p + [2 * p[-1] - p[-2]]
    out = []
    for i in range(1, len(p) - 2):
        n = max(2, int(np.linalg.norm(p[i + 1] - p[i]) / step))
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * ((2 * p[i]) + (-p[i - 1] + p[i + 1]) * t + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t * t + (-p[i - 1] + 3 * p[i] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    return out + [p[-2]]


def run(*parts):
    """Make the parts named on the command line, or all of them, each in its own process."""
    want = [f for f in parts if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]]
    if len(want) == 1:
        want[0]()
        return
    jobs = [get_context('fork').Process(target=f) for f in want]
    [j.start() for j in jobs]
    [j.join() for j in jobs]
