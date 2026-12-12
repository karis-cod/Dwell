import {useState} from 'react';
import type {FormEvent} from 'react';
import {useNavigate} from 'react-router-dom';
import Field from '../components/Field';

type Mode = 'signup' | 'login';
type Role = 'renter' | 'lister';

export default function Auth() {
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>('signup');
  const [role, setRole] = useState<Role>('renter');
  const signup = mode === 'signup';

  // Blessed connects real sign-up and login here. For now this only moves on to the account page.
  const submit = (e: FormEvent) => {
    e.preventDefault();
    nav('/account');
  };

  return (
    <div className="mx-auto max-w-md">
      <h1>{signup ? 'Create your account' : 'Welcome back'}</h1>
      <div className="card">
        <div role="group" aria-label="Sign up or log in" className="mb-5 flex gap-2">
          <button type="button" aria-pressed={signup} onClick={() => setMode('signup')} className={`flex-1 ${signup ? 'btn' : 'btn-line'}`}>Sign up</button>
          <button type="button" aria-pressed={!signup} onClick={() => setMode('login')} className={`flex-1 ${!signup ? 'btn' : 'btn-line'}`}>Log in</button>
        </div>

        <form onSubmit={submit} className="grid gap-4">
          {signup && (
            <>
              <div>
                <p id="role-label" className="mb-1 text-sm font-medium text-ink">I am a</p>
                <div role="group" aria-labelledby="role-label" className="flex gap-2">
                  <button type="button" aria-pressed={role === 'renter'} onClick={() => setRole('renter')} className={`flex-1 ${role === 'renter' ? 'btn-navy' : 'btn-line'}`}>Renter</button>
                  <button type="button" aria-pressed={role === 'lister'} onClick={() => setRole('lister')} className={`flex-1 ${role === 'lister' ? 'btn-navy' : 'btn-line'}`}>Lister</button>
                </div>
                <p className="mt-1 text-xs text-soft">A lister is a landlord or an agent.</p>
              </div>
              <Field label="Full name" name="name" autoComplete="name" required />
              <Field label="Phone" name="phone" type="tel" autoComplete="tel" required />
            </>
          )}
          <Field label="Email" name="email" type="email" autoComplete="email" required />
          <Field label="Password" name="password" type="password" autoComplete={signup ? 'new-password' : 'current-password'} minLength={8} hint={signup ? 'At least 8 characters.' : undefined} required />
          <button type="submit" className="btn">Continue</button>
        </form>
      </div>
      <p className="mt-3 text-center text-xs text-soft">Demo only: nothing is saved yet.</p>
    </div>
  );
}
