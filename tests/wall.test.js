// The wall that is different every visit, its filters, and both sides of a letter.
import test from 'node:test';
import assert from 'node:assert/strict';

const shelf = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() }; };
globalThis.localStorage = shelf();
globalThis.sessionStorage = shelf();

const { db } = await import('../src/store/db.js');
const S = await import('../src/store/session.js');
const A = await import('../src/store/accounts.js');
const P = await import('../src/store/posts.js');
const W = await import('../src/store/wall.js');
const { ensureDemo, seedWorld, topUpDemo } = await import('../src/store/demo/seed.js');
const { POSTS } = await import('../src/store/demo/posts.js');
const { blankLetter, nothingOnBack, onSide, readLetter } = await import('../src/letter/format.js');
const { titleOf } = await import('../src/wall/words.js');

const letter = (front, over) => blankLetter({ sheets: [{ front }], ...over });
const ids = (wall) => wall.map((x) => x.type + x.item.id);
const fresh = () => { db.wipe(); seedWorld(); };

test('the wall is a different one on every visit, and holds still during it', async () => {
  fresh();
  const a = ids(W.visitWall('visit-a', null));
  assert.equal(a.length, W.VISIT_SIZE);
  assert.equal(new Set(a).size, a.length, 'nothing is up twice');
  assert.deepEqual(ids(W.visitWall('visit-a', null)), a);
  const walls = new Set(); const first = new Set(); const people = new Set();
  for (let i = 0; i < 40; i += 1) {
    const w = W.visitWall('v' + i, null);
    walls.add(ids(w).join()); first.add(w[0].item.id);
    const names = w.map((x) => x.item.authorId);
    people.add(names.slice(0, 4).join());
    names.forEach((n) => assert.ok(names.filter((m) => m === n).length <= 2, 'nobody takes the wall over'));
  }
  assert.equal(walls.size, 40);
  assert.ok(first.size > 15 && people.size > 35, 'the names change with the letters');

  const ana = await A.signUp({ name: 'Ana Lima', username: 'ana', password: 'secret1' });
  const before = ids(W.visitWall('visit-b', ana.id));
  const p = await P.publish({ letter: letter('Dear all'), caption: '' });
  assert.deepEqual(ids(W.visitWall('visit-b', ana.id)), ['post' + p.id, ...before], 'your own goes up at once, and moves nothing else');
  await P.deletePost(p.id);
  assert.deepEqual(ids(W.visitWall('visit-b', ana.id)), before);
});

test('the wall can show one kind only', () => {
  fresh();
  assert.equal(W.kindOf('postcards'), 'postcards');
  assert.equal(W.kindOf('nonsense'), 'all');
  assert.equal(W.kindOf(null), 'all');
  let n = 0;
  for (const [kind, medium] of [['letters', 'page'], ['postcards', 'postcard'], ['diary', 'diary']]) {
    const w = W.wallOf(kind, 'x', null);
    assert.ok(w.length >= 10, kind + ' is never thin');
    w.forEach((x) => { assert.equal(x.item.letter.medium, medium); assert.notEqual(x.item.kind, 'note'); });
    n += w.length;
  }
  assert.equal(n, P.publicPosts(null).filter((p) => p.kind !== 'note').length, 'everything is in one of them');
});

test('a letter has two sides, and things stay on the one they were stuck to', () => {
  const st = (id, side) => ({ id, kind: 'goldfish', x: 1, y: 1, rot: 0, scale: 1, z: 1, ...(side && { side }) });
  const l = readLetter({ medium: 'page', sheets: [{ front: 'Hello' }], stickers: [st(1), st(2, 'back'), st(3, 'front')] });
  assert.deepEqual(onSide(l.stickers, 'front').map((s) => s.id), [1, 3]);
  assert.deepEqual(onSide(l.stickers, 'back').map((s) => s.id), [2]);
  assert.deepEqual(readLetter(JSON.parse(JSON.stringify(l))), l);
  assert.equal(nothingOnBack(l), false);
  assert.equal(nothingOnBack(letter('Hello')), true);
  assert.equal(nothingOnBack(letter('Hello', { medium: 'postcard', paperId: 'cream' })), false, 'a card has its address');
});

test('a device with the older demo gets the new letters, and nothing people made is touched', async () => {
  fresh();
  const added = POSTS.filter((p) => p.fresh);
  assert.ok(added.length > 40);
  // back to how the first demo left it
  const theirs = new Set(added.map((p) => 'p_' + p.id));
  ['likes', 'comments'].forEach((t) => db.removeWhere(t, (r) => theirs.has(r.postId)));
  added.forEach((p) => db.remove('posts', 'p_' + p.id));
  const strip = (id, over) => { const row = db.get('posts', id); db.put('posts', { ...row, letter: { ...row.letter, sheets: row.letter.sheets.map((s) => ({ ...s, back: '' })) }, ...over }); };
  strip('p_jasmine'); strip('p_glue', { editedAt: 5 });
  db.remove('posts', 'p_gale'); // somebody took this one down
  const ana = await A.signUp({ name: 'Ana Lima', username: 'ana', password: 'secret1' });
  const mine = await P.publish({ letter: letter('Dear all'), caption: 'mine' });
  const notices = db.all('notifications').length;
  localStorage.setItem('tidings.demo', '1');
  ensureDemo();
  assert.equal(localStorage.getItem('tidings.demo'), '2');
  added.forEach((p) => assert.ok(db.get('posts', 'p_' + p.id), p.id));
  assert.match(db.get('posts', 'p_jasmine').letter.sheets[0].back, /bakery/);
  assert.equal(db.get('posts', 'p_glue').letter.sheets[0].back, '', 'an edited letter is its writer’s');
  assert.ok(!db.get('posts', 'p_gale'), 'what was taken down stays down');
  assert.deepEqual(db.get('posts', mine.id).letter, mine.letter);
  assert.equal(db.all('notifications').length, notices, 'and nobody is told about it');
  const n = db.all('posts').length;
  topUpDemo();
  assert.equal(db.all('posts').length, n);
  assert.equal(S.currentId(), ana.id);
});

test('a letter is called what it says at the top', () => {
  const t = (front) => titleOf({ type: 'post', item: { letter: letter(front) } });
  assert.equal(t('Dear driver of the 5:15,\n\nYou saw me'), 'Dear driver of the 5:15');
  assert.equal(t('3:14 a.m.\n\nAll quiet.'), '3:14 a.m.');
  assert.equal(t('Day 9.\n\nRain.'), 'Day 9');
  assert.equal(t('BINDERY, MONDAY'), 'BINDERY');
});
