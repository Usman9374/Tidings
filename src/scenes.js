// Tidings — the painted backgrounds: behind the way in, and under a letter
// nobody has chosen a desk for.
//
// This is the only list of them. To add one, put two files in
// public/assets/scenes: a wide one (1920 × 1200) and a tall one (1000 × 1700),
// quiet in the middle, and name them here. `ground` is the picture's own dark,
// shown while it loads. These three are painted by tools/textures/scenes.py.

import { R } from './assets.js';
import { VISIT } from './visit.js';

const scene = (id, ground) => ({ id, ground, wide: R(`assets/scenes/${id}-wide.webp`), tall: R(`assets/scenes/${id}-tall.webp`) });

export const SCENES = [scene('garden', '#0e2c38'), scene('reef', '#2f1c33'), scene('forest', '#10302b')];

/** The one that is up this time. */
export const SCENE = SCENES[VISIT % SCENES.length];

/** What a `.scene` needs to be painted with one (shop.css). */
export const sceneStyle = (s = SCENE) => ({ '--ground': s.ground, '--wide': `url("${s.wide}")`, '--tall': `url("${s.tall}")` });
