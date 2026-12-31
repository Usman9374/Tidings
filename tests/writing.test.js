// The writing tools: looks on part of the words, text boxes and own stickers kept
// with the letter, and the edges of a cut-out picture.
import test from 'node:test';
import assert from 'node:assert/strict';

const R = await import('../src/letter/rich.js');
const F = await import('../src/letter/format.js');
const C = await import('../src/studio/cutout/mask.js');

test('a look goes on the words picked, and comes off again', () => {
  const text = 'Dear Amal, hello';
  const m = R.restyle(text, [], 5, 9, { b: 1, m: 'gold' });
  assert.equal(R.lookOf(text, m, 5, 9).b, 1);
  assert.equal(R.lookOf(text, m, 5, 9).m, 'gold');
  assert.ok(!R.lookOf(text, m, 0, 4).b);
  assert.equal(R.restyle(text, m, 0, text.length, R.BARE).length, 0);
});

test('looks follow their words when something is typed in front of them', () => {
  const was = 'Dear Amal';
  const m = R.restyle(was, [], 5, 9, { i: 1 });
  const now = 'My Dear Amal';
  const moved = R.carryMarks(was, now, m);
  assert.equal(R.lookOf(now, moved, 8, 12).i, 1);
  assert.ok(!R.lookOf(now, moved, 0, 7).i);
});

test('styled writing cannot carry markup into the page', () => {
  const text = '<img src=x onerror=alert(1)>';
  const html = R.richHtml(text, R.restyle(text, [], 0, 4, { b: 1 }), {});
  assert.ok(!/<img/i.test(html));
});

test('text boxes and own stickers are kept with a letter, and nonsense is not', () => {
  const l = F.blankLetter({
    sheets: [{ front: 'Hello' }],
    texts: [{ id: 1, x: 30, y: 60, w: 34, scale: 1.4, rot: 5, z: 2, side: 'front', sheet: 0, text: 'A box', marks: [[0, 1, { b: 1 }]] }, { id: 2, text: 7 }],
    stickers: [{ id: 3, kind: 'pic', src: 'media:abc-1', aspect: 1.2, w: 20, x: 10, y: 10, rot: 0, scale: 1, z: 3, side: 'front' }, { id: 4, kind: 'pic', src: 'https://example.com/a.png', aspect: 1, w: 20, x: 1, y: 1, side: 'front' }],
  });
  const back = F.readLetter(JSON.parse(JSON.stringify(l)));
  assert.equal(back.texts[0].text, 'A box');
  assert.equal(back.texts[0].x, 30);
  assert.deepEqual(back.texts[0].marks, [[0, 1, { b: 1 }]]);
  assert.deepEqual(back.stickers.map((k) => k.src), ['media:abc-1']);
  assert.ok(F.mediaIn(back).includes('media:abc-1'));
  assert.equal(F.boxesOn(back.texts, 0, 'back').length, 0);
});

const picture = (w, h, at) => { const data = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) data.set(at(x, y), (y * w + x) * 4); return { data, width: w, height: h }; };

test('a picture that is already cut out is known for one, and trimmed to its edges', () => {
  const inside = (x, y) => x >= 20 && x < 60 && y >= 30 && y < 50;
  const cut = picture(100, 100, (x, y) => (inside(x, y) ? [200, 20, 20, 255] : [0, 0, 0, 0]));
  assert.ok(C.isCut(cut));
  assert.ok(!C.isCut(picture(100, 100, () => [9, 9, 9, 255])));
  const b = C.bounds(cut);
  assert.ok(b.x <= 20 && b.x >= 16 && b.w >= 40 && b.w <= 48 && b.h >= 20 && b.h <= 28, JSON.stringify(b));
});

test('a plain white ground is seen as one, and a busy one is not', () => {
  const inside = (x, y) => Math.hypot(x - 60, y - 60) < 30;
  assert.ok(C.plainGround(picture(120, 120, (x, y) => (inside(x, y) ? [200, 20, 20, 255] : [255, 255, 255, 255]))));
  assert.ok(!C.plainGround(picture(120, 120, (x, y) => [(x * 37) % 256, (y * 91) % 256, ((x + y) * 53) % 256, 255])));
});

test('letters kept by an older Tidings, from before text boxes, still open', async () => {
  const m = new Map();
  globalThis.localStorage = { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  const old = JSON.parse(JSON.stringify(F.blankLetter({ sheets: [{ front: 'From last week' }] })));
  delete old.texts;
  const kept = ['posts', 'letters', 'templates', 'drafts'];
  kept.forEach((c) => m.set('tidings.db.v1.' + c, JSON.stringify([{ id: 'x', letter: old }])));
  const { db } = await import('../src/store/db.js');
  kept.forEach((c) => {
    const l = db.get(c, 'x').letter;
    assert.equal(F.letterText(l), 'From last week');
    assert.ok(F.nothingOnBack(l));
    assert.ok(F.fontsOf(l).length);
  });
});
