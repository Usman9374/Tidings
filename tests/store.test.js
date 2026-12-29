// The rules of the data layer, run with Node's own test runner: npm test
import test from 'node:test';
import assert from 'node:assert/strict';

// a browser's two storages, in memory
const shelf = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), clear: () => m.clear() }; };
globalThis.localStorage = shelf();
globalThis.sessionStorage = shelf();

const { db } = await import('../src/store/db.js');
const S = await import('../src/store/session.js');
const A = await import('../src/store/accounts.js');
const P = await import('../src/store/posts.js');
const M = await import('../src/store/mail.js');
const T = await import('../src/store/templates.js');
const V = await import('../src/store/saves.js');
const N = await import('../src/store/activity.js');
const D = await import('../src/store/drafts.js');
const Q = await import('../src/store/permits.js');
const W = await import('../src/store/wall.js');
const U = await import('../src/store/uses.js');
const PP = await import('../src/store/penpals.js');
const { asDesign, genericText } = await import('../src/letter/generic.js');
const { search } = await import('../src/store/search.js');
const { seedWorld } = await import('../src/store/demo/seed.js');
const { runDemo, greet } = await import('../src/store/demo/engine.js');
const { POSTS } = await import('../src/store/demo/posts.js');
const { blankLetter, readLetter, letterText, packLetter } = await import('../src/letter/format.js');

const letter = (front, over) => blankLetter({ sheets: [{ front }], ...over });
const refuses = (p, field) => assert.rejects(p, (e) => e.name === 'Refusal' && (!field || e.field === field));
async function pairUp() {
  db.wipe();
  const ana = await A.signUp({ name: 'Ana Lima', username: 'ana', password: 'secret1' });
  const ben = await A.signUp({ name: 'Ben Ode', username: 'ben', password: 'secret2' });
  return { ana, ben, as: (u) => S.setSession(u && u.id) };
}

test('signing up checks the username, and logging in checks the password', async () => {
  db.wipe();
  for (const bad of ['', 'ab', '9lives', 'has space', 'a'.repeat(21), 'settings', 'dot.', 'two..dots']) assert.ok(A.usernameProblem(bad), bad);
  const ana = await A.signUp({ name: ' Ana Lima ', username: 'Ana.Lima', password: 'secret1' });
  assert.equal(ana.username, 'ana.lima');
  assert.equal(S.currentId(), ana.id);
  await refuses(A.signUp({ name: 'Other', username: 'ANA.lima', password: 'secret1' }), 'username');
  await refuses(A.signUp({ name: 'Other', username: 'other', password: '123' }), 'password');
  await A.logOut();
  await refuses(A.logIn({ username: 'ana.lima', password: 'wrong!' }));
  await refuses(A.logIn({ username: 'nobody', password: 'secret1' }));
  await A.logIn({ username: '@ana.lima', password: 'secret1' });
  assert.equal(S.currentId(), ana.id);
  assert.ok(!JSON.stringify(db.all('credentials')).includes('secret1'), 'the password itself is never kept');
  assert.equal(A.suggestUsername('Inês Duarte'), 'ines.duarte');
});

test('one like per person, and only the writer can change a post', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  const post = await P.publish({ letter: letter('Hello'), caption: 'My first #Spring letter' });
  assert.deepEqual(post.tags, ['spring']);
  as(ben);
  P.addLike(post.id, ben.id); P.addLike(post.id, ben.id);
  assert.equal(P.likesOf(post.id).length, 1);
  await refuses(P.editPost(post.id, { caption: 'mine now' }));
  await refuses(P.deletePost(post.id));
  await P.comment(post.id, 'Lovely');
  as(ana);
  await P.deletePost(post.id);
  assert.equal(db.all('likes').length + db.all('comments').length, 0);
  as(null);
  await refuses(P.publish({ letter: letter('Hello') }));
});

test('an unlisted post opens by its address and appears nowhere else', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  const post = await P.publish({ letter: letter('Quiet words'), visibility: 'unlisted', caption: '#quiet' });
  assert.equal(P.publicPosts(ben.id).length, 0);
  assert.equal(W.wallFor(ben.id, Date.now() + 2 * 86400000).length, 0);
  assert.equal(P.postsBy(ana.id, ben.id).length, 0);
  assert.equal(search('quiet', ben.id).total, 0);
  assert.equal(P.postsBy(ana.id, ana.id).length, 1);
  assert.equal(P.postOf(post.id, ben.id).id, post.id);
  assert.equal(P.postOf(post.id, null).id, post.id);
});

test('a private letter can only be read by the two people it is between', async () => {
  const { ana, ben, as } = await pairUp();
  const eve = await A.signUp({ name: 'Eve', username: 'eve', password: 'secret3' });
  as(ana);
  const l = await M.sendLetter(ben.id, letter('For Ben only'));
  assert.ok(M.letterFor(l.id, ana.id)); assert.ok(M.letterFor(l.id, ben.id));
  assert.equal(M.letterFor(l.id, eve.id), null);
  assert.equal(M.letterFor(l.id, null), null);
  for (const who of [eve.id, null]) { assert.equal(search('Ben only', who).total, 0); assert.equal(P.publicPosts(who).length, 0); }
  M.breakSeal(l.id, eve.id);
  assert.equal(db.get('letters', l.id).openedAt, null);
  M.breakSeal(l.id, ben.id);
  assert.ok(db.get('letters', l.id).openedAt);
  assert.ok(db.all('notifications').some((n) => n.userId === ana.id && n.type === 'opened'));
});

test('a letter posted for later is hidden from its recipient until it arrives', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  const when = Date.now() + 86400000;
  const l = await M.sendLetter(ben.id, letter('Happy birthday'), { arriveAt: when });
  assert.equal(M.letterFor(l.id, ben.id), null);
  assert.equal(M.mailOf(ben.id).length, 0);
  assert.equal(N.unreadActivity(ben.id), 0);
  assert.equal(M.mailOf(ana.id).length, 1);
  assert.equal(M.deliverDue(when - 1), 0);
  assert.equal(M.deliverDue(when + 1), 1);
  assert.equal(M.deliverDue(when + 2), 0);
  assert.ok(M.letterFor(l.id, ben.id));
  assert.equal(N.unreadActivity(ben.id), 1);
  await refuses(M.recallLetter(l.id));
  as(ben); await M.acceptRequest(l.conversationId); as(ana);
  const second = await M.sendLetter(ben.id, letter('Wait, no'), { arriveAt: when });
  await M.recallLetter(second.id);
  assert.equal(db.get('letters', second.id), null);
});

test('a stranger’s first letter asks; answering it lets them in and makes pen pals', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  assert.equal(M.wouldAsk(ana.id, ben.id), true);
  await M.sendLetter(ben.id, letter('Hello Ben'));
  const [asked] = M.mailOf(ben.id);
  assert.equal(asked.request, true);
  assert.equal(asked.penPals, false);
  assert.equal(M.unopenedFor(ben.id).length, 0, 'it is a request, not post');
  assert.equal(M.waitingMail(ben.id), 1);
  assert.equal(M.mailOf(ana.id)[0].waiting, true);
  await refuses(M.sendLetter(ben.id, letter('Did you get it?'))); // one at a time
  assert.equal(PP.arePenPals(ana.id, ben.id), false);
  as(ben);
  await M.sendLetter(ana.id, letter('Hello Ana'));
  assert.equal(M.mailOf(ben.id)[0].request, false);
  assert.equal(PP.arePenPals(ana.id, ben.id), true);
  assert.equal(PP.penPalsOf(ana.id)[0].user.id, ben.id);
  for (const who of [ana, ben]) assert.equal(db.all('notifications').filter((n) => n.userId === who.id && n.type === 'penpal').length, 1);
  as(ana);
  await M.sendLetter(ben.id, letter('One')); await M.sendLetter(ben.id, letter('Two'));
  assert.equal(M.lettersWith(ana.id, ben.id).length, 4);
  assert.equal(db.all('notifications').filter((n) => n.type === 'penpal').length, 2, 'it only happens once');
});

test('letting somebody in is not the same as being pen pals', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  const l = await M.sendLetter(ben.id, letter('Hello Ben'));
  as(ben);
  await M.acceptRequest(l.conversationId);
  assert.equal(PP.arePenPals(ana.id, ben.id), false);
  assert.equal(M.mailOf(ben.id)[0].request, false);
  as(ana);
  await M.sendLetter(ben.id, letter('Hello again'));
  assert.equal(PP.penPalsOf(ana.id).length, 0, 'only one of them has written');
  as(ben);
  const later = await M.sendLetter(ana.id, letter('On its way'), { arriveAt: Date.now() + 86400000 });
  assert.equal(PP.arePenPals(ana.id, ben.id), false, 'it has to have arrived');
  M.deliverDue(later.arriveAt + 1);
  assert.equal(PP.arePenPals(ana.id, ben.id), true);
});

test('turning a request down hides it, keeps the letter, and says nothing', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  const l = await M.sendLetter(ben.id, letter('Hello Ben'));
  const before = M.writingProblem(ana.id, ben.id);
  as(ben);
  await M.declineRequest(l.conversationId);
  assert.equal(M.mailOf(ben.id).length, 0);
  assert.equal(M.letterFor(l.id, ben.id), null);
  assert.equal(N.activityFor(ben.id).length, 0);
  assert.ok(db.get('letters', l.id), 'the letter is not destroyed');
  assert.equal(M.mailOf(ana.id)[0].letters[0].id, l.id);
  assert.equal(M.writingProblem(ana.id, ben.id), before, 'the writer reads the same words either way');
  assert.equal(M.mailOf(ana.id)[0].waiting, true);
  as(ana);
  await refuses(M.sendLetter(ben.id, letter('Again?')));
  as(ben);
  await A.updateSettings({ whoCanWrite: 'everyone' });
  as(ana);
  await refuses(M.sendLetter(ben.id, letter('Now?')));
  as(ben);
  await M.sendLetter(ana.id, letter('I have thought again'));
  as(ana);
  await M.sendLetter(ben.id, letter('Thank you'));
  assert.equal(M.lettersWith(ben.id, ana.id).length, 3);
});

test('who can write: everyone, strangers ask first, or nobody new', async () => {
  const { ana, ben, as } = await pairUp();
  as(ben);
  await A.updateSettings({ whoCanWrite: 'everyone' });
  assert.equal(M.wouldAsk(ana.id, ben.id), false);
  as(ana);
  await M.sendLetter(ben.id, letter('Straight in'));
  assert.equal(M.mailOf(ben.id)[0].request, false);
  const eve = await A.signUp({ name: 'Eve', username: 'eve', password: 'secret3' });
  const fay = await A.signUp({ name: 'Fay', username: 'fay', password: 'secret4' });
  as(ben);
  await A.updateSettings({ whoCanWrite: 'penpals' });
  Q.permit(ben.id, fay.id);
  assert.equal(M.writingProblem(ana.id, ben.id), null, 'already let in');
  assert.equal(M.writingProblem(fay.id, ben.id), null, 'on his list');
  assert.match(M.writingProblem(eve.id, ben.id), /isn’t taking new letters/);
  assert.ok(!PP.suggestPenPals(eve.id).some((x) => x.user.id === ben.id));
  as(eve);
  await refuses(M.sendLetter(ben.id, letter('Hi')));
  as(ben);
  await M.sendLetter(eve.id, letter('Hello Eve')); // writing first lets her answer
  assert.equal(M.writingProblem(eve.id, ben.id), null);
  Q.withdraw(ben.id, fay.id);
  assert.match(M.writingProblem(fay.id, ben.id), /isn’t taking/);
});

test('moving permissions off following changes nobody’s answer', () => {
  // the rules as they were, word for word
  const follows = (a, b) => !!db.get('follows', a + '_' + b);
  const hasWritten = (from, to) => { const c = db.get('conversations', M.conversationId(from, to)); return !!c && c.accepted.includes(from); };
  const was = (from, to, who) => {
    if (A.isBlocked(from, to)) return 'no';
    if (who === 'following' && !follows(to, from) && !hasWritten(to, from)) return 'no';
    return who !== 'requests' || follows(to, from) || hasWritten(to, from) ? 'yes' : 'asks';
  };
  const now = (from, to) => (M.writingProblem(from, to) ? 'no' : (M.wouldAsk(from, to) ? 'asks' : 'yes'));

  db.wipe();
  const kinds = ['everyone', 'requests', 'following'];
  const ids = Array.from({ length: 9 }, (_, i) => 'u_' + i);
  ids.forEach((id, i) => { db.put('users', { id, username: 'person' + i, name: 'Person ' + i, joinedAt: 1 }); db.put('settings', { id, whoCanWrite: kinds[i % 3], tellOpened: i % 2 === 0 }); });
  ids.forEach((a, i) => ids.forEach((b, j) => {
    if (a === b) return;
    if ((i * 7 + j * 3) % 4 === 0) db.put('follows', { id: a + '_' + b, from: a, to: b, at: 5 });
    if (i < j && (i + j * 5) % 3 === 0) db.put('conversations', { id: M.conversationId(a, b), memberIds: [a, b].sort(), read: {}, accepted: (i + j) % 2 ? [a] : [a, b], at: 5 });
    if ((i * 5 + j) % 13 === 0) db.put('blocks', { id: a + '_' + b, from: a, to: b, at: 5 });
  }));
  const pairs = ids.flatMap((a) => ids.filter((b) => b !== a).map((b) => [a, b]));
  const before = pairs.map(([a, b]) => was(a, b, db.get('settings', b).whoCanWrite));
  assert.ok(['yes', 'no', 'asks'].every((x) => before.includes(x)), 'the sample covers every answer');
  const kept = JSON.stringify([db.all('follows'), db.all('conversations'), db.all('blocks'), db.all('users')]);

  assert.ok(Q.migrate());
  assert.deepEqual(pairs.map(([a, b]) => now(a, b)), before);
  assert.equal(JSON.stringify([db.all('follows'), db.all('conversations'), db.all('blocks'), db.all('users')]), kept, 'nothing else was touched');
  assert.equal(Q.migrate(), 0, 'and doing it again does nothing');
  assert.deepEqual(pairs.map(([a, b]) => now(a, b)), before);
  ids.forEach((id, i) => { assert.equal(db.get('settings', id).tellOpened, i % 2 === 0); assert.equal(db.get('settings', id).whoCanWrite, ['everyone', 'requests', 'penpals'][i % 3]); });
  assert.equal(db.all('migrations').every((m) => m.was === 'following'), true);

  // one taken back stays taken back, though the follow it came from is still there
  const f = db.all('follows').find((x) => !A.isBlocked(x.from, x.to));
  Q.withdraw(f.from, f.to);
  Q.migrate();
  assert.equal(Q.isPermitted(f.from, f.to), false);
  assert.ok(db.get('follows', f.id));
});

test('blocking hides each from the other, both ways', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  db.put('follows', { id: ben.id + '_' + ana.id, from: ben.id, to: ana.id, at: 1 });
  Q.migrate();
  const post = await P.publish({ letter: letter('Hello world') });
  as(ben);
  await A.block(ana.id);
  assert.equal(P.postOf(post.id, ben.id), null);
  assert.equal(search('ana', ben.id).people.length, 0);
  as(ana);
  assert.equal(search('ben', ana.id).people.length, 0);
  await refuses(M.sendLetter(ben.id, letter('Hey')));
  as(ben);
  await A.unblock(ana.id);
  assert.equal(M.wouldAsk(ana.id, ben.id), true, 'lifting a block does not hand back the old permission');
  assert.equal(db.all('follows').length, 1, 'the old record is still there');
});

test('using a template makes a copy, and sharing one takes the private words out', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  const src = letter('My secret words', { envAddress: ['Ben', '', ''], polaroids: [{ id: 1, shape: 'square', x: 50, y: 50, caption: 'us', src: 'media:abc' }] });
  const t = await T.shareTemplate({ letter: src, title: 'Hello', category: 'love', text: 'Dear …,' });
  assert.ok(!JSON.stringify(t).includes('secret') && !JSON.stringify(t).includes('media:abc') && !JSON.stringify(t).includes('"us"'));
  as(ben);
  const mine = T.takeTemplate(t.id);
  mine.sheets[0].front = 'Changed';
  assert.equal(T.templateOf(t.id).letter.sheets[0].front, 'Dear …,');
  T.takeTemplate(t.id);
  assert.equal(U.usesOf('template', t.id), 1, 'one person, however many times');
  assert.ok(db.all('notifications').some((n) => n.userId === ana.id && n.type === 'template'));
});

test('saves are private, and one thing can be in several collections', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  const post = await P.publish({ letter: letter('Keep me') });
  as(ben);
  const k1 = await V.makeCollection('Spring'); const k2 = await V.makeCollection('For Mum');
  await refuses(V.makeCollection('spring'));
  await V.togglePlace('post', post.id, k1.id); await V.togglePlace('post', post.id, k2.id);
  assert.ok(V.isSaved(ben.id, 'post', post.id));
  assert.equal(V.savedItems(ben.id).length, 1);
  assert.equal(V.savedItems(ben.id, k1.id).length, 1);
  as(ana);
  assert.equal(V.savedItems(ben.id).length, 0);
  as(ben);
  await V.toggleSave('post', post.id);
  assert.equal(V.savedItems(ben.id, k2.id).length, 0);
});

test('alike events are gathered together', async () => {
  const { ana, ben, as } = await pairUp();
  const eve = await A.signUp({ name: 'Eve', username: 'eve', password: 'secret3' });
  as(ana);
  const post = await P.publish({ letter: letter('Hello') });
  P.addLike(post.id, ben.id); P.addLike(post.id, eve.id);
  const [today] = N.activityFor(ana.id);
  assert.equal(today.groups.length, 1);
  assert.deepEqual(today.groups[0].actors.map((a) => a.username).sort(), ['ben', 'eve']);
  await N.markActivityRead(ana.id);
  assert.equal(N.unreadActivity(ana.id), 0);
});

test('a visitor’s drafts become theirs when they join', async () => {
  db.wipe();
  S.setSession(null);
  D.putInDrafts({ letter: letter('Begun as nobody') });
  assert.equal(D.draftsOf(null).length, 1);
  const ana = await A.signUp({ name: 'Ana', username: 'ana', password: 'secret1' });
  D.claimDrafts(ana.id);
  assert.equal(D.draftsOf(ana.id).length, 1);
  assert.equal(D.draftsOf(null).length, 0);
});

test('a letter survives being kept and read back, and junk does not get in', () => {
  const l = letter('Hello\n\n  there', { fontId: 'caveat', seal: 'sealFlower' });
  assert.deepEqual(readLetter(JSON.parse(JSON.stringify(l))), l);
  assert.deepEqual(packLetter(Object.assign({}, l, { backdrop: null })), l);
  assert.equal(readLetter({ sheets: [] }), null);
  const odd = readLetter({ sheets: [{ front: 5 }], medium: 'scroll', stickers: [{ id: 1, kind: 'nope' }], polaroids: [{ id: 2, shape: 'square', src: 'javascript:alert(1)' }], desk: 'red' });
  assert.equal(odd.medium, 'diary'); assert.equal(odd.stickers.length, 0); assert.equal(odd.polaroids[0].src, ''); assert.equal(odd.desk, '#f3f2f2');
});

test('the demo world holds together', () => {
  db.wipe();
  seedWorld();
  const users = new Set(db.all('users').map((u) => u.id));
  db.all('posts').forEach((p) => { assert.ok(users.has(p.authorId)); assert.ok(p.letter && letterText(p.letter)); });
  POSTS.forEach((p) => { const l = db.get('posts', 'p_' + p.id).letter; assert.equal(l.paperId, p.l.paperId, p.id); assert.equal(l.fontId, p.l.fontId, p.id); assert.equal(l.stickers.length, (p.l.stickers || []).length, p.id + ' stickers'); });
  db.all('templates').forEach((t) => assert.ok(t.letter && users.has(t.authorId)));
  db.all('messages').forEach((m) => assert.ok(m.kind === 'text' || db.get('letters', m.letterId)));
  assert.equal(search('ines', null).people[0].username, 'ines');
  assert.ok(search('#typewriter', null).letters.length);
  assert.ok(search('birthday', null).templates.length);
  assert.equal(search('zzzzqq', null).total, 0);
  assert.equal(P.publicPosts(null).length, db.all('posts').length);
  assert.ok(PP.penPalsOf('u_noor').length, 'they have pen pals of their own');
  db.all('templates').forEach((t) => assert.equal(U.usesOf('template', t.id), 0, 'no made-up counts'));
});

test('the demo people write back, once', async () => {
  db.wipe(); seedWorld();
  const ana = await A.signUp({ name: 'Ana Lima', username: 'ana', password: 'secret1' });
  greet(ana.id);
  const at = (s) => runDemo(Date.now() + s * 1000);
  at(3);
  assert.equal(M.unopenedFor(ana.id).length, 1, 'a welcome letter is waiting');
  const l = await M.sendLetter('u_noor', letter('Dear Noor'));
  at(0); at(120); at(121); at(240);
  assert.ok(db.get('letters', l.id).openedAt);
  const back = () => db.where('letters', (x) => x.fromId === 'u_noor' && x.toId === ana.id);
  assert.equal(back().length, 1);
  assert.match(letterText(back()[0].letter), /^Dear Ana,/);
  assert.ok(PP.arePenPals(ana.id, 'u_noor'));
  await M.sendLetter('u_noor', letter('Dear Noor, again'));
  at(241); at(400);
  assert.equal(back().length, 2);
  assert.notEqual(letterText(back()[0].letter), letterText(back()[1].letter));
  const odette = M.mailOf(ana.id).find((m) => m.other.id === 'u_odette');
  assert.ok(odette && odette.request && odette.sealed, 'a neighbour asks to write');
  assert.equal(db.all('messages').filter((m) => m.kind === 'text').length, 0);
});

const NOW = Date.parse('2026-12-29T15:00:00Z');
const seeded = () => { db.wipe(); seedWorld(NOW); };

test('the wall turns over at midnight UTC and holds still until the next', () => {
  assert.equal(W.dayOf(Date.parse('2026-12-29T23:59:59Z')), '2026-12-29');
  assert.equal(W.dayOf(Date.parse('2026-12-30T00:00:00Z')), '2026-12-30');
  assert.equal(W.dayOf(Date.parse('2026-12-30T05:00:00+14:00')), '2026-12-29');
  assert.equal(W.dayOf(Date.parse('2026-12-29T20:00:00-08:00')), '2026-12-30');
  seeded();
  const ids = (now) => W.wallFor(null, now).map((x) => x.type + x.item.id);
  const drawn = ids(NOW);
  W.hangWall(NOW);
  assert.deepEqual(ids(NOW), drawn, 'worked out or written down, it is the same');
  // the day goes on: things are liked, made and used
  db.put('users', { id: 'u_real', username: 'real', name: 'Real', joinedAt: 1 });
  db.all('posts').slice(0, 9).forEach((p) => db.put('likes', { id: p.id + '_u_real', postId: p.id, userId: 'u_real', at: NOW }));
  db.put('uses', { id: 'post_p_kitx_u_real', type: 'post', targetId: db.all('posts')[30].id, userId: 'u_real', at: NOW });
  assert.equal(W.hangWall(NOW + 3600000), false);
  assert.deepEqual(ids(NOW + 8 * 3600000), drawn);
  W.hangWall(NOW + 86400000);
  assert.notDeepEqual(ids(NOW + 86400000), drawn);
  // and one that is taken away is gone, with nothing else moved
  const gone = drawn.find((k) => k.startsWith('post'));
  db.remove('posts', gone.slice(4));
  assert.deepEqual(ids(NOW), drawn.filter((k) => k !== gone));
});

test('the wall is the same every time it is worked out, in any order', () => {
  seeded();
  const names = ['posts', 'templates', 'users', 'uses', 'saves', 'comments', 'likes', 'walls'];
  const world = (f = (l) => l) => Object.fromEntries(names.map((n) => [n, f(db.all(n).slice())]));
  const one = W.rankWall('2026-12-29', world());
  assert.deepEqual(W.rankWall('2026-12-29', world((l) => l.reverse())), one);
  // what the demo people like makes no difference at all
  assert.deepEqual(W.rankWall('2026-12-29', Object.assign(world(), { likes: [], comments: [] })), one);
});

test('no design goes up twice, new ones get a turn, and gaps are filled honestly', () => {
  seeded();
  const design = ({ type, id }) => W.designKey(db.get(type + 's', id).letter);
  const seen = new Set();
  let yesterday = [];
  for (let d = 0; d < 6; d += 1) {
    const now = NOW + d * 86400000;
    W.hangWall(now);
    const { items } = db.get('walls', W.dayOf(now));
    assert.equal(new Set(items.map(design)).size, items.length, 'no repeats');
    const top = items.slice(0, 7).map((x) => x.id);
    assert.ok(top.filter((x) => yesterday.includes(x)).length <= 3, 'the top of the wall moves on: ' + top + ' / ' + yesterday);
    top.forEach((x) => seen.add(x));
    yesterday = top;
  }
  assert.ok(seen.size >= 20, 'many designs have had the top board: ' + seen.size);
  const pick = (posts, templates) => W.rankWall('2026-12-29', { posts, templates, users: db.all('users'), uses: [], saves: [], comments: [], likes: [], walls: [] });
  const letters = db.all('posts').filter((p) => p.kind !== 'note' && p.createdAt < W.startOf('2026-12-29')).slice(0, 5);
  assert.equal(pick(letters, db.all('templates')).filter((x) => x.type === 'post').length, 5);
  assert.ok(pick(letters, db.all('templates')).some((x) => x.type === 'template'), 'templates fill in');
  assert.equal(pick(letters, []).length, 5, 'and after that it is simply a smaller wall');
  assert.equal(pick([], []).length, 0);
});

test('a design that people use rises, and a maker’s own use does not count', async () => {
  seeded();
  const ana = await A.signUp({ name: 'Ana', username: 'ana', password: 'secret1' });
  const day = '2026-12-29';
  const rec = () => Object.fromEntries(['posts', 'templates', 'users', 'uses', 'saves', 'comments', 'likes', 'walls'].map((n) => [n, db.all(n)]));
  const last = W.rankWall(day, rec()).filter((x) => x.type === 'post').pop();
  const at = W.startOf(day) - 3600000;
  const post = db.get('posts', last.id);
  db.put('uses', { id: U.useId('post', last.id, post.authorId), type: 'post', targetId: last.id, userId: post.authorId, at });
  assert.notEqual(W.rankWall(day, rec())[0].id, last.id);
  db.put('uses', { id: U.useId('post', last.id, ana.id), type: 'post', targetId: last.id, userId: ana.id, at });
  assert.equal(W.rankWall(day, rec())[0].id, last.id);
  U.takeDesign(last.id); U.takeDesign(last.id);
  assert.equal(U.usesOf('post', last.id), 1);
});

test('making a design yours keeps everything but what was said', () => {
  const src = letter('Dear Marguerite,\n\nThe jasmine came back this week, a month early and very pleased with itself.\nMy neighbour Teodor says it means a short summer.\n\n   Yours, always,\n   Ottoline Finch', {
    paperId: 'starsruled', fontId: 'caveat', seal: 'sealFlower', envId: 'cream-open', envAddress: ['Marguerite', '4 Rue Verte', ''],
    sheets: [{ front: 'Dear Marguerite,\n\nThe jasmine came back this week, a month early and very pleased with itself.\nMy neighbour Teodor says it means a short summer.\n\n   Yours, always,\n   Ottoline Finch', back: 'P.S. THE KEY IS UNDER THE THIRD POT.', addresses: { front: ['Marguerite', '', ''], back: ['', '', ''] } }],
    stickers: [{ id: 1, kind: 'gold07', x: 91, y: 12, rot: 14, scale: 1.2, z: 3 }], signature: { on: true, src: 'media:sig' },
    polaroids: [{ id: 2, shape: 'square', x: 40, y: 60, rot: -4, scale: 1.1, z: 5, caption: 'us at Lyme', src: 'media:abc' }, { id: 3, shape: 'landscape', x: 60, y: 30, caption: '', src: 'uploads/backgrounds/bg22.jpg' }],
  });
  const d = asDesign(src);
  for (const k of ['medium', 'paperId', 'fontId', 'format', 'stickers', 'stickerMode', 'envId', 'envColour', 'seal', 'country', 'stampIdx', 'postmark', 'desk', 'backdropId']) assert.deepEqual(d[k], src[k], k);
  d.polaroids.forEach((o, i) => { for (const k of ['shape', 'x', 'y', 'rot', 'scale', 'z']) assert.equal(o[k], src.polaroids[i][k]); });
  assert.equal(d.polaroids[0].src, ''); assert.equal(d.polaroids[1].src, 'uploads/backgrounds/bg22.jpg');
  const all = JSON.stringify(d);
  for (const w of ['Marguerite', 'Verte', 'jasmine', 'Teodor', 'Ottoline', 'Finch', 'neighbour', 'KEY', 'Lyme', 'media:']) assert.ok(!all.includes(w), w);
  assert.match(src.sheets[0].front, /jasmine/, 'the original is as it was');
});

test('generic text has the same shape as the words it stands in for', () => {
  const n = (t) => t.trim().split(/\s+/).filter(Boolean).length;
  let longer = 0; let total = 0;
  POSTS.forEach(({ id, l }) => [l.front, l.back].filter(Boolean).forEach((text) => {
    const g = genericText(text);
    const a = text.split('\n'); const b = g.split('\n');
    assert.equal(b.length, a.length, id);
    a.forEach((line, i) => {
      assert.equal(n(b[i]), n(line), `${id}, line ${i}: “${line}” → “${b[i]}”`);
      assert.equal(b[i].match(/^\s*/)[0], line.match(/^\s*/)[0], id + ' indent');
    });
    longer += Math.abs(g.length - text.length); total += text.length;
  }));
  assert.ok(longer / total < 0.12, 'and is about as long: ' + (longer / total).toFixed(3));
  assert.equal(genericText(''), '');
  assert.equal(genericText('  \n '), '');
});
