import {useCallback, useEffect, useState} from 'react';
import type {ReactNode} from 'react';
import {Link, useNavigate, useParams, useSearchParams} from 'react-router-dom';
import {acceptBooking, acceptReleasedMoney, cancelBooking, getBooking, isSandbox, releaseBooking, reportProblem, startPayment, subscribeToBooking, verifyPayment, naira} from '../lib/api';
import type {Booking as BookingT, ReleaseChecklist} from '../lib/api';
import {useLoad} from '../lib/hooks';
import PageBanner from '../components/PageBanner';
import StatusBadge from '../components/StatusBadge';
import {useSession} from '../components/session';
import {IconCheck} from '../components/Icons';

const steps = [['requested', 'Requested'], ['accepted', 'Accepted'], ['held', 'Paid and held'], ['released', 'Released'], ['settled', 'Settled']] as const;
const checks: [keyof ReleaseChecklist, string][] = [
  ['saw_it', 'I have seen the place in person'],
  ['matches', 'It matches the photos and the listing'],
  ['have_key', 'I have the key in my hand'],
  ['owner_confirmed', 'The owner or lister confirmed the rent and rules']];

function Note({kind = 'info', children}: {kind?: 'info' | 'ok' | 'error'; children: ReactNode}) {
  const cls = kind === 'ok' ? 'bg-panel text-primary' : kind === 'error' ? 'bg-white text-ink ring-1 ring-inset ring-accent' : 'bg-white text-ink ring-1 ring-inset ring-line';
  return <p role={kind === 'error' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${cls}`}>{children}</p>;
}

function Progress({status}: {status: string}) {
  const at = steps.findIndex(([k]) => k === status);
  const off = at < 0; // cancelled, disputed, refunded sit outside the happy path
  return (
    <ol className="grid grid-cols-5 gap-1" aria-label="Booking progress">
      {steps.map(([k, label], i) => {
        const done = !off && i <= at;
        return (
          <li key={k} className="text-center">
            <span className={`mx-auto mb-2 grid h-9 w-9 place-items-center rounded-full text-sm font-semibold transition ${done ? 'bg-primary text-white' : 'bg-panel text-soft'}`}>
              {done && i < at ? <IconCheck className="h-4 w-4" /> : i + 1}
            </span>
            <span className={`block text-xs sm:text-sm ${done ? 'font-semibold text-primary' : 'text-soft'}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

// A pretend Novac checkout for the sandbox. Real money never moves here.
function SandboxCheckout({b, reference, busy, onPay, onBack}: {b: BookingT; reference: string; busy: boolean; onPay: () => void; onBack: () => void}) {
  return (
    <div className="card grid gap-4 !p-6 ring-2 ring-accent">
      <div className="flex items-center justify-between gap-3">
        <h2 className="!mb-0 !text-xl">Novac checkout</h2>
        <span className="rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">Sandbox</span>
      </div>
      <p className="text-sm text-soft">Test mode. No real money moves. Use the Novac test card below.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium sm:col-span-2">Card number<input className="field" readOnly value="5555 5555 5555 4444" /></label>
        <label className="grid gap-1 text-sm font-medium">Expiry<input className="field" readOnly value="12/30" /></label>
        <label className="grid gap-1 text-sm font-medium">CVC<input className="field" readOnly value="123" /></label>
      </div>
      <p className="text-xs text-soft">Reference {reference}. Test PIN 1234, any 6-digit OTP.</p>
      <div className="flex flex-wrap gap-3">
        <button className="btn-accent" disabled={busy} onClick={onPay}>{busy ? 'Paying…' : `Pay ${naira(b.amount)}`}</button>
        <button className="btn-line" disabled={busy} onClick={onBack}>Back</button>
      </div>
    </div>
  );
}

export default function Booking() {
  const {id = ''} = useParams();
  const nav = useNavigate();
  const [q] = useSearchParams();
  const reference = q.get('reference') ?? '';
  const returnStatus = q.get('status') ?? '';
  const load = useCallback(() => getBooking(id), [id]);
  const {data: b, loading, error, reload} = useLoad(load);
  const user = useSession();
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');
  const [mode, setMode] = useState<'' | 'release' | 'problem'>('');
  const [checked, setChecked] = useState<ReleaseChecklist>({saw_it: false, matches: false, have_key: false, owner_confirmed: false});
  const [reason, setReason] = useState('');

  useEffect(() => subscribeToBooking(id, reload), [id, reload]);

  // Coming back from a live Novac payment: ask the server to check it. The sandbox shows its own checkout instead.
  useEffect(() => {
    if (!reference || returnStatus === 'simulated') return;
    verifyPayment(reference).then(() => { setNote('Payment confirmed. Your money is held by Dwell.'); nav(`/booking/${id}`, {replace: true}); reload(); }).catch(e => setErr((e as Error).message));
  }, [reference, returnStatus, id, nav, reload]);

  // Novac may not add ?reference= when it sends the renter back. If a payment was started, ask the server to check it anyway
  // (the webhook usually gets there first, then this page updates by itself).
  const pendingRef = b?.status === 'accepted' ? b.transactions.find(t => t.status === 'initiated')?.reference : undefined;
  useEffect(() => {
    if (!pendingRef || reference) return;
    let tries = 0;
    const check = () => verifyPayment(pendingRef, true).then((r: {status: string}) => { if (r.status !== 'accepted') { setNote('Payment confirmed. Your money is held by Dwell.'); reload(); } }).catch(() => {});
    check();
    const t = setInterval(() => { if (++tries > 20) clearInterval(t); else check(); }, 6000);
    return () => clearInterval(t);
  }, [pendingRef, reference, reload]);

  const run = async (fn: () => Promise<unknown>, done?: string) => {
    setBusy(true); setErr(''); setNote('');
    try { await fn(); if (done) setNote(done); setMode(''); reload(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); }
  };


  if (loading) return <div className="grid gap-4"><div className="skeleton h-40" /><div className="skeleton h-64" /></div>;
  if (error || !b) return <div className="card py-12 text-center"><h2>Booking not found</h2><p className="mb-5 text-soft">{error ?? 'It may have been removed.'}</p><Link to="/bookings" className="btn">Back to bookings</Link></div>;

  const isLister = user?.id === b.lister_id;
  const isRenter = user?.id === b.renter_id;
  const allChecked = Object.values(checked).every(Boolean);
  const showSandbox = !!reference && returnStatus === 'simulated' && b.status === 'accepted';

  return (
    <>
      <PageBanner eyebrow="Booking" title={b.property_title}>{b.property_area} · {b.room_type}</PageBanner>
      <div className="grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
        <div className="grid gap-5">
          <div className="card !p-6"><Progress status={b.status} /></div>

          {b.status === 'cancelled' && <Note>This booking was cancelled. Nothing was paid.</Note>}
          {b.status === 'refunded' && <Note kind="ok">Dwell returned {naira(b.amount)} to the renter.</Note>}
          {b.status === 'disputed' && <Note kind="error">Reported: “{b.dispute?.reason}”. The money is frozen and Dwell is looking into it.</Note>}
          {note && <Note kind="ok">{note}</Note>}
          {err && <Note kind="error">{err}</Note>}

          {showSandbox && <SandboxCheckout b={b} reference={reference} busy={busy} onBack={() => nav(`/booking/${id}`)} onPay={() => run(async () => { await verifyPayment(reference); nav(`/booking/${id}`, {replace: true}); }, 'Payment confirmed. Your money is held by Dwell.')} />}

          {!showSandbox && <div className="card grid gap-4 !p-6">
            <h2 className="!mb-0">What to do now</h2>
            {b.status === 'requested' && isLister && (
              <><p className="text-soft">{b.renter_name} wants this place. Accept so they can pay.</p>
                <div className="flex flex-wrap gap-3"><button className="btn" disabled={busy} onClick={() => run(() => acceptBooking(b.id), 'Request accepted. The renter can now pay.')}>Accept request</button>
                  <button className="btn-line" disabled={busy} onClick={() => run(() => cancelBooking(b.id))}>Decline</button></div></>)}
            {b.status === 'requested' && isRenter && (
              <><p className="text-soft">Waiting for {b.lister_name} to accept your request.</p>
                <button className="btn-line self-start" disabled={busy} onClick={() => run(() => cancelBooking(b.id))}>Cancel request</button></>)}
            {b.status === 'accepted' && isRenter && !showSandbox && (
              <><p className="text-soft">Accepted. Pay {naira(b.amount)} to Dwell. The lister is not paid until you release the money.</p>
                <div className="flex flex-wrap gap-3">
                  <button className="btn-accent" disabled={busy} onClick={() => run(async () => { const url = await startPayment(b.id); if (url.startsWith('/')) nav(url); else window.location.assign(url); })}>Pay {naira(b.amount)} with Novac</button>
                  <button className="btn-line" disabled={busy} onClick={() => run(() => cancelBooking(b.id))}>Cancel booking</button></div>
                {isSandbox && <p className="text-xs text-soft">Sandbox payment · settlement simulated</p>}</>)}
            {b.status === 'accepted' && isLister && (
              <><p className="text-soft">Waiting for the renter to pay. Nothing is paid to you yet.</p>
                <button className="btn-line self-start" disabled={busy} onClick={() => run(() => cancelBooking(b.id), 'Booking cancelled.')}>Cancel booking</button></>)}
            {b.status === 'held' && isRenter && mode === '' && (
              <><p className="text-soft">Your money is held. Visit the place and collect the key before you release it.</p>
                <div className="flex flex-wrap gap-3"><button className="btn" onClick={() => setMode('release')}>Release money</button>
                  <button className="btn-line" onClick={() => setMode('problem')}>Report a problem</button></div></>)}
            {b.status === 'held' && isLister && <p className="text-soft">The renter has paid and Dwell holds the money. You can accept it once they have the key and release it.</p>}

            {mode === 'release' && b.status === 'held' && (
              <fieldset className="grid gap-3">
                <legend className="mb-2 font-head font-semibold text-primary">Before you release, confirm all of these</legend>
                {checks.map(([k, label]) => (
                  <label key={k} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-panel/60 px-4 py-2 text-sm">
                    <input type="checkbox" className="h-5 w-5 accent-primary" checked={checked[k]} onChange={e => setChecked({...checked, [k]: e.target.checked})} />{label}
                  </label>))}
                <div className="flex flex-wrap gap-3">
                  <button className="btn" disabled={busy || !allChecked} onClick={() => run(() => releaseBooking(b.id, checked), 'Money released. Waiting for the lister to accept it.')}>Release {naira(b.amount)}</button>
                  <button className="btn-line" onClick={() => setMode('')}>Back</button></div>
              </fieldset>)}
            {mode === 'problem' && (
              <div className="grid gap-3">
                <label className="grid gap-1 text-sm font-medium">What went wrong?
                  <textarea className="field min-h-28" value={reason} onChange={e => setReason(e.target.value)} placeholder="For example: the room is not as shown in the photos." /></label>
                <div className="flex flex-wrap gap-3">
                  <button className="btn" disabled={busy || !reason.trim()} onClick={() => run(() => reportProblem(b.id, reason), 'Reported. The money is frozen.')}>Freeze money and report</button>
                  <button className="btn-line" onClick={() => setMode('')}>Back</button></div>
              </div>)}

            {b.status === 'released' && isLister && (
              <><p className="text-soft">{b.renter_name} released {naira(b.amount)}.</p>
                <button className="btn self-start" disabled={busy} onClick={() => run(() => acceptReleasedMoney(b.id), 'Money accepted. This booking is settled (simulated).')}>Accept money</button></>)}
            {b.status === 'released' && isRenter && <p className="text-soft">You released the money. Waiting for {b.lister_name} to accept it.</p>}
            {b.status === 'settled' && <Note kind="ok">Settled. The lister has accepted the money (simulated). Enjoy the new place.</Note>}
            {['cancelled', 'refunded', 'disputed'].includes(b.status) && <Link to="/bookings" className="btn-line self-start">Back to bookings</Link>}
          </div>}
        </div>

        <aside className="card grid gap-3 !p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-2"><h2 className="!mb-0">Summary</h2><StatusBadge status={b.status} /></div>
          <dl className="grid gap-2 text-sm">
            <div className="flex justify-between gap-3"><dt className="text-soft">Renter</dt><dd className="font-medium">{b.renter_name}</dd></div>
            <div className="flex justify-between gap-3"><dt className="text-soft">Lister</dt><dd className="font-medium">{b.lister_name}</dd></div>
            <div className="flex justify-between gap-3 border-t border-line pt-3"><dt className="text-soft">Total</dt><dd className="font-head text-xl font-bold text-primary">{naira(b.amount)}</dd></div>
            {b.transactions[0] && <div className="flex justify-between gap-3"><dt className="text-soft">Payment ref</dt><dd className="break-all text-right font-mono text-xs">{b.transactions[0].reference}</dd></div>}
          </dl>
          <p className="mt-2 text-xs text-soft">You are the {isLister ? 'lister' : isRenter ? 'renter' : 'Dwell admin (view only)'} on this booking.</p>
        </aside>
      </div>
    </>
  );
}
