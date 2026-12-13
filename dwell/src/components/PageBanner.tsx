import type {ReactNode} from 'react';

const PHOTO = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1600&q=70';

// One banner for every inner page, so the screens feel like the same app.
// The photo stays fixed while the page scrolls past it, like the Home page.
export default function PageBanner({eyebrow, title, children}: {eyebrow?: string; title: string; children?: ReactNode}) {
  return (
    <section className="relative mb-6 overflow-hidden rounded-3xl bg-primary">
      <div aria-hidden="true" style={{backgroundImage: `url(${PHOTO})`}} className="absolute inset-0 bg-cover bg-fixed bg-center opacity-30" />
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-primary via-primary/75 to-primary/20" />
      <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />
      <div className="relative p-6 sm:p-10">
        {eyebrow && <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-accent">{eyebrow}</p>}
        <h1 className="!mb-0 !text-white sm:!text-4xl">{title}</h1>
        {children && <div className="mt-3 max-w-xl text-white/85">{children}</div>}
      </div>
    </section>
  );
}
