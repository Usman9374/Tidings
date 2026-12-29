// Tidings — which letter goes in which place. The day's order decides who is up
// and roughly where; within reach, a wide letter gets a wide place.

import { shapeOf } from './parts';

const PLACES = {
  cork: ['wide', 'any', 'any', 'wide'],
  peg: ['tall', 'tall', 'tall', 'any', 'any', 'any', 'any'],
  sticker: ['wide', 'wide', 'wide', 'wide', 'any'],
  halftone: ['tall', 'wide', 'wide', 'wide', 'wide'],
  gingham: ['wide', 'wide', 'wide', 'wide', 'wide'],
  notebook: ['any', 'tall', 'any'],
};
const REACH = 9;
const suits = (it, like) => like === 'any' || (shapeOf(it) > 1.02 ? 'tall' : 'wide') === like;

export function hang(items) {
  const left = items.slice();
  const out = {};
  Object.keys(PLACES).forEach((board) => {
    out[board] = PLACES[board].map((like) => {
      const i = left.slice(0, REACH).findIndex((it) => suits(it, like));
      return left.splice(Math.max(0, i), 1)[0];
    }).filter(Boolean);
  });
  return out;
}
