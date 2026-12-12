import {useState} from 'react';
import type {FormEvent, ReactNode} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {getListings, naira, total} from '../lib/api';
import {useLoad} from '../lib/hooks';
import SafeImg from '../components/SafeImg';
import Reveal from '../components/Reveal';
import HeroCard from '../components/HeroCard';
import {IconCheck, IconHome, IconKey, IconSearch, IconShield} from '../components/Icons';

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;
const HERO = photo('1522708323590-d24dbb6b0267');
const TRUST = photo('1560448204-e02f11c3d0e2');
const bg = (url: string) => ({backgroundImage: `url(${url})`});

const safety = [
  {Icon: IconSearch, title: 'Search and request', text: 'See the full price first, chat with the lister and send a request.'},
  {Icon: IconShield, title: 'Pay into Dwell', text: 'Your money is held by Dwell, not sent to the agent.'},
  {Icon: IconKey, title: 'Get the key, then release', text: 'The lister is paid only after you have seen the place and released the money.'},
];

const forStudents = ['Browse verified places near campus', 'See the full price before you pay', 'Release your money only after you get the key'];
const forListers = ['List your place and reach students', 'Get paid when the student releases the money', 'Free to list your first places'];

// One heading style for every section, so the page feels consistent.
function Head({eyebrow, title, children}: {eyebrow: string; title: string; children?: ReactNode}) {
  return (
    <Reveal>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-navy">{eyebrow}</p>
          <h2 className="!mb-0 !text-2xl sm:!text-3xl">{title}</h2>
        </div>
        {children}
      </div>
    </Reveal>
  );
}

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
    <div className="grid gap-16 sm:gap-20">
      {/* Hero banner: a low-opacity photo behind the text, and a floating 3D card on the right */}
      <section className="relative overflow-hidden rounded-3xl bg-primary">
        <div aria-hidden="true" style={bg(HERO)} className="absolute inset-0 bg-cover bg-fixed bg-center opacity-30" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-primary via-primary/70 to-transparent" />
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />
        <div className="relative grid items-center gap-10 p-6 sm:p-12 lg:grid-cols-[1.15fr_0.85fr] lg:py-16">
          <div>
            <h1 className="max-w-xl !text-white leading-tight sm:!text-5xl">Pay only into Dwell. Release when you have seen it.</h1>
            <p className="mb-8 max-w-md text-white/85">Find a place near OAU, see the full price first, and send your money only after you have the key.</p>
            <form onSubmit={search} className="grid max-w-2xl gap-3 rounded-2xl bg-white/95 p-3 shadow-xl sm:grid-cols-[1fr_1fr_auto]">
              <input className="field" aria-label="Area or name" placeholder="Area or name" value={area} onChange={e => setArea(e.target.value)} />
              <input className="field" type="number" min="0" aria-label="Max total in naira" placeholder="Max total (₦)" value={max} onChange={e => setMax(e.target.value)} />
              <button type="submit" className="btn-accent">Search</button>
            </form>
            <p className="mt-5 text-sm text-white/85">
              Own a place?{' '}
              <Link to="/auth?role=lister" className="inline-flex min-h-11 items-center font-semibold text-white underline underline-offset-4">List it on Dwell</Link>
            </p>
          </div>
          {featured[0] && (
            <HeroCard
              to={`/property/${featured[0].id}`}
              title={featured[0].title}
              area={featured[0].area}
              type={featured[0].type}
              price={naira(total(featured[0]))}
              photo={featured[0].photos[0]}
            />
          )}
        </div>
      </section>

      <section>
        <Head eyebrow="Available now" title="Featured places">
          <Link to="/explore" className="btn-line">See all places</Link>
        </Head>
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
      <section style={bg(TRUST)} className="relative overflow-hidden rounded-3xl bg-primary bg-cover bg-fixed bg-center">
        <div aria-hidden="true" className="absolute inset-0 bg-primary/90" />
        <div className="relative p-6 sm:p-14">
          <Reveal>
            <div className="mb-8 text-center">
              <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-accent">Safe payments</p>
              <h2 className="!mb-0 !text-2xl !text-white sm:!text-3xl">How Dwell keeps your money safe</h2>
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-3">
            {safety.map(({Icon, title, text}, i) => (
              <Reveal key={title} delay={i * 120} className="h-full">
                <div className="h-full rounded-2xl bg-white/10 p-6 ring-1 ring-inset ring-white/25">
                  <span className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-accent text-primary"><Icon className="h-5 w-5" /></span>
                  <h3 className="!text-white">{title}</h3>
                  <p className="mt-1 text-sm text-white/85">{text}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section>
        <Head eyebrow="Two ways to use Dwell" title="Made for students and for landlords" />
        <div className="grid gap-5 md:grid-cols-2">
          <Reveal className="h-full">
            <div className="card flex h-full flex-col !p-6 sm:!p-8">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-panel text-primary"><IconSearch className="h-6 w-6" /></span>
              <h3 className="!text-xl">For students</h3>
              <ul className="my-5 grid flex-1 gap-3">
                {forStudents.map(t => (
                  <li key={t} className="flex items-start gap-3 text-ink"><IconCheck className="mt-0.5 h-5 w-5 shrink-0 text-navy" />{t}</li>
                ))}
              </ul>
              <Link to="/explore" className="btn self-start">Find a place</Link>
            </div>
          </Reveal>
          <Reveal delay={120} className="h-full">
            <div className="flex h-full flex-col rounded-2xl bg-primary p-6 text-white shadow-sm sm:p-8">
              <span className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-accent text-primary"><IconHome className="h-6 w-6" /></span>
              <h3 className="!text-xl !text-white">For landlords and agents</h3>
              <ul className="my-5 grid flex-1 gap-3">
                {forListers.map(t => (
                  <li key={t} className="flex items-start gap-3 text-white/90"><IconCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" />{t}</li>
                ))}
              </ul>
              <Link to="/auth?role=lister" className="btn-accent self-start">List your place</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
