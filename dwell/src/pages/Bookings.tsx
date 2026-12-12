import {Link} from 'react-router-dom';
import {getRequests, naira} from '../lib/api';
import {useLoad} from '../lib/hooks';
import StatusBadge, {statusHint} from '../components/StatusBadge';

export default function Bookings() {
  const {data = [], loading, error} = useLoad(getRequests);

  return (
    <>
      <h1>My bookings</h1>
      {loading ? (
        <div className="grid gap-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-24" />)}</div>
      ) : error ? (
        <p role="alert">{error}</p>
      ) : !data.length ? (
        <div className="card py-12 text-center">
          <h2>No bookings yet</h2>
          <p className="mb-5 text-soft">Find a place and send a request. It will show up here.</p>
          <Link to="/explore" className="btn">Browse places</Link>
        </div>
      ) : (
        <ul className="grid gap-3">
          {data.map(r => (
            <li key={r.id} className="card flex flex-wrap items-center justify-between gap-3">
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
  );
}
