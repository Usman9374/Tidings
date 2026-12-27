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

test('following is counted once, tells the other person, and can be undone', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  await A.follow(ben.id); await A.follow(ben.id);
  assert.equal(A.followersOf(ben.id).length, 1);
  assert.equal(N.unreadActivity(ben.id), 1);
  await A.unfollow(ben.id);
  assert.equal(A.followersOf(ben.id).length, 0);
  assert.equal(N.unreadActivity(ben.id), 0);
  await refuses(A.follow(ana.id));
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
  assert.equal(P.homeFeed(ben.id).length, 0);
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
  for (const who of [eve.id, null]) { assert.equal(search('Ben only', who).total, 0); assert.equal(P.homeFeed(who).length, 0); }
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
  assert.equal(M.inboxOf(ben.id).length, 0);
  assert.equal(N.unreadActivity(ben.id), 0);
  assert.equal(M.inboxOf(ana.id).length, 1);
  assert.equal(M.deliverDue(when - 1), 0);
  assert.equal(M.deliverDue(when + 1), 1);
  assert.equal(M.deliverDue(when + 2), 0);
  assert.ok(M.letterFor(l.id, ben.id));
  assert.equal(N.unreadActivity(ben.id), 1);
  await refuses(M.recallLetter(l.id));
  const second = await M.sendLetter(ben.id, letter('Wait, no'), { arriveAt: when });
  await M.recallLetter(second.id);
  assert.equal(db.get('letters', second.id), null);
});

test('strangers wait in Requests until they are let in, or written back to', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  await M.sendNote(ben.id, 'Hello?');
  assert.equal(M.inboxOf(ben.id)[0].request, true);
  assert.equal(M.unopenedFor(ben.id).length, 0);
  as(ben);
  await M.sendNote(ana.id, 'Hello.');
  assert.equal(M.inboxOf(ben.id)[0].request, false);
  assert.equal(M.inboxOf(ana.id)[0].unread, 1);
  M.markRead(M.conversationId(ana.id, ben.id), ana.id);
  assert.equal(M.inboxOf(ana.id)[0].unread, 0);
  await A.updateSettings({ whoCanWrite: 'following' });
  const eve = await A.signUp({ name: 'Eve', username: 'eve', password: 'secret3' });
  as(eve);
  await refuses(M.sendLetter(ben.id, letter('Hi')));
});

test('blocking hides each from the other, both ways', async () => {
  const { ana, ben, as } = await pairUp();
  as(ana);
  await A.follow(ben.id);
  const post = await P.publish({ letter: letter('Hello world') });
  as(ben);
  await A.block(ana.id);
  assert.equal(P.postOf(post.id, ben.id), null);
  assert.equal(search('ana', ben.id).people.length, 0);
  as(ana);
  assert.equal(search('ben', ana.id).people.length, 0);
  assert.equal(A.isFollowing(ana.id, ben.id), false);
  await refuses(M.sendNote(ben.id, 'Hey'));
  await refuses(A.follow(ben.id));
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
  assert.equal(T.templateOf(t.id).uses, 1);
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
  const feed = P.homeFeed(null);
  assert.equal(feed.length, db.all('posts').length);
  assert.equal(new Set(feed).size, feed.length);
});

test('the demo people write back, once', async () => {
  db.wipe(); seedWorld();
  const ana = await A.signUp({ name: 'Ana Lima', username: 'ana', password: 'secret1' });
  greet(ana.id);
  const at = (s) => runDemo(Date.now() + s * 1000);
  at(3);
  assert.equal(M.unopenedFor(ana.id).length, 1, 'a welcome letter is waiting');
  await M.sendNote('u_kit', 'Hello Kit');
  const l = await M.sendLetter('u_noor', letter('Dear Noor'));
  at(0); at(120); at(121); at(240);
  assert.equal(M.messagesIn(M.conversationId(ana.id, 'u_kit'), ana.id).length, 2);
  assert.ok(db.get('letters', l.id).openedAt);
  const back = db.where('letters', (x) => x.fromId === 'u_noor' && x.toId === ana.id);
  assert.equal(back.length, 1);
  assert.match(letterText(back[0].letter), /^Dear Ana,/);
  assert.ok(M.inboxOf(ana.id).some((c) => c.other.id === 'u_odette' && c.request));
});
