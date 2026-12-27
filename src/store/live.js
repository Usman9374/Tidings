import { useMemo, useSyncExternalStore } from 'react';
import { db } from './db.js';
import { subscribeSession, currentId } from './session.js';

/**
 * Read from the records and stay up to date: the function runs again whenever
 * anything is written, in this tab or another. Screens read only through this.
 */
export function useLive(read, deps = []) {
  const version = useSyncExternalStore(db.subscribe, db.version);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(read, [version, ...deps]);
}

/** The signed-in person's profile, or null for a visitor. */
export function useMe() {
  const id = useSyncExternalStore(subscribeSession, currentId);
  return useLive(() => (id ? db.get('users', id) : null), [id]);
}
