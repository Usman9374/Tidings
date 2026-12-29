"""Board one: the cork, what is pinned to it, and four small scenes."""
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


def scenes(n=480):
    y, x = np.mgrid[0:n, 0:n] / n
    puff = lambda cut, k=2.2, f=90: 1 / (1 + np.exp(-(cloud(n, n, rng, f) - cut) * k * 2))
    white = np.ones((n, n, 3))
    # a wide blue day over some hills
    a = mix(rgb('#0d6ea6') * white, rgb('#4fb4d6') * white, y)
    m = puff(.1, 3) * np.clip((y - .3) * 4, 0, 1)
    a = over(a, mix(rgb('#c4cbd0') * white, rgb('#fbfaf5') * white, np.clip(.6 + cloud(n, n, rng, 40) * .4, 0, 1)), m)
    for h, amp, c1, c2 in ((.8, .03, '#a9bf6a', '#7fa04b'), (.88, .025, '#8cae52', '#5f8a37')):
        e = h + amp * np.sin(x * 7 + h * 30) + .012 * np.sin(x * 17)
        a = over(a, mix(rgb(c1) * white, rgb(c2) * white, np.clip((y - e) * 6, 0, 1)) + (noise(n, n, 1.2, rng) * 7)[..., None], np.clip((y - e) * n / 2, 0, 1))
    save(a, 'cork/scene-day.webp', 80)
    # lilac evening, all cloud
    a = mix(rgb('#9a78d8') * white, rgb('#d3b9f2') * white, np.clip(y * 1.1, 0, 1))
    a = over(a, rgb('#f3e6fb') * white, puff(.25, 2.4) * .92)
    a = over(a, rgb('#ffd9ec') * white, puff(.9, 3, 50) * .6)
    save(a, 'cork/scene-lilac.webp', 80)
    # sweet-shop pink: stripes, dots and drips
    a = np.where((((x + y) * 9) % 1 < .5)[..., None], rgb('#fbd3dd'), rgb('#fde6ea')) * 1.0
    drip = .16 + .05 * np.sin(x * 21) + .035 * np.sin(x * 9 + 1)
    a = over(a, rgb('#f58fb0') * white, np.clip((drip - y) * n / 2, 0, 1))
    a = over(a, rgb('#ffc6d6') * white, np.clip((drip - .035 - y) * n / 2, 0, 1) * .55)
    floor = .84 + .02 * np.sin(x * 15)
    a = over(a, rgb('#a9dccd') * white, np.clip((y - floor) * n / 2, 0, 1))
    for _ in range(90):
        cx, cy, r, c = rng.uniform(0, 1), rng.uniform(0, 1), rng.uniform(.004, .009), ('#ffffff', '#e5355f', '#ffd866', '#8fd3ea')[rng.integers(4)]
        a = over(a, rgb(c) * white, np.clip((r - np.hypot(x - cx, y - cy)) * n, 0, 1))
    save(a, 'cork/scene-sweet.webp', 80)
    # last light over the sea wall
    a = mix(rgb('#6f78a8') * white, rgb('#f0c3b4') * white, np.clip(y * 1.35, 0, 1) ** 1.2)
    a = over(a, rgb('#fde4cf') * white, np.exp(-(np.hypot(x - .3, (y - .66) * 1.6) / .2) ** 2) * .9)
    sea = np.clip((y - .7) * n / 2, 0, 1)
    a = over(a, mix(rgb('#b59aa8') * white, rgb('#4e4a68') * white, np.clip((y - .7) * 3.4, 0, 1)) + (noise(n, n, 3, rng, (1, .16)) * 7)[..., None], sea)
    rock = .8 + .03 * noise(1, n, 14, rng) + .012 * noise(1, n, 4, rng)
    a = over(a, rgb('#2e2a3c') * white + (noise(n, n, 3, rng) * 9)[..., None], np.clip((y - rock) * n / 2, 0, 1))
    save(a, 'cork/scene-dusk.webp', 80)


def papers():
    h, w = 720, 800
    save(light(folds(h, w, rng, [(0, .46, 1, .44, 1), (.52, 0, .5, 1, .35), (.1, .2, .5, .1, .2), (.6, .8, 1, .72, .25)], .8), .11), 'shared/creases.webp', 60)
    save(crayon(330, 200, [[(40, 130), (22, 95), (52, 55), (120, 30), (200, 22), (275, 40), (312, 80), (300, 125), (240, 160), (150, 172), (75, 158), (38, 122), (44, 84)]], 10, '#f38fbe', rng), 'cork/oval.webp', 80)
    save(crayon(90, 100, [[(26, 8), (10, 30), (16, 56), (38, 58), (50, 40), (40, 34), (34, 52), (44, 76), (66, 80), (60, 66), (52, 74), (62, 88), (82, 94)]], 6.5, '#f06fae', rng), 'cork/curl.webp', 80)


def art():
    defs = lambda c: f'''<radialGradient id="h" cx=".38" cy=".3" r=".75"><stop offset="0" stop-color="{c[0]}"/><stop offset=".45" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></radialGradient><linearGradient id="n" x1="0" x2="1"><stop offset="0" stop-color="{c[2]}"/><stop offset=".55" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></linearGradient><radialGradient id="b" cx=".5" cy=".2" r=".85"><stop offset="0" stop-color="{c[2]}"/><stop offset=".6" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></radialGradient><filter id="s" x="-40%" y="-40%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>'''
    for name, c in {'red': ('#ff8d84', '#ee2f2c', '#a80f16'), 'green': ('#b8e07a', '#5fa52b', '#2c6410')}.items():
        write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 100"><defs>{defs(c)}</defs><ellipse cx="50" cy="78" rx="27" ry="14" fill="#3b1a10" opacity=".45" filter="url(#s)"/><ellipse cx="42" cy="66" rx="30" ry="27" fill="{c[2]}"/><ellipse cx="42" cy="63" rx="30" ry="26" fill="url(#b)"/><path d="M27 36c0 14-3 20-6 26 10 9 32 9 42-1-6-6-8-12-9-25z" fill="url(#n)"/><circle cx="37" cy="26" r="21.500" fill="{c[2]}"/><circle cx="37" cy="25" r="21" fill="url(#h)"/><ellipse cx="29" cy="16" rx="8" ry="5" fill="#fff" opacity=".6" transform="rotate(-32 29 16)"/><path d="M58 74c5-3 8-8 8-13" fill="none" stroke="#fff" stroke-width="2.500" stroke-linecap="round" opacity=".45"/></svg>''', f'shared/pin-push-{name}.svg')
    for name, c in {'red': ('#ff9d95', '#e02020', '#8e0d10'), 'blue': ('#cfe6fb', '#6fb1ea', '#2c6cae'), 'lime': ('#e2ffae', '#a2ea3c', '#549312'), 'pink': ('#ffc2e2', '#f061ac', '#a82470'), 'brass': ('#c9a183', '#8c5f43', '#4b2d1d')}.items():
        write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><defs><radialGradient id="g" cx=".36" cy=".3" r=".78"><stop offset="0" stop-color="{c[0]}"/><stop offset=".4" stop-color="{c[1]}"/><stop offset="1" stop-color="{c[2]}"/></radialGradient><filter id="s" x="-40%" y="-40%" width="190%" height="190%"><feGaussianBlur stdDeviation="3"/></filter></defs><ellipse cx="34" cy="38" rx="18" ry="16" fill="#2a1208" opacity=".5" filter="url(#s)"/><circle cx="28" cy="27" r="19" fill="url(#g)"/><ellipse cx="21" cy="19" rx="6.500" ry="4.500" fill="#fff" opacity=".85" transform="rotate(-35 21 19)"/></svg>''', f'shared/pin-ball-{name}.svg')
    # stickers: the shape, a fat white cut line round it, and a fold of light
    notes = {
        'pair': ('#6aa5d6', '<path d="M42 30l50-14v66"/><path d="M42 44l50-14"/><path d="M42 30v66"/>', '<ellipse cx="30" cy="97" rx="14" ry="11" transform="rotate(-18 30 97)"/><ellipse cx="80" cy="84" rx="14" ry="11" transform="rotate(-18 80 84)"/>', 13, '0 0 124 124'),
        'beam': ('#d9353b', '<path d="M42 26l54-10v68"/><path d="M42 42l54-10"/><path d="M42 26v72"/>', '<ellipse cx="30" cy="99" rx="14" ry="11" transform="rotate(-18 30 99)"/><ellipse cx="84" cy="86" rx="14" ry="11" transform="rotate(-18 84 86)"/>', 11, '0 0 124 124'),
        'one': ('#ecc61f', '<path d="M48 98V20c8 22 34 20 44 44"/>', '<ellipse cx="36" cy="100" rx="15" ry="13" transform="rotate(-18 36 100)"/>', 13, '0 0 116 130'),
        'clef': ('#5fb046', '<path d="M52 158c-14 8-28-4-20-16 5-8 16-4 14 5M47 162c14 2 20-10 18-22L48 40C45 22 54 10 62 14c8 5 4 24-6 36C42 66 24 78 26 98c2 18 24 24 40 16 16-9 14-32-2-34-14-2-24 12-16 24"/>', '', 10, '0 0 96 182'),
    }
    for name, (c, strokes, blobs, w, box) in notes.items():
        body = f'<g fill="none" stroke-linecap="round" stroke-linejoin="round">{strokes}</g>{blobs}'
        write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box}"><defs><linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset=".25" stop-color="#fff" stop-opacity="0"/><stop offset=".42" stop-color="#fff" stop-opacity=".34"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset=".78" stop-color="#000" stop-opacity=".1"/></linearGradient><filter id="s" x="-30%" y="-30%" width="170%" height="170%"><feDropShadow dx="2" dy="4" stdDeviation="2.600" flood-color="#2a1208" flood-opacity=".5"/></filter></defs><g filter="url(#s)" fill="#f2f0ec" stroke="#f2f0ec" stroke-width="{w + 14}" stroke-linejoin="round" stroke-linecap="round">{strokes.replace('<path', '<path fill="none"')}<g stroke-width="15">{blobs}</g></g><g stroke="{c}" stroke-width="{w}" fill="{c}">{strokes.replace('<path', '<path fill="none" stroke-linecap="butt" stroke-linejoin="miter"' if name in ('pair', 'beam') else '<path fill="none" stroke-linecap="round"')}<g stroke="none">{blobs}</g></g><rect width="100%" height="100%" fill="url(#l)" opacity=".0"/></svg>''', f'cork/note-{name}.svg')
    burst = lambda R, r, n, a0: ' '.join(f'{100 + (R if i % 2 == 0 else r) * np.cos(a0 + i * np.pi / n):.1f},{100 + (R if i % 2 == 0 else r) * np.sin(a0 + i * np.pi / n):.1f}' for i in range(n * 2))
    write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><defs><filter id="s" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="2" dy="4" stdDeviation="3" flood-color="#2a1208" flood-opacity=".5"/></filter></defs><polygon points="{burst(86, 30, 7, .3)}" fill="#f2f0ec" stroke="#f2f0ec" stroke-width="15" stroke-linejoin="round" filter="url(#s)"/><polygon points="{burst(80, 27, 7, .3)}" fill="#3f8fca"/></svg>''', 'cork/burst.svg')
    # records: a cut-out photograph of one, so it keeps its paper rim
    for name, a, b, label in (('black', '#1b1b1e', '#36363b', '#a33a44'), ('red', '#6e2f2f', '#8d4540', '#b64748')):
        rings = ''.join(f'<circle cx="250" cy="250" r="{r}" stroke-opacity="{.05 + .08 * (i % 4 == 0)}"/>' for i, r in enumerate(range(92, 232, 5)))
        write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 520"><defs><filter id="s" x="-10%" y="-10%" width="130%" height="130%"><feDropShadow dx="4" dy="8" stdDeviation="7" flood-color="#2a1208" flood-opacity=".5"/></filter><radialGradient id="g"><stop offset=".3" stop-color="{b}"/><stop offset="1" stop-color="{a}"/></radialGradient><linearGradient id="v" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#fff" stop-opacity="0"/><stop offset=".46" stop-color="#fff" stop-opacity=".16"/><stop offset=".54" stop-color="#fff" stop-opacity=".03"/><stop offset=".66" stop-color="#fff" stop-opacity=".11"/><stop offset=".8" stop-color="#fff" stop-opacity="0"/></linearGradient></defs><circle cx="250" cy="250" r="247" fill="#efeae6" filter="url(#s)"/><circle cx="250" cy="250" r="235" fill="url(#g)"/><g fill="none" stroke="#fff" stroke-width="1">{rings}</g><circle cx="250" cy="250" r="235" fill="url(#v)"/><circle cx="250" cy="250" r="84" fill="{label}"/><circle cx="250" cy="250" r="84" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="2"/><circle cx="250" cy="250" r="26" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="1.500"/><circle cx="250" cy="250" r="6.500" fill="#f4eee9"/></svg>''', f'cork/record-{name}.svg')
    # a cutting mat, worn, ruled in centimetres
    W, H = 460, 1080
    g = ''.join(f'<path d="M{x} 24V{H - 24}" stroke-width="{2.4 if (x - 24) % 206 == 0 else 1.3}"/>' for x in np.arange(24, W, 41.2).round(1)) + ''.join(f'<path d="M24 {y}H{W}" stroke-width="{2.4 if i % 5 == 0 else 1.3}"/>' for i, y in enumerate(np.arange(24, H - 20, 41.2).round(1)))
    nums = ''.join(f'<text x="34" y="{44 + i * 41.2:.0f}">{i}</text>' for i in range(1, 25))
    write(f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4e8c79"/><stop offset=".45" stop-color="#3a7c69"/><stop offset="1" stop-color="#2d5f58"/></linearGradient></defs><rect width="{W + 40}" height="{H}" rx="26" fill="url(#g)"/><g stroke="#8fe0c6" stroke-opacity=".62" fill="none">{g}</g><g fill="#a9ead3" fill-opacity=".75" font-family="monospace" font-size="17">{nums}</g><rect x="1.500" y="1.500" width="{W + 40}" height="{H - 3}" rx="25" fill="none" stroke="#1f4a41" stroke-opacity=".5" stroke-width="3"/></svg>''', 'cork/mat.svg')
    write('''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 40"><g fill="none" stroke="#e02a2a" stroke-width="5" stroke-linejoin="round"><path d="M9 14l7-5 4 8 8 3-6 6-3 9-7-5-8-2 4-7z" transform="rotate(14 16 22)"/><path d="M36 8l6-4 4 6 7 3-5 5-2 8-6-4-7-2 4-6z" transform="rotate(-8 44 14)"/></g></svg>''', 'cork/marks.svg')


run(cork, scenes, papers, art)
