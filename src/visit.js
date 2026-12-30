// Tidings — this visit. One number, new every time the site is opened and the
// same until it is closed or refreshed: what is chosen by it is different each
// time you come, and holds still while you are here.

const fresh = () => { try { return crypto.getRandomValues(new Uint32Array(1))[0]; } catch (err) { return Math.floor(Math.random() * 2 ** 32); } };

export const VISIT = fresh();
