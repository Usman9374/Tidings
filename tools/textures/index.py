"""List what is in the wall's art folder, with each file's size, in src/wall/assets.js. Run it after adding a file."""
import glob
import os
import re
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
WALL = os.path.join(HERE, '..', '..', 'public', 'assets', 'wall')
rows = []
for p in sorted(glob.glob(os.path.join(WALL, '*', '*'))):
    if p.endswith('.svg'):
        w, h = re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', open(p).read()).groups()
    else:
        w, h = Image.open(p).size
    rows.append(f"  '{os.path.relpath(p, WALL)}': [{round(float(w))}, {round(float(h))}],")
open(os.path.join(HERE, '..', '..', 'src', 'wall', 'assets.js'), 'w').write('''// Tidings — the wall's art: every file in public/assets/wall, and its size.
//
// All of it is Tidings' own, drawn by the scripts in tools/textures. shared/ is
// for anything on the site; the other folders belong to one board each.
// Written by tools/textures/index.py.

export const ART = {
''' + '\n'.join(rows) + '\n};\n')
print(len(rows), 'files')
