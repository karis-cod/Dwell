import {useState} from 'react';
import type {FormEvent, ReactNode} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {getListings, naira, total} from '../lib/api';
import {useLoad} from '../lib/hooks';
import SafeImg from '../components/SafeImg';
import Reveal from '../components/Reveal';
import HeroCard from '../components/HeroCard';
import HeroSlides from '../components/HeroSlides';
import {IconChat, IconCheck, IconHome, IconKey, IconMap, IconSearch, IconShield} from '../components/Icons';

const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;
const HERO = photo('1522708323590-d24dbb6b0267');
const TRUST = photo('1560448204-e02f11c3d0e2');
const BAND = photo('1502672260266-1c1ef2d93688');
const CTA = photo('1493809842364-78817add7ffb');
const bg = (url: string) => ({backgroundImage: `url(${url})`});

const safety = [
  {Icon: IconSearch, title: 'Search and request', text: 'See the full price first, chat with the lister and send a request.'},
  {Icon: IconShield, title: 'Pay into Dwell', text: 'Your money is held by Dwell, not sent to the agent.'},
  {Icon: IconKey, title: 'Get the key, then release', text: 'The lister is paid only after you have seen the place and released the money.'},
];

const features = [
  {Icon: IconSearch, title: 'Search with filters', text: 'Area, budget and room type, with the full price first.', to: '/explore'},
  {Icon: IconMap, title: 'Map view', text: 'See every place as a pin around campus.', to: '/map'},
  {Icon: IconChat, title: 'Chat and offers', text: 'Ask questions and agree a price with the lister.', to: '/messages'},
  {Icon: IconShield, title: 'Safe payment', text: 'Pay into Dwell. Release when you have the key.', to: '/bookings'},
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
      {/* Hero banner: a slideshow of every feature over a fixed low-opacity photo */}
      <section className="relative overflow-hidden rounded-3xl bg-primary">
        <div aria-hidden="true" style={bg(HERO)} className="absolute inset-0 bg-cover bg-fixed bg-center opacity-30" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-primary via-primary/70 to-transparent" />
        <div aria-hidden="true" className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-accent/25 blur-3xl" />
        <div className="relative p-6 sm:p-12 lg:py-14">
          <HeroSlides
            extra={featured[0] && (
              <HeroCard to={`/property/${featured[0].id}`} title={featured[0].title} area={featured[0].area} type={featured[0].type} price={naira(total(featured[0]))} photo={featured[0].photos[0]} />
            )}
          >
            <form onSubmit={search} className="mt-8 grid max-w-2xl gap-3 rounded-2xl bg-white/95 p-3 shadow-xl sm:grid-cols-[1fr_1fr_auto]">
              <input className="field" aria-label="Area or name" placeholder="Area or name" value={area} onChange={e => setArea(e.target.value)} />
              <input className="field" type="number" min="0" aria-label="Max total in naira" placeholder="Max total (₦)" value={max} onChange={e => setMax(e.target.value)} />
              <button type="submit" className="btn-accent">Search</button>
            </form>
          </HeroSlides>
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

      {/* Photo band: the picture stays still while the page scrolls over it */}
      <section aria-label="Why Dwell" style={bg(BAND)} className="relative flex min-h-[22rem] items-center overflow-hidden rounded-3xl bg-primary bg-cover bg-fixed bg-center">
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-primary/80 via-primary/20 to-primary/10" />
        <div className="relative grid w-full gap-3 p-6 sm:grid-cols-3 sm:p-10">
          {[['Full price', 'first, always'], ['Verified', 'listers only'], ['Held', 'until you get the key']].map(([big, small], i) => (
            <Reveal key={big} delay={i * 120}>
              <div className="rounded-2xl bg-white/90 p-5 text-center shadow-lg backdrop-blur-sm">
                <p className="font-head text-3xl font-bold text-primary">{big}</p>
                <p className="text-sm text-soft">{small}</p>
              </div>
            </Reveal>))}
        </div>
      </section>

      <section>
        <Head eyebrow="Everything in one app" title="What you can do on Dwell" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({Icon, title, text, to}, i) => (
            <Reveal key={title} delay={i * 90} className="h-full">
              <Link to={to} className="card group flex h-full flex-col gap-2 hover:-translate-y-1.5 hover:shadow-xl hover:shadow-purple/15">
                <span className="mb-2 grid h-11 w-11 place-items-center rounded-xl bg-panel text-primary transition group-hover:bg-accent"><Icon className="h-5 w-5" /></span>
                <h3 className="!mb-0">{title}</h3>
                <p className="text-sm text-soft">{text}</p>
              </Link>
            </Reveal>))}
        </div>
      </section>

      {/* Safety band: another fixed photo, so the background holds still while the cards scroll over it */}
      <section style={bg(TRUST)} className="relative overflow-hidden rounded-3xl bg-primary bg-cover bg-fixed bg-center">
        <div aria-hidden="true" className="absolute inset-0 bg-primary/70" />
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
      <section style={bg(CTA)} className="relative overflow-hidden rounded-3xl bg-primary bg-cover bg-fixed bg-center">
        <div aria-hidden="true" className="absolute inset-0 bg-primary/70" />
        <Reveal>
          <div className="relative p-8 text-center sm:p-16">
            <h2 className="!mb-2 !text-2xl !text-white sm:!text-4xl">Ready to find your place?</h2>
            <p className="mx-auto mb-6 max-w-md text-white/85">Join Dwell as a student or as a lister. It takes a minute.</p>
            <div className="flex flex-wrap justify-center gap-3"><Link to="/auth" className="btn-accent">Sign up</Link><Link to="/explore" className="btn-line">Browse places</Link></div>
          </div>
        </Reveal>
      </section>
    </div>
  );
}
