import {useRef} from 'react';
import type {MouseEvent} from 'react';
import {Link} from 'react-router-dom';
import SafeImg from './SafeImg';
import {IconKey, IconShield} from './Icons';

type Props = {to: string; title: string; area: string; type: string; price: string; photo?: string};

// A property card that floats gently and tilts in 3D towards the mouse.
// The float runs on the outer layer and the tilt on the inner one, so the two movements never fight.
// The global reduced-motion rule in index.css switches the animations off for people who ask for that.
export default function HeroCard({to, title, area, type, price, photo}: Props) {
  const tilt = useRef<HTMLDivElement>(null);

  const move = (e: MouseEvent<HTMLDivElement>) => {
    const el = tilt.current;
    if (!el) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `rotateY(${x * 16}deg) rotateX(${-y * 16}deg)`;
  };
  const leave = () => {
    if (tilt.current) tilt.current.style.transform = '';
  };

  return (
    <div className="relative mx-auto w-full max-w-sm px-3 py-4 [perspective:1000px]" onMouseMove={move} onMouseLeave={leave}>
      <style>{`
        @keyframes dwell-float-a{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}
        @keyframes dwell-float-b{0%,100%{transform:translateY(0)}50%{transform:translateY(12px)}}
        .dwell-float-a{animation:dwell-float-a 6s ease-in-out infinite}
        .dwell-float-b{animation:dwell-float-b 5s ease-in-out infinite}
      `}</style>
      <div className="dwell-float-a">
        <div ref={tilt} className="relative transition-transform duration-200 ease-out [transform-style:preserve-3d]">
          <Link to={to} className="block overflow-hidden rounded-3xl bg-white shadow-2xl shadow-black/30 ring-1 ring-white/40">
            <div className="relative h-44 overflow-hidden">
              <SafeImg src={photo} alt={title} className="h-full w-full object-cover" />
              <span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-navy">{type}</span>
            </div>
            <div className="p-5">
              <h3 className="text-lg">{title}</h3>
              <p className="text-sm text-soft">{area}</p>
              <div className="mt-4 flex items-end justify-between border-t border-line pt-4">
                <p className="font-head text-2xl font-bold text-purple">
                  {price} <span className="font-sans text-xs font-normal text-soft">all-in</span>
                </p>
                <span className="text-sm font-semibold text-navy">View</span>
              </div>
            </div>
          </Link>

          {/* Floating labels, lifted off the card so they move with a little depth */}
          <div className="dwell-float-b absolute -right-1 -top-3 sm:-right-4" style={{transform: 'translateZ(60px)'}}>
            <div className="flex items-center gap-2 rounded-2xl bg-accent px-3 py-2 text-xs font-semibold text-primary shadow-xl shadow-black/25">
              <IconShield className="h-4 w-4" /> Verified lister
            </div>
          </div>
          <div className="dwell-float-b absolute -bottom-3 -left-1 [animation-delay:-2s] sm:-left-4" style={{transform: 'translateZ(80px)'}}>
            <div className="flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-primary shadow-xl shadow-black/25">
              <IconKey className="h-4 w-4 text-navy" /> Money held until you get the key
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
