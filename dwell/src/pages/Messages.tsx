import {useCallback, useEffect, useRef, useState} from 'react';
import type {FormEvent} from 'react';
import {Link} from 'react-router-dom';
import {answerOffer, getThreads, naira, sendMessage, sendOffer} from '../lib/api';
import {useLoad} from '../lib/hooks';
import PageBanner from '../components/PageBanner';
import {getRole, setRole} from '../components/demoRole';

const time = (n: number) => new Date(n).toLocaleTimeString('en-NG', {hour: 'numeric', minute: '2-digit'});

export default function Messages() {
  const {data: threads = [], loading, error, reload} = useLoad(getThreads);
  const [role, setR] = useState(getRole());
  const [open, setOpen] = useState('');
  const [text, setText] = useState('');
  const [price, setPrice] = useState('');
  const [offering, setOffering] = useState(false);
  const [err, setErr] = useState('');
  const end = useRef<HTMLDivElement>(null);

  const t = threads.find(x => x.id === open) ?? (window.matchMedia?.('(min-width:1024px)').matches ? threads[0] : undefined);
  const other = (x: {renter_name: string; lister_name: string}) => (role === 'lister' ? x.renter_name === 'You' ? 'Student' : x.renter_name : x.lister_name);
  const count = t?.messages.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({block: 'end'}); }, [count, t?.id]);

  const act = useCallback(async (fn: () => Promise<unknown>) => { setErr(''); try { await fn(); reload(); } catch (e) { setErr((e as Error).message); } }, [reload]);
  const send = (e: FormEvent) => { e.preventDefault(); if (!t || !text.trim()) return; const v = text; setText(''); act(() => sendMessage(t.id, v)); };
  const offer = (e: FormEvent) => { e.preventDefault(); if (!t) return; act(async () => { await sendOffer(t.id, Number(price)); setPrice(''); setOffering(false); }); };
  const switchRole = () => { const n = role === 'renter' ? 'lister' : 'renter'; setRole(n); setR(n); };

  return (
    <>
      <PageBanner eyebrow="Chat" title="Messages">Talk to the lister, ask questions and agree a price before you send a request.</PageBanner>
      {loading ? <div className="skeleton h-96" /> : error ? <p role="alert">{error}</p> : !threads.length ? (
        <div className="card py-14 text-center"><h2>No chats yet</h2><p className="mb-5 text-soft">Open a place and tap Chat to talk to the lister.</p><Link to="/explore" className="btn">Browse places</Link></div>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[18rem_1fr]">
          <ul className={`card grid content-start gap-1 !p-2 ${t ? 'hidden lg:grid' : ''}`} aria-label="Your chats">
            {threads.map(x => {
              const last = x.messages[x.messages.length - 1];
              return (
                <li key={x.id}>
                  <button onClick={() => setOpen(x.id)} aria-current={t?.id === x.id} className={`flex min-h-14 w-full items-center gap-3 rounded-xl p-3 text-left transition ${t?.id === x.id ? 'bg-panel' : 'hover:bg-panel/60'}`}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary font-head font-semibold text-white">{other(x).charAt(0)}</span>
                    <span className="min-w-0"><span className="block truncate font-semibold text-primary">{other(x)}</span><span className="block truncate text-xs text-soft">{x.title} · {last?.text}</span></span>
                  </button>
                </li>);
            })}
          </ul>

          {t && (
            <section className="card flex h-[34rem] max-h-[75vh] flex-col !p-0" aria-label={`Chat about ${t.title}`}>
              <header className="flex items-center gap-3 border-b border-line p-4">
                <button className="rounded-lg px-2 py-1 text-sm text-navy underline lg:hidden" onClick={() => setOpen('')}>Back</button>
                <div className="min-w-0 flex-1"><p className="truncate font-head font-semibold text-primary">{other(t)}</p><Link to={`/property/${t.property_id}`} className="text-xs text-navy underline">{t.title}</Link></div>
                <button className="text-xs text-soft underline underline-offset-4" onClick={switchRole}>Demo: as {role}</button>
              </header>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {t.messages.map(m => {
                  const mine = m.from === role;
                  return (
                    <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${mine ? 'rounded-br-md bg-primary text-white' : 'rounded-bl-md bg-panel text-ink'}`}>
                        {m.offer ? (
                          <div className="grid gap-2">
                            <p className={`text-xs font-semibold uppercase tracking-wide ${mine ? 'text-accent' : 'text-navy'}`}>Price offer</p>
                            <p className="font-head text-2xl font-bold">{naira(m.offer.amount)}</p>
                            {m.offer.status === 'pending' && !mine ? (
                              <div className="flex gap-2"><button className="btn-accent !px-4 !py-1.5 text-sm" onClick={() => act(() => answerOffer(t.id, m.id, true))}>Accept</button><button className="btn-line !px-4 !py-1.5 text-sm" onClick={() => act(() => answerOffer(t.id, m.id, false))}>Decline</button></div>
                            ) : <p className="text-xs opacity-80">{m.offer.status === 'pending' ? 'Waiting for a reply' : m.offer.status === 'accepted' ? 'Accepted. Send your request from the place page.' : 'Declined'}</p>}
                          </div>) : m.text}
                        <span className="mt-1 block text-[10px] opacity-60">{time(m.at)}</span>
                      </div>
                    </div>);
                })}
                <div ref={end} />
              </div>
              {err && <p role="alert" className="px-4 pb-2 text-sm text-ink">{err}</p>}
              {offering && role === 'renter' && (
                <form onSubmit={offer} className="flex gap-2 border-t border-line p-3">
                  <input className="field" type="number" min="1" inputMode="numeric" aria-label="Your price in naira" placeholder="Your price (₦)" value={price} onChange={e => setPrice(e.target.value)} autoFocus />
                  <button type="submit" className="btn-accent">Send offer</button>
                  <button type="button" className="btn-line" onClick={() => setOffering(false)}>Cancel</button>
                </form>)}
              <form onSubmit={send} className="flex gap-2 border-t border-line p-3">
                <input className="field" aria-label="Message" placeholder="Write a message" value={text} onChange={e => setText(e.target.value)} />
                {role === 'renter' && <button type="button" className="btn-line" onClick={() => setOffering(o => !o)}>Offer</button>}
                <button type="submit" className="btn" disabled={!text.trim()}>Send</button>
              </form>
            </section>)}
        </div>)}
    </>
  );
}
