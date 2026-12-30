"""Bookcloth and marbled endpaper: what the frame and the pages are covered in.

Both come off the inside of an old book rather than a tablecloth. Dark enough to
sit behind paper, with enough going on in them not to be flat.
"""
from scipy.ndimage import map_coordinates
from kit import *

rng = np.random.default_rng(1911)


def bookcloth(name, ground, n=512):
    """Woven cloth, sized and dyed: a slub here and there, and the dye never quite even."""
    y, x = np.mgrid[0:n, 0:n]
    c = rgb(ground)
    warp = np.sin(x * np.pi / 2) * .5 + noise(n, n, 1.0, rng, (.05, 1)) * .8
    weft = np.sin(y * np.pi / 2) * .5 + noise(n, n, 1.0, rng, (1, .05)) * .8
    top = (x // 2 + y // 2) % 2 == 0
    v = np.where(top, warp, weft) * 3.6 + noise(n, n, 40, rng) * 1.5 + noise(n, n, 9, rng) * .8
    save(c + v[..., None] * (c / c.mean()) ** .35, f'shared/cloth-{name}.webp', 93)


def marble(name, inks, vein, n=720, seed=3, comb=8):
    """Ink floated on size, drawn through with a comb, and taken off on paper. It repeats."""
    r = np.random.default_rng(seed)
    S = 2; N = n * S
    y, x = np.mgrid[0:N, 0:N].astype(float) / N
    tau = 2 * np.pi
    # the combs, last first: every one shifts whole turns, so the edges still meet
    for k, amp in ((comb, .040), (comb // 2, .055)):
        x = x + amp * np.sign(np.sin(tau * k * y)) * np.abs(np.sin(tau * k * y)) ** .7 + .008 * np.sin(tau * 3 * x + 1)
        y = y + amp * .8 * np.sin(tau * (k // 2) * x + 1.3)
    x = x + .03 * np.sin(tau * 2 * y + .4) + .018 * np.sin(tau * 3 * x + 2)
    field = noise(N, N, 46, r) + noise(N, N, 20, r) * .42
    v = map_coordinates(field, [(y % 1) * N, (x % 1) * N], order=1, mode='wrap')
    v = (v - v.min()) / (v.max() - v.min()) * 17
    band = np.floor(v).astype(int); t = v - band
    a = np.array([rgb(c) for c in inks])[band % len(inks)]
    grad = np.hypot(*np.gradient(v)) + 1e-6
    line = np.clip(1.5 - np.minimum(t, 1 - t) / grad / (1.0 * S), 0, 1)
    gold = (band % 3 == 0)
    a = over(a, np.broadcast_to(rgb(vein), a.shape), line * np.where(gold, .62, .0))
    a = a + (noise(N, N, 1.4, r) * 2 + noise(N, N, 70, r) * 2.2)[..., None]
    im = Image.fromarray(np.clip(a, 0, 255).astype('uint8')).resize((n, n), Image.LANCZOS)
    save(im, f'shared/marble-{name}.webp', 74)


def cloths():
    bookcloth('night', '#11282f')
    bookcloth('tide', '#12303a')
    bookcloth('plum', '#2a1f2f')
    bookcloth('umber', '#2c231d')
    bookcloth('kelp', '#1b2c23')
    bookcloth('ox', '#6b1f28')


def marbles():
    marble('night', ['#0b1d24', '#143640', '#0e262e', '#1b4650', '#0c2129', '#10303a'], '#b08a45', seed=5)
    marble('ox', ['#6a1a24', '#7e2430', '#581521', '#8d3039', '#611823', '#74202b'], '#d9a95a', seed=9)


run(cloths, marbles)
