import {useSyncExternalStore} from 'react';

// Tracks what the network is doing, so one overlay can show "loading" or "not connected" on every page.
type State = {pending: number; failed: boolean; offline: boolean; pulse: boolean};
let state: State = {pending: 0, pulse: false, failed: false, offline: typeof navigator !== 'undefined' && navigator.onLine === false};
const subs = new Set<() => void>();
const set = (p: Partial<State>) => { state = {...state, ...p}; subs.forEach(f => f()); };

// Call before a request. Call the returned function when it finishes.
export function track() {
  set({pending: state.pending + 1});
  let done = false;
  return (ok: boolean) => {
    if (done) return;
    done = true;
    set({pending: Math.max(0, state.pending - 1), failed: ok ? false : state.failed});
  };
}
// A short "page is changing" signal, so moving between pages always shows the loading animation.
let pulseTimer: ReturnType<typeof setTimeout> | undefined;
export function pulse(ms = 800) {
  clearTimeout(pulseTimer);
  set({pulse: true});
  pulseTimer = setTimeout(() => set({pulse: false}), ms);
}
// Background refreshes (new chat messages, payment checks) should not blur the whole page.
let quiet = 0;
export const isQuiet = () => quiet > 0;
export async function silently<T>(fn: () => Promise<T>): Promise<T> {
  quiet++;
  try { return await fn(); } finally { quiet--; }
}
export const markFailed = () => set({failed: true});
export const clearFailed = () => set({failed: false});

if (typeof window !== 'undefined') {
  window.addEventListener('offline', () => set({offline: true}));
  window.addEventListener('online', () => { set({offline: false, failed: false}); window.dispatchEvent(new Event('dwell-online')); });
}

const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
export const useNetwork = () => useSyncExternalStore(subscribe, () => state, () => state);
