// Tidings — the stickers somebody has made from their own pictures, kept on this
// device so they can be used again on the next letter.

const KEY = 'tidings.stickers.v1:';
const MOST = 60;
const store = () => { try { return window.localStorage; } catch (err) { return null; } };
const ok = (s) => s && typeof s === 'object' && /^media:[\w-]+$/.test(s.src || '') && s.aspect > 0;

export function myStickers(owner) {
  const ls = store();
  try { const l = JSON.parse((ls && ls.getItem(KEY + (owner || 'guest'))) || '[]'); return Array.isArray(l) ? l.filter(ok) : []; } catch (err) { return []; }
}

function put(owner, list) {
  const ls = store();
  try { if (ls) ls.setItem(KEY + (owner || 'guest'), JSON.stringify(list.slice(0, MOST))); } catch (err) { /* storage refused: it is still on the letter */ }
  return list;
}

export const keepSticker = (owner, s) => put(owner, [s].concat(myStickers(owner).filter((o) => o.src !== s.src)));
export const forgetSticker = (owner, src) => put(owner, myStickers(owner).filter((o) => o.src !== src));
