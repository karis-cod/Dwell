import {useCallback, useEffect, useRef, useState} from 'react';
import {useLocation, useNavigate} from 'react-router-dom';
import AuthForm from './AuthForm';
import {useAuth} from './session';

const SHOWN = 'dwell-gate-shown';
const WAIT_MS = 15000;

// Pops the sign up form up when a visitor who is not signed in:
//  1. taps a place (they are sent there right after signing up), or
//  2. has been on the site for 15 seconds without signing up (once per visit).
export default function AuthGate() {
  const {user, ready} = useAuth();
  const {pathname} = useLocation();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState<'place' | 'time'>('time');
  const target = useRef<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLElement | null>(null);
  const onAuthPage = pathname === '/auth';

  const show = useCallback((reason: 'place' | 'time') => {
    back.current = document.activeElement as HTMLElement | null;
    setWhy(reason);
    setOpen(true);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    target.current = null;
    back.current?.focus?.();
  }, []);

  // 1. Tapping a place while signed out.
  useEffect(() => {
    if (user || !ready || onAuthPage) return;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const a = (e.target as Element | null)?.closest?.('a[href^="/property/"]') as HTMLAnchorElement | null;
      if (!a) return;
      e.preventDefault();
      e.stopPropagation();
      target.current = a.getAttribute('href');
      try { sessionStorage.setItem(SHOWN, '1'); } catch { /* ignore */ }
      show('place');
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [user, ready, onAuthPage, show]);

  // 2. Fifteen seconds on the site, once per visit.
  useEffect(() => {
    if (user || !ready || onAuthPage) return;
    let seen = false;
    try { seen = sessionStorage.getItem(SHOWN) === '1'; } catch { /* ignore */ }
    if (seen) return;
    const t = setTimeout(() => {
      try { sessionStorage.setItem(SHOWN, '1'); } catch { /* ignore */ }
      show('time');
    }, WAIT_MS);
    return () => clearTimeout(t);
  }, [user, ready, onAuthPage, pathname, show]);

  // Dialog behaviour: Escape closes, Tab stays inside, the page behind does not scroll.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    box.current?.querySelector<HTMLElement>('input,button')?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab' || !box.current) return;
      const f = [...box.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled])')];
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.body.style.overflow = prev; document.removeEventListener('keydown', key); };
  }, [open, close]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-end bg-primary/70 p-0 backdrop-blur-sm sm:place-items-center sm:p-4" onMouseDown={e => { if (e.target === e.currentTarget) close(); }}>
      <div ref={box} role="dialog" aria-modal="true" aria-labelledby="gate-title" className="slide-in max-h-[92vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-6 shadow-2xl sm:rounded-3xl sm:p-8">
        <div className="mb-4 flex items-start justify-between gap-3">
          <p id="gate-title" className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">
            {why === 'place' ? 'Sign up to see this place' : 'Join Dwell'}
          </p>
          <button onClick={close} aria-label="Close" className="grid h-11 w-11 place-items-center rounded-full text-xl text-soft hover:bg-panel">×</button>
        </div>
        <AuthForm compact onDone={() => { const to = target.current; setOpen(false); target.current = null; if (to) nav(to); }} />
        <button onClick={close} className="mt-3 min-h-11 w-full text-sm font-medium text-navy underline underline-offset-4">Not now, keep browsing</button>
      </div>
    </div>
  );
}
