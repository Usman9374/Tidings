// Tidings — the records.
//
// A small set of collections, each a list of plain rows with an id, held in
// memory and kept in localStorage. It stands in for Firestore, and is shaped
// like it on purpose: reads come from a live local copy (as onSnapshot gives
// you), writes go through put / patch / remove, and relationships are rows of
// their own with predictable ids (`postId_userId`), so one like per person is a
// property of the data rather than something each screen has to remember.
//
// Screens never import this. They call the functions beside it — accounts,
// posts, mail, templates, saves, activity, drafts, search — which hold the rules.
//
//   users          public profile
//   credentials    how somebody logs in (never read by a screen)
//   settings       private preferences, one row per user
//   follows        from_to — no longer shown or used; kept because it is people's data
//   permits        owner_person: somebody the owner lets write to them (store/permits)
//   blocks         from_to
//   posts          a published letter: author, visibility, caption, tags
//   likes          postId_userId
//   comments       on a post
//   templates      a reusable letter: author, category, times used
//   collections    a named place to save things, private to its owner
//   saves          userId_type_targetId_collectionId
//   conversations  two people, and what each has read and accepted
//   messages       a note, or the arrival of a letter, in a conversation
//   letters        a private letter: from, to, when it arrives, when it was opened
//   drafts         letters put aside
//   notifications  something that happened to somebody
//   uses           type_target_user: somebody took a design to write on
//   walls          one row per UTC day: which designs went up, in what order
//   migrations     what has been brought up to date, and what it was before
//   reports        something flagged for a person to look at
//   demoQueue      what the demo people are about to do (store/demo)

const PREFIX = 'tidings.db.v1.';
export const COLLECTIONS = [
  'users', 'credentials', 'settings', 'follows', 'blocks', 'posts', 'likes', 'comments', 'templates', 'collections',
  'saves', 'conversations', 'messages', 'letters', 'drafts', 'notifications', 'reports', 'demoQueue',
  'permits', 'uses', 'walls', 'migrations',
];

const storage = () => { try { return globalThis.localStorage || null; } catch (err) { return null; } };

const held = new Map();       // name → { raw, rows: Map, list }
const listeners = new Set();
let version = 0;
let depth = 0;                // inside a batch
const dirty = new Set();
let refused = false;          // the browser would not keep something

function emit() { version += 1; listeners.forEach((fn) => fn()); }

// Letters kept before a letter could have text boxes (31 December 2026) have no
// list of them. Every row is read here, so here is where an old one is made whole:
// anything added to the shape of a letter later needs its line here too.
const whole = (r) => (r.letter && !Array.isArray(r.letter.texts) ? Object.assign({}, r, { letter: Object.assign({}, r.letter, { texts: [] }) }) : r);

function parse(raw) {
  try {
    const rows = JSON.parse(raw || '[]');
    return new Map((Array.isArray(rows) ? rows : []).filter((r) => r && r.id).map((r) => [r.id, whole(r)]));
  } catch (err) { return new Map(); }
}

function table(name) {
  let t = held.get(name);
  if (!t) {
    const ls = storage();
    let raw = null;
    try { raw = ls && ls.getItem(PREFIX + name); } catch (err) { /* refused */ }
    t = { raw, rows: parse(raw), list: null };
    held.set(name, t);
  }
  return t;
}

// Another tab may have written since: take its copy before adding to it, so two
// accounts talking in two tabs never overwrite each other.
function fresh(name) {
  const t = table(name);
  if (dirty.has(name)) return t;
  const ls = storage();
  let raw = t.raw;
  try { raw = ls ? ls.getItem(PREFIX + name) : t.raw; } catch (err) { /* refused */ }
  if (raw !== t.raw && !refused) { t.raw = raw; t.rows = parse(raw); t.list = null; }
  return t;
}

function keep(name) {
  const t = table(name);
  const raw = JSON.stringify(Array.from(t.rows.values()));
  try {
    const ls = storage();
    if (ls) ls.setItem(PREFIX + name, raw);
    t.raw = raw;
  } catch (err) {
    refused = true;
    console.warn('Tidings could not keep ' + name + ' on this device:', err);
  }
}

function wrote(name) {
  table(name).list = null;
  dirty.add(name);
  if (!depth) flush();
}

function flush() {
  dirty.forEach(keep);
  dirty.clear();
  emit();
}

export const db = {
  all(name) { const t = table(name); if (!t.list) t.list = Array.from(t.rows.values()); return t.list; },
  get(name, id) { return (id && table(name).rows.get(id)) || null; },
  where(name, test) { return db.all(name).filter(test); },

  put(name, row) { fresh(name).rows.set(row.id, row); wrote(name); return row; },
  patch(name, id, change) {
    const row = fresh(name).rows.get(id);
    if (!row) return null;
    const next = Object.assign({}, row, typeof change === 'function' ? change(row) : change);
    table(name).rows.set(id, next);
    wrote(name);
    return next;
  },
  remove(name, id) { if (fresh(name).rows.delete(id)) wrote(name); },
  removeWhere(name, test) {
    const t = fresh(name);
    let n = 0;
    t.rows.forEach((row, id) => { if (test(row)) { t.rows.delete(id); n += 1; } });
    if (n) wrote(name);
    return n;
  },

  /** Several writes as one: kept together, and drawn once. */
  batch(fn) {
    depth += 1;
    try { return fn(); } finally { depth -= 1; if (!depth && dirty.size) flush(); }
  },

  /** Forget everything on this device. */
  wipe() {
    const ls = storage();
    COLLECTIONS.forEach((name) => { try { if (ls) ls.removeItem(PREFIX + name); } catch (err) { /* refused */ } });
    held.clear();
    dirty.clear();
    refused = false;
    emit();
  },

  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
  version: () => version,
  refused: () => refused,
};

// Another tab wrote: read those rows again and draw.
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (e) => {
    if (e.key === null) { held.clear(); emit(); return; }
    if (!e.key.startsWith(PREFIX)) return;
    held.delete(e.key.slice(PREFIX.length));
    emit();
  });
}

let last = 0;
/** An id that sorts by when it was made. */
export function newId(prefix = '') {
  last = Math.max(Date.now(), last + 1);
  return prefix + last.toString(36) + Math.random().toString(36).slice(2, 7);
}

/** An error meant to be read by the person using the app. */
export class Refusal extends Error {
  constructor(message, field) { super(message); this.name = 'Refusal'; this.field = field; }
}
