// Tidings — who is signed in.
//
// Kept per tab, with the last one remembered for new tabs, so two tabs can be
// two different people writing to each other. Firebase Auth replaces this.

const KEY = 'tidings.session';
const NOBODY = '-';
const get = (s, k) => { try { return globalThis[s] ? globalThis[s].getItem(k) : null; } catch (err) { return null; } };
const set = (s, k, v) => { try { if (globalThis[s]) globalThis[s].setItem(k, v); } catch (err) { /* refused */ } };

const first = get('sessionStorage', KEY) || get('localStorage', KEY);
let id = first && first !== NOBODY ? first : null;
const listeners = new Set();

export const currentId = () => id;
export const subscribeSession = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };

export function setSession(next) {
  id = next || null;
  set('sessionStorage', KEY, id || NOBODY);
  set('localStorage', KEY, id || NOBODY);
  here();
  listeners.forEach((fn) => fn());
}

// Which accounts are open in some tab right now, so the demo never answers for
// a person who is sitting there themselves.
const TAB = Math.random().toString(36).slice(2, 9);
const PRESENT = 'tidings.present';
const readPresent = () => { try { return JSON.parse(get('localStorage', PRESENT) || '{}') || {}; } catch (err) { return {}; } };

export function here() {
  const all = readPresent();
  const now = Date.now();
  Object.keys(all).forEach((t) => { if (now - all[t].at > 30000) delete all[t]; });
  if (id) all[TAB] = { id, at: now }; else delete all[TAB];
  set('localStorage', PRESENT, JSON.stringify(all));
}
export const isPresent = (userId) => Object.values(readPresent()).some((p) => p.id === userId && Date.now() - p.at < 30000);
