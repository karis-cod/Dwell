import {useState} from 'react';
import {Link} from 'react-router-dom';
import {decideListing, decideVerification, getAllListings, getDocUrl, getRequests, getVerifications, naira, resolveDispute, total} from '../lib/api';
import {useLoad} from '../lib/hooks';
import PageBanner from '../components/PageBanner';
import StatusBadge from '../components/StatusBadge';

const tabs = ['Verify users', 'Listings', 'Disputes', 'Payments'] as const;
type Tab = (typeof tabs)[number];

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
      <PageBanner eyebrow="Dwell team" title="Admin">Verify listers, approve listings, settle disputes and watch the money.</PageBanner>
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
    </>
  );
}
