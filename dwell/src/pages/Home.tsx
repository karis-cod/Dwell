import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {getListings, naira, total} from '../lib/api';
import {useLoad} from '../lib/hooks';
import SafeImg from '../components/SafeImg';
import Reveal from '../components/Reveal';

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;
const HERO = photo('1522708323590-d24dbb6b0267');
const TRUST = photo('1560448204-e02f11c3d0e2');
const CTA = photo('1502672260266-1c1ef2d93688');
const bg = (url: string) => ({backgroundImage: `url(${url})`});

const safety = [
  ['Search and request', 'See the full price first, chat with the lister and send a request.'],
  ['Pay into Dwell', 'Your money is held by Dwell, not sent to the agent.'],
  ['Get the key, then release', 'The lister is paid only after you have seen the place and released the money.'],
];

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
      {/* Hero: the photo stays fixed while the page scrolls over it (bg-fixed) */}
      <section style={bg(HERO)} className="relative flex min-h-[30rem] items-center overflow-hidden rounded-3xl bg-primary bg-cover bg-fixed bg-center sm:min-h-[34rem]">
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-primary/95 via-primary/75 to-primary/30" />
        <div className="relative w-full p-6 sm:p-12">
          <span className="mb-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">Built for students around OAU</span>
          <h1 className="max-w-xl !text-white leading-tight sm:!text-5xl">Pay only into Dwell. Release when you have seen it.</h1>
          <p className="mb-8 max-w-md text-white/85">
            Find a place near OAU, see the full price first, and send your money only after you have the key.
          </p>
          <form onSubmit={search} className="grid max-w-3xl gap-3 rounded-2xl bg-white/95 p-3 shadow-xl sm:grid-cols-[1fr_1fr_auto]">
            <input className="field" aria-label="Area or name" placeholder="Area or name" value={area} onChange={e => setArea(e.target.value)} />
            <input className="field" type="number" min="0" aria-label="Max total in naira" placeholder="Max total (₦)" value={max} onChange={e => setMax(e.target.value)} />
            <button type="submit" className="btn-accent">Search</button>
          </form>
        </div>
      </section>

      <section className="mt-14">
        <Reveal>
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="!mb-0 !text-2xl">Featured places</h2>
            <Link to="/explore" className="btn-line">See all</Link>
          </div>
        </Reveal>
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1, 2, 3].map(i => <div key={i} className="skeleton h-72" />)}</div>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : !featured.length ? (
          <div className="card py-12 text-center"><h2>No places yet</h2><p className="text-soft">Check back soon.</p></div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((p, i) => (
              <Reveal key={p.id} delay={i * 120} className="h-full">
                <Link to={`/property/${p.id}`} className="group block h-full">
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
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Safety band: another fixed photo, so the background holds still while the cards scroll over it */}
      <section style={bg(TRUST)} className="relative mt-14 overflow-hidden rounded-3xl bg-primary bg-cover bg-fixed bg-center">
        <div aria-hidden="true" className="absolute inset-0 bg-primary/85" />
        <div className="relative p-8 sm:p-14">
          <Reveal><h2 className="text-center !text-2xl !text-white">How Dwell keeps your money safe</h2></Reveal>
          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {safety.map(([t, d], i) => (
              <Reveal key={t} delay={i * 120} className="h-full">
                <div className="h-full rounded-2xl bg-white/10 p-5 ring-1 ring-inset ring-white/25">
                  <span className="mb-3 grid h-9 w-9 place-items-center rounded-full bg-accent font-head font-bold text-primary">{i + 1}</span>
                  <h3 className="!text-white">{t}</h3>
                  <p className="mt-1 text-sm text-white/85">{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section style={bg(CTA)} className="relative mt-14 overflow-hidden rounded-3xl bg-primary bg-cover bg-fixed bg-center">
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-primary/95 to-primary/50" />
        <Reveal className="relative p-8 sm:p-14">
          <h2 className="max-w-md !text-2xl !text-white sm:!text-3xl">Own or manage a place?</h2>
          <p className="mb-6 mt-2 max-w-md text-white/85">List it for free and reach students who are ready to pay safely.</p>
          <Link to="/lister/new" className="btn-accent">List your place</Link>
        </Reveal>
      </section>
    </>
  );
}
