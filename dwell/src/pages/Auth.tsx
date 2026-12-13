import {useNavigate, useSearchParams} from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import {IconCheck, IconKey, IconShield} from '../components/Icons';

const PHOTO = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=70';
const points = [
  {Icon: IconShield, title: 'Every lister is checked', text: 'ID and owner letter reviewed by Dwell.'},
  {Icon: IconKey, title: 'Money held until you get the key', text: 'Paid out only after you release it.'},
  {Icon: IconCheck, title: 'See the full price first', text: 'Rent, agent fee and caution together.'},
];

export default function Auth() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next');

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-stretch">
      <aside className="relative overflow-hidden rounded-3xl bg-primary">
        <div aria-hidden="true" style={{backgroundImage: `url(${PHOTO})`}} className="absolute inset-0 bg-cover bg-fixed bg-center opacity-30" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-primary/60 to-primary" />
        <div aria-hidden="true" className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/25 blur-3xl" />
        <div className="relative flex h-full flex-col justify-center p-6 text-white sm:p-10">
          <p className="font-head text-2xl font-semibold leading-tight sm:text-4xl">Find a place. Pay safely. Move in.</p>
          <ul className="mt-6 grid gap-4 sm:mt-8">
            {points.map(({Icon, title, text}) => (
              <li key={title} className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent text-primary"><Icon className="h-5 w-5" /></span>
                <span><span className="block font-semibold">{title}</span><span className="hidden text-sm text-white/80 sm:block">{text}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="card !p-6 sm:!p-8">
        <AuthForm
          initialMode={params.get('mode') === 'login' ? 'login' : 'signup'}
          initialRole={params.get('role') === 'lister' ? 'lister' : 'renter'}
          onDone={u => nav(next && next.startsWith('/') ? next : u.role === 'lister' ? '/lister' : '/explore')}
        />
      </section>
    </div>
  );
}
