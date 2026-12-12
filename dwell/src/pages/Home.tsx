import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {getListings, naira, total} from '../lib/api';
import {useLoad} from '../lib/hooks';
import SafeImg from '../components/SafeImg';

export default function Home() {
  const nav = useNavigate();
  const [area, setArea] = useState('');
  const [max, setMax] = useState('');
  const {data = [], loading, error} = useLoad(getListings);
  const featured = data.slice(0, 3);

  // Explore reads these same two filters from the address, so search lands on a filtered list.
  const search = (e: FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (area.trim()) q.set('area', area.trim());
    if (max) q.set('max', max);
    const s = q.toString();
    nav(s ? `/explore?${s}` : '/explore');
  };

  return (
    <>
      <section className="hero mb-8">
        <div className="relative">
          <h1>Pay only into Dwell. Release when you have seen it.</h1>
          <p className="mb-6 max-w-lg text-white/80">
            Find a place near OAU, see the full price first, and send your money only after you have the key.
          </p>
          <form onSubmit={search} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
            <input className="field" aria-label="Area or name" placeholder="Area or name" value={area} onChange={e => setArea(e.target.value)} />
            <input className="field" type="number" min="0" aria-label="Max total in naira" placeholder="Max total (₦)" value={max} onChange={e => setMax(e.target.value)} />
            <button type="submit" className="btn-accent">Search</button>
          </form>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="!mb-0 !text-2xl">Featured places</h2>
          <Link to="/explore" className="btn-line">See all</Link>
        </div>
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-72" />)}</div>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : !featured.length ? (
          <div className="card py-12 text-center"><h2>No places yet</h2><p className="text-soft">Check back soon.</p></div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <Link key={p.id} to={`/property/${p.id}`} style={{animationDelay: `${i * 80}ms`}} className="rise group block">
                <article className="card h-full overflow-hidden !p-0 group-hover:-translate-y-1.5 group-hover:shadow-xl group-hover:shadow-purple/15">
                  <div className="relative h-48 overflow-hidden">
                    <SafeImg src={p.photos[0]} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-navy">{p.type}</span>
                  </div>
                  <div className="p-4">
                    <h3 className="text-lg">{p.title}</h3>
                    <p className="text-sm text-soft">{p.area}</p>
                    <p className="mt-3 border-t border-line pt-3 font-head text-2xl font-bold text-purple">
                      {naira(total(p))} <span className="font-sans text-xs font-normal text-soft">all-in</span>
                    </p>
                  </div>
                </article>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="mt-12 overflow-hidden rounded-3xl bg-primary p-8 text-white sm:p-10">
        <h2 className="!text-2xl !text-white">Own or manage a place?</h2>
        <p className="mb-5 mt-2 max-w-md text-white/75">List it for free and reach students who are ready to pay safely.</p>
        <Link to="/lister/new" className="btn-accent">List your place</Link>
      </section>
    </>
  );
}
