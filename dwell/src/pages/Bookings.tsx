import {useState} from 'react';
import {Link} from 'react-router-dom';
import {getRequests, naira} from '../lib/api';
import {useLoad} from '../lib/hooks';
import PageBanner from '../components/PageBanner';
import {getRole} from '../components/demoRole';
import StatusBadge, {statusHint} from '../components/StatusBadge';

const finished = ['settled', 'cancelled', 'refunded'];
type Tab = 'all' | 'active' | 'finished';
const tabs: [Tab, string][] = [['all', 'All'], ['active', 'Active'], ['finished', 'Finished']];

export default function Bookings() {
  const {data: all = [], loading, error} = useLoad(getRequests);
  const lister = getRole() === 'lister';
  // Renters see their own bookings. Listers see the ones made on their places.
  const data = all.filter(r => (lister ? r.renter !== 'You' : r.renter === 'You'));
  const [tab, setTab] = useState<Tab>('all');

  const isDone = (s: string) => finished.includes(s);
  const rows = data.filter(r => tab === 'all' || (tab === 'finished' ? isDone(r.status) : !isDone(r.status)));
  const count = (t: Tab) => data.filter(r => t === 'all' || (t === 'finished' ? isDone(r.status) : !isDone(r.status))).length;

  return (
    <>
      <PageBanner eyebrow={lister ? 'As a lister' : 'As a renter'} title={lister ? 'Bookings on your places' : 'My bookings'}>See where each booking stands and what to do next.</PageBanner>
      {loading ? (
        <div className="grid gap-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-24" />)}</div>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : !data.length ? (
        <div className="card py-14 text-center">
          <h2>No bookings yet</h2>
          <p className="mb-5 text-soft">Find a place and send a request. It will show up here.</p>
          <Link to="/explore" className="btn">Browse places</Link>
        </div>
      ) : (
        <>
          <div role="group" aria-label="Filter bookings" className="mb-5 flex flex-wrap gap-2">
            {tabs.map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={`min-h-11 rounded-full px-4 text-sm font-semibold transition ${tab === id ? 'bg-primary text-white' : 'bg-white text-primary ring-1 ring-inset ring-line hover:bg-panel'}`}
              >
                {label} <span className={tab === id ? 'text-white/80' : 'text-soft'}>{count(id)}</span>
              </button>
            ))}
          </div>
          {!rows.length ? (
            <div className="card py-10 text-center text-soft">Nothing in this list yet.</div>
          ) : (
            <ul className="grid gap-3">
              {rows.map(r => (
                <li key={r.id} className="card flex flex-wrap items-center justify-between gap-4 !p-5">
                  <div className="min-w-0">
                    <h3 className="truncate text-lg">{r.title}</h3>
                    <p className="font-head text-xl font-bold text-purple">{naira(r.amount)}</p>
                    <p className="text-sm text-soft">{statusHint(r.status)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge status={r.status} />
                    <Link to={`/booking/${r.id}`} className="btn-line">Open</Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}
