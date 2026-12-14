import {useCallback, useEffect, useRef, useState} from 'react';
import type {FormEvent, KeyboardEvent} from 'react';
import {Link, useNavigate, useSearchParams} from 'react-router-dom';
import {MAX_FILE, answerOffer, createOffer, fileUrl, getRequests, getThreads, naira, requestRoom, sendFile, sendMessage, sendVoice, subscribeToMessages} from '../lib/api';
import type {Booking, Message, SendResult, Thread} from '../lib/api';
import {silently} from '../lib/busy';
import {chatHint} from '../lib/chatRules';
import {useSession} from '../components/session';
import PageBanner from '../components/PageBanner';
import StatusBadge from '../components/StatusBadge';
import {IconClip, IconFile, IconLock, IconMic, IconSend} from '../components/Icons';

const PAID = ['held', 'released', 'settled', 'disputed'];
const clock = (n: number) => new Date(n).toLocaleTimeString('en-NG', {hour: 'numeric', minute: '2-digit'});
const day = (n: number) => {
  const d = new Date(n), t = new Date();
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, t)) return 'Today';
  if (same(d, new Date(t.getTime() - 864e5))) return 'Yesterday';
  return d.toLocaleDateString('en-NG', {day: 'numeric', month: 'short', year: 'numeric'});
};
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

function Avatar({name, size = 'h-10 w-10'}: {name: string; size?: string}) {
  return <span className={`grid ${size} shrink-0 place-items-center rounded-full bg-primary font-head font-semibold text-white`} aria-hidden="true">{name.charAt(0).toUpperCase()}</span>;
}

function useFile(path: string) {
  const [url, setUrl] = useState('');
  const [bad, setBad] = useState(false);
  useEffect(() => { let off = false; fileUrl(path).then(u => { if (!off) setUrl(u); }).catch(() => { if (!off) setBad(true); }); return () => { off = true; }; }, [path]);
  return {url, bad};
}

function Attached({m, mine}: {m: Message; mine: boolean}) {
  const a = m.attachment!;
  const {url, bad} = useFile(a.path);
  if (bad) return <p className="text-sm opacity-80">This file is no longer available.</p>;
  if (!url) return <div className="skeleton h-24 w-48 !rounded-xl" />;
  if (a.kind === 'image') return <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open photo ${a.name}`}><img src={url} alt={a.name} loading="lazy" className="max-h-64 rounded-xl object-cover" /></a>;
  if (a.kind === 'audio') return <div><p className="mb-1 text-xs font-semibold opacity-80">Voice note{a.secs ? ` · ${mmss(a.secs)}` : ''}</p><audio controls preload="metadata" src={url} className="h-10 w-56 max-w-full" /></div>;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-2 ${mine ? 'bg-white/15' : 'bg-panel'}`}>
      <IconFile className="h-6 w-6 shrink-0" /><span className="min-w-0 truncate text-sm font-medium">{a.name}</span>
    </a>
  );
}

function OfferCard({m, t, me, booking, onDone}: {m: Message; t: Thread; me: string; booking?: Booking; onDone: () => void}) {
  const nav = useNavigate();
  const o = m.offer!;
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const mineOffer = o.proposer_id === me;
  const iAmRenter = t.renter_id === me;
  const run = (fn: () => Promise<unknown>) => { setBusy(true); setErr(''); fn().then(onDone).catch(e => setErr((e as Error).message)).finally(() => setBusy(false)); };
  const live = booking && !['cancelled', 'refunded'].includes(booking.status);
  return (
    <div className="w-64 max-w-full rounded-2xl border border-accent/60 bg-white p-4 text-ink shadow-sm">
      <p className="text-xs font-semibold uppercase tracking-wide text-navy">Price offer from {t.lister_name}</p>
      <p className="mt-1 font-head text-3xl font-bold text-primary">{naira(o.amount)}</p>
      {t.total > o.amount && <p className="text-xs text-soft">Listed at <span className="line-through">{naira(t.total)}</span> · you save {naira(t.total - o.amount)}</p>}
      <div className="mt-3">
        {o.status === 'pending' && iAmRenter && (
          <div className="flex gap-2"><button className="btn-accent !min-h-10 flex-1 !px-3 text-sm" disabled={busy} onClick={() => run(() => answerOffer(o.id, true))}>Accept</button><button className="btn-line !min-h-10 flex-1 !px-3 text-sm" disabled={busy} onClick={() => run(() => answerOffer(o.id, false))}>Decline</button></div>)}
        {o.status === 'pending' && !iAmRenter && <p className="rounded-lg bg-panel px-3 py-2 text-xs text-primary">Waiting for {t.renter_name} to answer.</p>}
        {o.status === 'declined' && <p className="rounded-lg bg-panel px-3 py-2 text-xs text-soft">{mineOffer ? 'Not accepted or replaced.' : 'You declined, or it was replaced.'}</p>}
        {o.status === 'accepted' && (live
          ? <Link to={`/booking/${booking!.id}`} className="btn !min-h-10 w-full text-sm">View booking</Link>
          : iAmRenter
            ? <button className="btn-accent !min-h-10 w-full text-sm" disabled={busy} onClick={() => run(async () => { nav('/booking/' + await requestRoom(t.room_id, o.id)); })}>Request at {naira(o.amount)}</button>
            : <p className="rounded-lg bg-panel px-3 py-2 text-xs text-primary">Accepted. The renter can now send a request at this price.</p>)}
      </div>
      {err && <p role="alert" className="mt-2 text-xs text-ink">{err}</p>}
    </div>
  );
}

function Composer({t, me, paid, onSent, onError}: {t: Thread; me: string; paid: boolean; onSent: () => void; onError: (m: string) => void}) {
  const isLister = t.lister_id === me;
  const [text, setText] = useState('');
  const [busy, setBusy] = useState('');
  const [offer, setOffer] = useState<string | null>(null);
  const [rec, setRec] = useState<{secs: number} | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const mr = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval>>();
  const cancelled = useRef(false);
  const hint = text ? chatHint(text, paid) : null;

  const settle = (r: SendResult) => { if (r.sent) onSent(); else onError(r.reason); };
  const guard = async (label: string, fn: () => Promise<void>) => { setBusy(label); onError(''); try { await fn(); } catch (e) { onError((e as Error).message); } finally { setBusy(''); } };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const v = text.trim();
    if (!v || busy) return;
    guard('Sending', async () => { const r = await sendMessage(t.id, v); if (r.sent) setText(''); settle(r); });
  };
  const key = (e: KeyboardEvent<HTMLTextAreaElement>) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); } };
  const pick = (f?: File | null) => { if (f) guard('Uploading', async () => settle(await sendFile(t.id, f))); if (file.current) file.current.value = ''; };

  const stopTracks = () => { mr.current?.stream.getTracks().forEach(x => x.stop()); clearInterval(timer.current); };
  useEffect(() => () => { cancelled.current = true; if (mr.current?.state === 'recording') mr.current.stop(); stopTracks(); }, []);

  const start = async () => {
    onError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') return onError('Voice notes are not supported in this browser.');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find(x => MediaRecorder.isTypeSupported(x));
      const r = new MediaRecorder(stream, type ? {mimeType: type} : undefined);
      chunks.current = []; cancelled.current = false; mr.current = r;
      const t0 = Date.now();
      r.ondataavailable = ev => { if (ev.data.size) chunks.current.push(ev.data); };
      r.onstop = () => {
        const secs = (Date.now() - t0) / 1000;
        stopTracks(); setRec(null);
        if (cancelled.current || secs < 1) return;
        const blob = new Blob(chunks.current, {type: r.mimeType || 'audio/webm'});
        guard('Sending voice note', async () => settle(await sendVoice(t.id, blob, secs)));
      };
      r.start();
      setRec({secs: 0});
      timer.current = setInterval(() => { const s = (Date.now() - t0) / 1000; setRec({secs: s}); if (s >= 120 && r.state === 'recording') r.stop(); }, 250);
    } catch { onError('Allow the microphone to send a voice note.'); }
  };
  const finish = (send: boolean) => { cancelled.current = !send; if (mr.current?.state === 'recording') mr.current.stop(); };

  const sendOfferNow = (e: FormEvent) => { e.preventDefault(); guard('Sending offer', async () => { await createOffer(t.id, Number(offer)); setOffer(null); onSent(); }); };

  if (rec) {
    return (
      <div className="flex items-center gap-3 border-t border-line p-3" role="status" aria-label="Recording a voice note">
        <span className="h-3 w-3 animate-pulse rounded-full bg-accent" aria-hidden="true" />
        <span className="font-head font-semibold text-primary">{mmss(rec.secs)}</span>
        <span className="flex-1 text-sm text-soft">Recording… up to 2 minutes</span>
        <button className="btn-line !min-h-11" onClick={() => finish(false)}>Cancel</button>
        <button className="btn !min-h-11" onClick={() => finish(true)}>Send</button>
      </div>
    );
  }

  return (
    <div className="border-t border-line bg-white">
      {isLister && offer !== null && (
        <form onSubmit={sendOfferNow} className="grid gap-2 border-b border-line bg-panel/60 p-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
          <label className="grid gap-1 text-sm font-medium">Your offer (₦)<input className="field" type="number" inputMode="numeric" min="1" max={t.total} value={offer} onChange={e => setOffer(e.target.value)} autoFocus />
            <span className="text-xs font-normal text-soft">Listed price {naira(t.total)}. An offer can only be lower.</span></label>
          <button type="submit" className="btn-accent" disabled={!!busy || !Number(offer)}>Send offer</button>
          <button type="button" className="btn-line" onClick={() => setOffer(null)}>Cancel</button>
        </form>)}
      {hint && <p role="status" className="bg-panel px-4 py-2 text-xs font-medium text-primary">{hint} This message will be blocked.</p>}
      {busy && <p role="status" className="px-4 pt-2 text-xs text-soft">{busy}…</p>}
      <form onSubmit={submit} className="flex items-end gap-2 p-3">
        <input ref={file} type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,.doc,.docx" onChange={e => pick(e.target.files?.[0])} />
        <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-navy hover:bg-panel" aria-label={`Attach a photo or file, up to ${MAX_FILE / 1024 / 1024} MB`} onClick={() => file.current?.click()} disabled={!!busy}><IconClip className="h-5 w-5" /></button>
        {isLister && <button type="button" className="btn-line !min-h-11 shrink-0 !px-3 text-sm" onClick={() => setOffer(String(t.total))} disabled={!!busy}>Send offer</button>}
        <textarea className="field !min-h-11 flex-1 resize-none py-2.5" rows={1} maxLength={2000} aria-label="Message" placeholder="Write a message" value={text} onChange={e => setText(e.target.value)} onKeyDown={key}
          onInput={e => { const el = e.currentTarget; el.style.height = 'auto'; el.style.height = Math.min(el.scrollHeight, 120) + 'px'; }} />
        {text.trim()
          ? <button type="submit" className="btn grid !h-11 !min-h-11 w-11 shrink-0 place-items-center !px-0" aria-label="Send message" disabled={!!busy}><IconSend className="h-5 w-5" /></button>
          : <button type="button" className="btn grid !h-11 !min-h-11 w-11 shrink-0 place-items-center !px-0" aria-label="Record a voice note" onClick={start} disabled={!!busy}><IconMic className="h-5 w-5" /></button>}
      </form>
    </div>
  );
}

export default function Messages() {
  const user = useSession();
  const [params] = useSearchParams();
  const [threads, setThreads] = useState<Thread[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(params.get('chat') ?? '');
  const [notice, setNotice] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const me = user?.id ?? '';

  const load = useCallback(async (quiet = false) => {
    const go = () => Promise.all([getThreads(), getRequests()]);
    try { const [a, b] = await (quiet ? silently(go) : go()); setThreads(a); setBookings(b); setError(''); }
    catch (e) { setError((e as Error).message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => subscribeToMessages(() => load(true)), [load]);
  useEffect(() => { const f = () => load(); window.addEventListener('dwell-online', f); return () => window.removeEventListener('dwell-online', f); }, [load]);

  const t = threads.find(x => x.id === open) ?? (window.matchMedia?.('(min-width:1024px)').matches ? threads[0] : undefined);
  const other = (x: Thread) => (x.renter_id === me ? x.lister_name : x.renter_name);
  const booking = t ? bookings.find(b => b.room_id === t.room_id && b.renter_id === t.renter_id && !['cancelled', 'refunded'].includes(b.status)) : undefined;
  const paid = !!booking && PAID.includes(booking.status);
  const count = t?.messages.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({block: 'end'}); }, [count, t?.id]);
  useEffect(() => { setNotice(''); }, [t?.id]);

  return (
    <>
      <PageBanner eyebrow="Chat" title="Messages">Ask questions, agree a price, share photos and files. Chats are kept on Dwell to keep everyone safe.</PageBanner>
      {loading ? <div className="skeleton h-96" /> : error ? <p role="alert" className="card">{error}</p> : !threads.length ? (
        <div className="card py-14 text-center"><h2>No chats yet</h2><p className="mb-5 text-soft">Open a place and tap Chat to talk to the lister.</p><Link to="/explore" className="btn">Browse places</Link></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[19rem_1fr]">
          <ul className={`card grid content-start gap-1 !p-2 ${t ? 'hidden lg:grid' : ''}`} aria-label="Your chats">
            {threads.map(x => {
              const last = x.messages[x.messages.length - 1];
              const preview = last ? (last.offer ? `Offer ${naira(last.offer.amount)}` : last.attachment ? (last.attachment.kind === 'audio' ? 'Voice note' : last.attachment.kind === 'image' ? 'Photo' : last.attachment.name) : last.text) : 'No messages yet';
              return (
                <li key={x.id}>
                  <button onClick={() => setOpen(x.id)} aria-current={t?.id === x.id} className={`flex min-h-16 w-full items-center gap-3 rounded-xl p-3 text-left transition ${t?.id === x.id ? 'bg-panel' : 'hover:bg-panel/60'}`}>
                    <Avatar name={other(x)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2"><span className="truncate font-semibold text-primary">{other(x)}</span>{last && <span className="shrink-0 text-[11px] text-soft">{clock(last.at)}</span>}</span>
                      <span className="block truncate text-xs text-navy">{x.title}</span>
                      <span className="block truncate text-xs text-soft">{preview}</span>
                    </span>
                  </button>
                </li>);
            })}
          </ul>

          {t && (
            <section className="card flex h-[40rem] max-h-[80vh] flex-col overflow-hidden !p-0" aria-label={`Chat about ${t.title}`}>
              <header className="flex items-center gap-3 border-b border-line p-3 sm:p-4">
                <button className="grid h-11 w-11 place-items-center rounded-full text-xl text-navy hover:bg-panel lg:hidden" onClick={() => setOpen('')} aria-label="Back to chats">‹</button>
                <Avatar name={other(t)} size="h-11 w-11" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-head font-semibold text-primary">{other(t)}</p>
                  <Link to={`/property/${t.room_id}`} className="block truncate text-xs text-navy underline underline-offset-2">{t.title} · {naira(t.total)}</Link>
                </div>
                {booking && <Link to={`/booking/${booking.id}`} className="shrink-0" aria-label="Open booking"><StatusBadge status={booking.status} /></Link>}
              </header>

              <p className="flex items-start gap-2 bg-panel px-4 py-2 text-xs text-primary"><IconLock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{paid ? 'Your payment is held on Dwell, so you can now arrange to see the place. Chats are monitored: no phone numbers, links or payment outside Dwell.' : 'Chats are monitored. Pay on Dwell first, then arrange to see the place. No phone numbers, links or payment outside Dwell.'}</span></p>

              <div className="flex-1 space-y-1 overflow-y-auto bg-panel/30 p-4" role="log" aria-live="polite" aria-label="Messages">
                {t.messages.length === 0 && <p className="py-10 text-center text-sm text-soft">Say hello. Ask about the room, the area or the price.</p>}
                {t.messages.map((m, i) => {
                  const mine = m.sender_id === me;
                  const prev = t.messages[i - 1];
                  const newDay = !prev || day(prev.at) !== day(m.at);
                  const first = !prev || prev.sender_id !== m.sender_id || newDay;
                  return (
                    <div key={m.id}>
                      {newDay && <p className="my-3 text-center"><span className="rounded-full bg-white px-3 py-1 text-[11px] font-medium text-soft ring-1 ring-line">{day(m.at)}</span></p>}
                      <div className={`flex ${mine ? 'justify-end' : 'justify-start'} ${first ? 'mt-3' : 'mt-0.5'}`}>
                        <div className={`max-w-[85%] sm:max-w-[75%] ${m.offer ? '' : `rounded-2xl px-3.5 py-2 text-sm ${mine ? `bg-primary text-white ${first ? 'rounded-br-md' : ''}` : `bg-white text-ink ring-1 ring-line ${first ? 'rounded-bl-md' : ''}`}`}`}>
                          {m.offer ? <OfferCard m={m} t={t} me={me} booking={booking} onDone={() => load(true)} /> : (
                            <div className="grid gap-1.5">
                              {m.attachment && <Attached m={m} mine={mine} />}
                              {m.text && <p className="whitespace-pre-wrap break-words">{m.text}</p>}
                              <span className={`justify-self-end text-[10px] ${mine ? 'text-white/70' : 'text-soft'}`}>{clock(m.at)}</span>
                            </div>)}
                        </div>
                      </div>
                    </div>);
                })}
                <div ref={end} />
              </div>

              {notice && <p role="alert" className="flex items-start justify-between gap-3 border-t border-accent bg-white px-4 py-2 text-sm text-ink"><span>{notice}</span><button className="shrink-0 text-xs underline" onClick={() => setNotice('')}>Dismiss</button></p>}
              <Composer t={t} me={me} paid={paid} onSent={() => { setNotice(''); load(true); }} onError={setNotice} />
            </section>)}
        </div>)}
    </>
  );
}
