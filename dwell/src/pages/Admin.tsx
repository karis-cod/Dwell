import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import {decideListing, decideVerification, fileUrl, getAllListings, getDocUrl, getFlags, getRequests, getThreads, getVerifications, markFlagReviewed, naira, resolveDispute, total, type Attachment, type Thread} from '../lib/api';
import {useLoad} from '../lib/hooks';
import PageBanner from '../components/PageBanner';
import StatusBadge from '../components/StatusBadge';

const tabs = ['Verify users', 'Listings', 'Disputes', 'Payments', 'Chat monitor'] as const;
type Tab = (typeof tabs)[number];

function Media({a}: {a: Attachment}) {
  const [u, setU] = useState('');
  useEffect(() => { let on = true; fileUrl(a.path).then(x => on && setU(x ?? '')); return () => { on = false; }; }, [a.path]);
  if (!u) return <span className="text-xs text-soft">Loading file…</span>;
  if (a.kind === 'image') return <a href={u} target="_blank" rel="noopener noreferrer"><img src={u} alt={a.name} className="max-h-40 rounded-lg" /></a>;
  if (a.kind === 'audio') return <audio controls src={u} className="h-10 max-w-full" />;
  return <a href={u} target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-navy underline underline-offset-4">{a.name}</a>;
}

function ChatMonitor({run}: {run: (fn: () => Promise<unknown>, r: () => void) => void}) {
  const t = useLoad(getThreads), f = useLoad(getFlags);
  const [open, setOpen] = useState<Thread | null>(null);
  const reasons: Record<string, string> = {contact: 'Contact details', payment: 'Off-platform payment', meet_first: 'Meeting before paying', too_many: 'Repeated attempts'};
  const threads = [...(t.data ?? [])].sort((a, b) => (b.messages[b.messages.length - 1]?.at ?? 0) - (a.messages[a.messages.length - 1]?.at ?? 0));
  const who = (th: Thread, id: string) => (id === th.renter_id ? th.renter_name : th.lister_name);
  if (t.loading || f.loading) return <div className="skeleton h-40" />;
  const unseen = (f.data ?? []).filter(x => !x.reviewed);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section>
        <h2 className="mb-3 font-head text-lg font-semibold text-primary">Blocked messages ({unseen.length} new)</h2>
        {!f.data?.length ? <Empty text="Nobody has tried to break the chat rules." /> : (
          <div className="grid gap-3">{f.data.map(x => (
            <div key={x.id} className={`card grid gap-2 ${x.reviewed ? 'opacity-60' : ''}`}>
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-panel px-3 py-1 text-xs font-semibold text-primary">{reasons[x.reason] ?? x.reason}</span><span className="text-xs text-soft">{new Date(x.created_at).toLocaleString()}</span></div>
              <p className="text-sm"><strong>{x.user_name}</strong>: “{x.body}”</p>
              <div className="flex gap-2">
                <button className="btn-line" onClick={() => { const th = threads.find(z => z.id === x.conversation_id); if (th) setOpen(th); }}>Open chat</button>
                {!x.reviewed && <button className="btn-line" onClick={() => run(() => markFlagReviewed(x.id), f.reload)}>Mark reviewed</button>}
              </div>
            </div>))}</div>)}
      </section>
      <section>
        <h2 className="mb-3 font-head text-lg font-semibold text-primary">All conversations ({threads.length})</h2>
        {!threads.length ? <Empty text="No conversations yet." /> : (
          <div className="grid gap-2">{threads.map(th => (
            <button key={th.id} onClick={() => setOpen(th)} className={`card text-left ${open?.id === th.id ? 'ring-2 ring-accent' : ''}`}>
              <p className="font-head font-semibold text-primary">{th.title}</p>
              <p className="text-sm text-soft">{th.renter_name} and {th.lister_name} · {th.messages.length} messages</p>
            </button>))}</div>)}
        {open && (
          <div className="card mt-4 grid max-h-[32rem] gap-3 overflow-y-auto">
            <div className="flex items-center justify-between"><p className="font-head font-semibold text-primary">{open.title}</p><button className="text-sm text-soft underline" onClick={() => setOpen(null)}>Close</button></div>
            {open.messages.map(m => (
              <div key={m.id} className="rounded-xl bg-panel px-3 py-2 text-sm">
                <p className="text-xs text-soft">{who(open, m.sender_id)} · {new Date(m.at).toLocaleString()}</p>
                {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                {m.offer && <p className="font-semibold text-primary">Offer {naira(m.offer.amount)} ({m.offer.status})</p>}
                {m.attachment && <Media a={m.attachment} />}
              </div>))}
          </div>)}
      </section>
    </div>
  );
}

function Empty({text}: {text: string}) { return <div className="card py-10 text-center text-soft">{text}</div>; }

export default function Admin() {
  const v = useLoad(getVerifications), l = useLoad(getAllListings), b = useLoad(getRequests);
  const [tab, setTab] = useState<Tab>('Verify users');
  const [err, setErr] = useState('');
  const run = (fn: () => Promise<unknown>, r: () => void) => { setErr(''); fn().then(r).catch(e => setErr((e as Error).message)); };

  const pendingV = v.data?.filter(x => x.status === 'pending') ?? [];
  const open = (path: string) => getDocUrl(path).then(u => (u ? window.open(u, '_blank', 'noopener') : setErr('That file is not available.')));
  const pendingL = l.data?.filter(x => x.status === 'pending') ?? [];
  const disputes = b.data?.filter(x => x.status === 'disputed' && x.dispute) ?? [];
  const held = b.data?.filter(x => x.status === 'held' || x.status === 'released') ?? [];
  const money = (xs: {amount: number}[]) => naira(xs.reduce((s, x) => s + x.amount, 0));
  const stats: [string, number, Tab][] = [['Users to verify', pendingV.length, 'Verify users'], ['Listings to review', pendingL.length, 'Listings'], ['Open disputes', disputes.length, 'Disputes'], ['Bookings holding money', held.length, 'Payments']];

  return (
    <>
      <PageBanner eyebrow="Dwell team" title="Admin">Verify listers, approve listings, settle disputes, watch the money and review chats.</PageBanner>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, n, t]) => (
          <button key={label} onClick={() => setTab(t)} className={`card text-left hover:-translate-y-1 hover:shadow-lg hover:shadow-purple/10 ${tab === t ? 'ring-2 ring-accent' : ''}`}>
            <span className="block font-head text-3xl font-bold text-primary">{n}</span><span className="text-sm text-soft">{label}</span>
          </button>))}
      </div>
      <div className="mb-5 inline-flex max-w-full gap-1 overflow-x-auto rounded-2xl bg-panel p-1" role="tablist">
        {tabs.map(t => <button key={t} role="tab" aria-selected={t === tab} onClick={() => setTab(t)} className={`whitespace-nowrap rounded-xl px-4 py-2 text-sm font-semibold transition ${t === tab ? 'bg-white text-primary shadow-sm' : 'text-soft hover:text-primary'}`}>{t}</button>)}
      </div>
      {err && <p role="alert" className="mb-4 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-inset ring-accent">{err}</p>}

      {tab === 'Verify users' && (v.loading ? <div className="skeleton h-40" /> : !v.data?.length ? <Empty text="Nobody has asked to be verified yet." /> : (
        <div className="grid gap-3">{v.data.map(x => (
          <div key={x.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div><p className="font-head font-semibold text-primary">{x.name}</p><p className="text-sm text-soft">{x.phone || 'No phone'} · ID and owner letter</p>
              <p className="mt-1 flex gap-3 text-sm"><button className="min-h-11 font-medium text-navy underline underline-offset-4" onClick={() => open(x.id_doc_path)}>View ID</button>{x.authority_doc_path && <button className="min-h-11 font-medium text-navy underline underline-offset-4" onClick={() => open(x.authority_doc_path!)}>View letter</button>}</p></div>
            {x.status === 'pending' ? <div className="flex gap-2"><button className="btn" onClick={() => run(() => decideVerification(x, 'verified'), v.reload)}>Approve</button><button className="btn-line" onClick={() => run(() => decideVerification(x, 'rejected'), v.reload)}>Reject</button></div>
              : <span className={`rounded-full px-3 py-1 text-xs font-semibold ${x.status === 'verified' ? 'bg-primary text-white' : 'bg-white text-soft ring-1 ring-inset ring-line'}`}>{x.status === 'verified' ? 'Verified' : 'Rejected'}</span>}
          </div>))}</div>))}

      {tab === 'Listings' && (l.loading ? <div className="skeleton h-40" /> : !l.data?.length ? <Empty text="No listings yet." /> : (
        <div className="grid gap-3">{l.data.map(p => (
          <div key={p.id} className="card flex flex-wrap items-center justify-between gap-3">
            <div><Link to={`/property/${p.id}`} className="font-head font-semibold text-primary underline-offset-4 hover:underline">{p.title}</Link><p className="text-sm text-soft">{p.area} · {p.type} · {naira(total(p))} all-in</p></div>
            {p.status === 'pending' ? <div className="flex gap-2"><button className="btn" onClick={() => run(() => decideListing(p.property_id, 'approved'), l.reload)}>Approve</button><button className="btn-line" onClick={() => run(() => decideListing(p.property_id, 'rejected'), l.reload)}>Reject</button></div>
              : <span className={`rounded-full px-3 py-1 text-xs font-semibold ${p.status === 'approved' ? 'bg-panel text-primary' : 'bg-white text-soft ring-1 ring-inset ring-line'}`}>{p.status === 'approved' ? 'Live' : p.status === 'archived' ? 'Archived' : 'Rejected'}</span>}
          </div>))}</div>))}

      {tab === 'Disputes' && (b.loading ? <div className="skeleton h-40" /> : !disputes.length ? <Empty text="No open disputes. Good." /> : (
        <div className="grid gap-3">{disputes.map(x => (
          <div key={x.id} className="card grid gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2"><p className="font-head font-semibold text-primary">{x.property_title} · {naira(x.amount)}</p><StatusBadge status={x.status} /></div>
            <p className="text-sm text-soft">{x.renter_name} says: “{x.dispute?.reason}”</p>
            <div className="flex flex-wrap gap-2"><button className="btn" onClick={() => run(() => resolveDispute(x.dispute!.id, 'refund'), b.reload)}>Refund renter</button><button className="btn-line" onClick={() => run(() => resolveDispute(x.dispute!.id, 'pay_lister'), b.reload)}>Pay lister</button><Link to={`/booking/${x.id}`} className="btn-line">Open booking</Link></div>
          </div>))}</div>))}

      {tab === 'Payments' && (b.loading ? <div className="skeleton h-40" /> : (
        <>
          <p className="mb-3 text-sm text-soft">Money Dwell is holding now: <strong className="text-primary">{money(held.filter(x => x.status === 'held'))}</strong>. Sandbox payments: refunds and payouts are recorded here, not sent to a bank.</p>
          <div className="grid gap-3">{(b.data ?? []).filter(x => x.transactions.length).map(x => (
            <Link key={x.id} to={`/booking/${x.id}`} className="card flex flex-wrap items-center justify-between gap-3 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-purple/10">
              <div><p className="font-head font-semibold text-primary">{x.property_title}</p><p className="font-mono text-xs text-soft">{x.transactions[0].reference} · {x.transactions[0].status}</p></div>
              <div className="flex items-center gap-3"><span className="font-head font-bold text-primary">{naira(x.amount)}</span><StatusBadge status={x.status} /></div>
            </Link>))}</div>
        </>))}
      {tab === 'Chat monitor' && <ChatMonitor run={run} />}
    </>
  );
}
