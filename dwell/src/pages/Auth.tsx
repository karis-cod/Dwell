import {useState} from 'react';
import type {FormEvent} from 'react';
import {useNavigate, useSearchParams} from 'react-router-dom';
import Field from '../components/Field';
import {IconCheck, IconHome, IconSearch} from '../components/Icons';
import {getRole, setRole} from '../components/demoRole';
import type {Role} from '../components/demoRole';

const PHOTO = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=70';

const roles = [
  {id: 'renter' as Role, title: 'I want to find a place', text: 'Browse verified places and pay safely.', Icon: IconSearch},
  {id: 'lister' as Role, title: 'I want to list a place', text: 'Reach students and get paid safely.', Icon: IconHome},
];

const points = ['Every lister is checked', 'Your money is held until you get the key', 'You see the full price first'];

export default function Auth() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [mode, setMode] = useState<'signup' | 'login'>(params.get('mode') === 'login' ? 'login' : 'signup');
  const [role, setRoleState] = useState<Role>(params.get('role') === 'lister' ? 'lister' : 'renter');
  const signup = mode === 'signup';

  // Blessed connects real sign-up and login here. For now it remembers the role and moves on.
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const r = signup ? role : getRole();
    setRole(r);
    nav(r === 'lister' ? '/lister' : '/explore');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr] lg:items-stretch">
      <aside className="relative hidden overflow-hidden rounded-3xl bg-primary lg:block">
        <div aria-hidden="true" style={{backgroundImage: `url(${PHOTO})`}} className="absolute inset-0 bg-cover bg-center opacity-30" />
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-primary/60 to-primary" />
        <div className="relative flex h-full flex-col justify-center p-10 text-white">
          <p className="font-head text-4xl font-semibold leading-tight">Find a place. Pay safely. Move in.</p>
          <ul className="mt-8 grid gap-4">
            {points.map(t => (
              <li key={t} className="flex items-center gap-3 text-white/90">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-primary"><IconCheck className="h-4 w-4" /></span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      <section className="card !p-6 sm:!p-8">
        <div role="group" aria-label="Sign up or log in" className="mb-6 grid grid-cols-2 gap-1 rounded-2xl bg-panel p-1">
          {([['signup', 'Sign up'], ['login', 'Log in']] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => setMode(id)}
              className={`min-h-11 rounded-xl text-sm font-semibold transition ${mode === id ? 'bg-white text-primary shadow' : 'text-soft hover:text-primary'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <h1 className="!mb-1 !text-2xl">{signup ? 'Create your account' : 'Welcome back'}</h1>
        <p className="mb-6 text-soft">{signup ? 'First, tell us how you will use Dwell.' : 'Log in to carry on where you stopped.'}</p>

        <form onSubmit={submit} className="grid gap-4">
          {signup && (
            <fieldset>
              <legend className="sr-only">How will you use Dwell?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {roles.map(({id, title, text, Icon}) => (
                  <label key={id} className="block cursor-pointer">
                    <input
                      type="radio"
                      name="role"
                      value={id}
                      checked={role === id}
                      onChange={() => setRoleState(id)}
                      className="peer sr-only"
                    />
                    <span className="flex h-full flex-col gap-2 rounded-2xl border-2 border-line bg-white p-4 transition peer-checked:border-primary peer-checked:bg-panel peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy">
                      <span className={`grid h-10 w-10 place-items-center rounded-xl ${role === id ? 'bg-primary text-white' : 'bg-panel text-primary'}`}><Icon className="h-5 w-5" /></span>
                      <span className="font-head font-semibold text-primary">{title}</span>
                      <span className="text-sm text-soft">{text}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {signup && (
            <>
              <Field label="Full name" name="name" autoComplete="name" required />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" required />
            </>
          )}
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Field label="Password" name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={8} hint={signup ? 'At least 8 characters.' : undefined} required />

          <button type="submit" className="btn mt-1">
            {!signup ? 'Log in' : role === 'lister' ? 'Create lister account' : 'Create renter account'}
          </button>
          {signup && role === 'lister' && (
            <p className="text-center text-xs text-soft">After this you verify your ID, so students can trust your listings.</p>
          )}
        </form>
        <p className="mt-5 text-center text-xs text-soft">Demo only: nothing is saved yet.</p>
      </section>
    </div>
  );
}
