import {useEffect, useRef, useState} from 'react';
import {useLocation} from 'react-router-dom';
import {pulse, useNetwork} from '../lib/busy';

const SHOW_AFTER = 350;   // quick background requests never flash the overlay
const MIN_VISIBLE = 500;  // once shown, stay long enough to look calm
const OOPS_AFTER = 5000;  // offline this long: say so clearly
const SLOW_AFTER = 12000;

// The Dwell logo with a ring that turns around it, over a blurred page.
export function Spinner({size = 72, still = false}: {size?: number; still?: boolean}) {
  const ring = size + 28;
  return (
    <div className="relative grid place-items-center" style={{width: ring, height: ring}} aria-hidden="true">
      <svg viewBox="0 0 100 100" className={`absolute inset-0 ${still ? '' : 'dwell-ring'}`}>
        <circle cx="50" cy="50" r="46" fill="none" strokeWidth="5" className="stroke-primary/15" />
        {!still && <circle cx="50" cy="50" r="46" fill="none" strokeWidth="5" strokeLinecap="round" strokeDasharray="72 217" className="stroke-accent" />}
      </svg>
      <img src="/favicon.svg" alt="" width={size} height={size} className="rounded-2xl shadow-lg shadow-primary/30" />
    </div>
  );
}

export default function LoadingOverlay() {
  const {pending, failed, offline, pulse: moving} = useNetwork();
  const {pathname} = useLocation();
  const [shown, setShown] = useState(false);
  const [oops, setOops] = useState(false);
  const [slow, setSlow] = useState(false);
  const since = useRef(0);
  const shownOnce = useRef(false);
  const retry = useRef<HTMLButtonElement>(null);

  // Every time the page changes (and when the site first opens) the animation plays for a moment.
  useEffect(() => { pulse(shownOnce.current ? 800 : 1100); shownOnce.current = true; }, [pathname]);

  const busy = pending > 0;
  const active = busy || offline || failed || moving;

  // Show after a short delay, hide after a minimum time.
  useEffect(() => {
    if (active && !shown) {
      const t = setTimeout(() => { since.current = Date.now(); setShown(true); }, offline || moving ? 0 : SHOW_AFTER);
      return () => clearTimeout(t);
    }
    if (!active && shown) {
      const t = setTimeout(() => setShown(false), Math.max(0, MIN_VISIBLE - (Date.now() - since.current)));
      return () => clearTimeout(t);
    }
  }, [active, shown, offline, moving]);

  // No internet for a while (or the server cannot be reached): switch to the "Oops" message.
  useEffect(() => {
    if (!(offline || failed)) { setOops(false); return; }
    const t = setTimeout(() => setOops(true), offline ? OOPS_AFTER : 1200);
    return () => clearTimeout(t);
  }, [offline, failed]);

  useEffect(() => {
    if (!busy || offline) { setSlow(false); return; }
    const t = setTimeout(() => setSlow(true), SLOW_AFTER);
    return () => clearTimeout(t);
  }, [busy, offline]);

  useEffect(() => { if (shown && oops) retry.current?.focus(); }, [shown, oops]);

  if (!shown) return null;

  return (
    <div className="fixed inset-0 z-[100] grid place-items-center bg-cream/50 p-4 backdrop-blur-md" role={oops ? 'alertdialog' : 'status'} aria-live={oops ? 'assertive' : 'polite'} aria-label={oops ? 'No connection' : 'Loading'}>
      {oops ? (
        <div className="slide-in w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl shadow-primary/20">
          <div className="mb-5 grid place-items-center"><Spinner still /></div>
          <h2 className="!mb-2 !text-2xl">{offline ? 'Oops, you are not connected' : 'Oops, we cannot reach Dwell'}</h2>
          <p className="mb-6 text-soft">{offline ? 'Check your internet and try again. We will carry on by ourselves when you are back online.' : 'The connection is weak or the server is busy. Try again in a moment.'}</p>
          <button ref={retry} className="btn w-full" disabled={offline} onClick={() => { if (navigator.onLine) location.reload(); }}>
            {offline ? 'Waiting for internet…' : 'Try again'}
          </button>
        </div>
      ) : (
        <div className="grid place-items-center gap-5 text-center">
          <Spinner size={84} />
          <p className="font-head font-semibold text-primary">
            {offline ? 'No internet. Reconnecting…' : slow ? 'Still loading. Your connection looks slow.' : 'Loading…'}
          </p>
        </div>
      )}
    </div>
  );
}
