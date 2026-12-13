import {useSyncExternalStore} from 'react';
import {setRole} from './demoRole';
import type {Role} from './demoRole';

// Demo sign-in: remembers who "signed in" on this device. Nothing is checked or sent anywhere.
// Blessed swaps this for Supabase Auth later; keep these four names so the screens do not change.
export type SessionUser = {name: string; email: string; phone?: string; role: Role};

const KEY = 'dwell-demo-user';
const EVENT = 'dwell-session';

export function getUser(): SessionUser | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

function notify() {
  window.dispatchEvent(new Event(EVENT));
}

export function signIn(user: SessionUser) {
  try {
    localStorage.setItem(KEY, JSON.stringify(user));
  } catch {
    // Storage blocked: the demo still works until the page reloads.
  }
  setRole(user.role);
  notify();
}

export function signOut() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
  notify();
}

// Re-renders the component when someone signs in or out (also across browser tabs).
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener('storage', cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener('storage', cb);
  };
};
let last: string | null = null;
let lastUser: SessionUser | null = null;
const snapshot = () => {
  let raw: string | null = null;
  try { raw = localStorage.getItem(KEY); } catch { /* ignore */ }
  if (raw !== last) { last = raw; lastUser = getUser(); }
  return lastUser;
};
export const useSession = () => useSyncExternalStore(subscribe, snapshot, () => null);
