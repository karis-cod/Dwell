import {useEffect, useState} from 'react';
import type {ComponentType, ReactNode} from 'react';
import {Link} from 'react-router-dom';
import {IconChat, IconHome, IconKey, IconMap, IconSearch, IconShield, IconUsers, IconVideo} from './Icons';

type Slide = {key: string; tag: string; soon?: boolean; title: string; text: string; cta?: [string, string]; Icon: ComponentType<{className?: string}>; points: string[]};

// Every feature gets one slide. Features that are not built yet are marked "Coming soon", never shown as live.
export const slides: Slide[] = [
  {key: 'safe', tag: 'Safe payments', title: 'Pay only into Dwell. Release when you have seen it.', text: 'Your money is held by Dwell, not sent to an agent. The lister is paid only after you have the key.', cta: ['See how it works', '/explore'], Icon: IconShield, points: ['Money held until you get the key', 'Release only after a checklist', 'Report a problem and freeze it']},
  {key: 'search', tag: 'Search and map', title: 'Find a place near campus, on a map.', text: 'Filter by area, budget and room type, then see every place as a pin around OAU.', cta: ['Open the map', '/map'], Icon: IconMap, points: ['Filters for area, price and type', 'Pins around Ile-Ife', 'Lowest or highest price first']},
  {key: 'price', tag: 'Full price first', title: 'No surprise fees. See the all-in price.', text: 'Rent, agent fee, caution and other charges are shown together before you send a request.', cta: ['Browse places', '/explore'], Icon: IconSearch, points: ['Rent plus every extra charge', 'Compare places side by side', 'Know your total before you chat']},
  {key: 'chat', tag: 'Chat and offers', title: 'Talk to the lister and agree a price.', text: 'Ask questions in the app, make a price offer and keep the whole conversation in one place.', cta: ['Open messages', '/messages'], Icon: IconChat, points: ['Chat with listers', 'Send and accept price offers', 'Then send your request']},
  {key: 'verified', tag: 'Verified listers', title: 'Listers are checked before you meet them.', text: 'Listers upload an ID and an owner letter. The Dwell team reviews each one before the badge appears.', cta: ['Browse verified places', '/explore'], Icon: IconKey, points: ['ID and owner letter reviewed', 'Listings approved by Dwell', 'Report anything that looks wrong']},
  {key: 'list', tag: 'For landlords and agents', title: 'List your place and reach students.', text: 'Add a listing in minutes, answer requests from one dashboard and get paid when the student releases the money.', cta: ['List your place', '/auth?role=lister'], Icon: IconHome, points: ['Free to list your first places', 'One dashboard for requests', 'Premium for more listings']},
  {key: 'soon', tag: 'Coming soon', soon: true, title: 'Live video tours and a roommate finder.', text: 'Tour a room on a live video call before you travel, and match with students who live like you do. We are building these next.', Icon: IconVideo, points: ['Live video tours with the lister', 'Roommate matching by lifestyle', 'Not live yet. Watch this space']},
];

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// A banner slideshow. Auto-advances, pauses on hover or focus, and has dots and arrows.
// extra is shown for the first slide only (the floating card).
export default function HeroSlides({extra, children}: {extra?: ReactNode; children?: ReactNode}) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const n = slides.length;

  useEffect(() => {
    if (paused || reduced()) return;
    const t = setInterval(() => setI(x => (x + 1) % n), 6500);
    return () => clearInterval(t);
  }, [paused, n]);

  const s = slides[i];
  const go = (d: number) => setI(x => (x + d + n) % n);

  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)} role="group" aria-roledescription="carousel" aria-label="Dwell features">
      <div key={s.key} className="slide-in grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]" aria-live={paused ? 'polite' : 'off'}>
        <div>
          <span className={`mb-4 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${s.soon ? 'bg-accent text-primary' : 'bg-white/15 text-white ring-1 ring-inset ring-white/30'}`}>{s.tag}</span>
          <h1 className="max-w-xl !text-white leading-tight sm:!text-5xl">{s.title}</h1>
          <p className="mb-6 max-w-md text-white/85">{s.text}</p>
          {s.cta && <Link to={s.cta[1]} className="btn-accent">{s.cta[0]}</Link>}
        </div>
        {i === 0 && extra ? extra : (
          <div className="rounded-3xl bg-white/10 p-6 ring-1 ring-inset ring-white/25 backdrop-blur-sm sm:p-8">
            <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-accent text-primary">{i === 6 ? <IconUsers className="h-7 w-7" /> : <s.Icon className="h-7 w-7" />}</span>
            <ul className="grid gap-3">{s.points.map(p => <li key={p} className="flex items-center gap-3 text-white"><span className="h-2 w-2 shrink-0 rounded-full bg-accent" />{p}</li>)}</ul>
          </div>)}
      </div>
      {children}
      <div className="mt-8 flex items-center gap-3">
        <button className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white ring-1 ring-inset ring-white/30 transition hover:bg-white/25" onClick={() => go(-1)} aria-label="Previous slide">‹</button>
        <div className="flex flex-1 flex-wrap items-center gap-1">
          {slides.map((x, k) => (
            <button key={x.key} onClick={() => setI(k)} aria-label={`Slide ${k + 1}: ${x.tag}`} aria-current={k === i} className="grid h-11 w-8 place-items-center">
              <span className={`h-2 rounded-full transition-all duration-300 ${k === i ? 'w-7 bg-accent' : 'w-2 bg-white/40'}`} />
            </button>))}
        </div>
        <button className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white ring-1 ring-inset ring-white/30 transition hover:bg-white/25" onClick={() => go(1)} aria-label="Next slide">›</button>
      </div>
    </div>
  );
}
