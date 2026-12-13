import {useState} from 'react';
import type {FormEvent} from 'react';
import Field from './Field';
import {IconHome, IconSearch} from './Icons';
import {getRole, refreshUser, sendPasswordReset, signIn, signUp} from './session';

type Role = 'renter' | 'lister';

const roles = [
  {id: 'renter' as Role, title: 'Find a place', text: 'Browse and pay safely', Icon: IconSearch},
  {id: 'lister' as Role, title: 'List a place', text: 'Reach students', Icon: IconHome},
];

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
const phoneOk = (v: string) => v.replace(/\D/g, '').length >= 10;

// 0 to 4: length, upper and lower case, a number, a symbol.
function strength(p: string) {
  return [p.length >= 8, /[a-z]/.test(p) && /[A-Z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
}
const strengthLabel = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'];

function PasswordField({label, value, onChange, error, autoComplete, hint}: {label: string; value: string; onChange: (v: string) => void; error?: string; autoComplete: string; hint?: string}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Field label={label} name="password" type={show ? 'text' : 'password'} autoComplete={autoComplete} value={value} onChange={e => onChange(e.target.value)} error={error} hint={hint} className="!pr-16" />
      <button type="button" onClick={() => setShow(s => !s)} aria-pressed={show} className="absolute right-2 top-[1.65rem] grid h-10 min-w-12 place-items-center rounded-lg px-2 text-xs font-semibold text-navy hover:bg-panel">
        {show ? 'Hide' : 'Show'}
      </button>
    </div>
  );
}

type Props = {
  initialMode?: 'signup' | 'login';
  initialRole?: Role;
  compact?: boolean;
  onDone: (user: {role: Role}) => void;
  // The confirm-email case: no session yet, so nothing to redirect to.
};

// The one sign up / log in form. The Auth page and the pop-up both use it, so they always match.
export default function AuthForm({initialMode = 'signup', initialRole = 'renter', compact = false, onDone}: Props) {
  const [mode, setMode] = useState(initialMode);
  const [role, setRole] = useState<Role>(initialRole);
  const [v, setV] = useState({name: '', phone: '', email: '', password: ''});
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [agree, setAgree] = useState(false);
  const [lt, setLt] = useState<'landlord' | 'agent'>('landlord');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const signup = mode === 'signup';
  const set = (k: keyof typeof v) => (val: string) => { setV(s => ({...s, [k]: val})); setErrs(e => ({...e, [k]: ''})); };
  const score = strength(v.password);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (signup && v.name.trim().length < 2) er.name = 'Enter your full name.';
    if (signup && !phoneOk(v.phone)) er.phone = 'Enter a phone number with at least 10 digits.';
    if (!emailOk(v.email)) er.email = 'Enter a valid email, like name@gmail.com.';
    if (v.password.length < 8) er.password = 'Use at least 8 characters.';
    if (signup && !agree) er.agree = 'Please agree to continue.';
    setErrs(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    setNote('');
    (async () => {
      try {
        if (signup) {
          const {needsConfirm} = await signUp({name: v.name, phone: v.phone, email: v.email, password: v.password, role, lister_type: lt});
          if (!needsConfirm) await refreshUser();
          if (needsConfirm) { setNote(`We sent a link to ${v.email}. Open it to confirm your email, then log in.`); setMode('login'); return; }
        } else {
          await signIn(v.email, v.password);
        }
        onDone({role: signup ? role : getRole() === 'lister' ? 'lister' : 'renter'});
      } catch (e) {
        setErrs({form: (e as Error).message});
      } finally {
        setBusy(false);
      }
    })();
  };

  return (
    <div>
      <div role="group" aria-label="Sign up or log in" className="mb-5 grid grid-cols-2 gap-1 rounded-2xl bg-panel p-1">
        {([['signup', 'Sign up'], ['login', 'Log in']] as const).map(([id, label]) => (
          <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); setErrs({}); setNote(''); }}
            className={`min-h-11 rounded-xl text-sm font-semibold transition ${mode === id ? 'bg-white text-primary shadow' : 'text-soft hover:text-primary'}`}>{label}</button>
        ))}
      </div>

      <h2 className="!mb-1 !text-2xl">{signup ? 'Create your account' : 'Welcome back'}</h2>
      <p className="mb-5 text-sm text-soft">{signup ? 'Free to join. It takes under a minute.' : 'Log in to carry on where you stopped.'}</p>

      <form onSubmit={submit} noValidate className="grid gap-4">
        {signup && (
          <fieldset>
            <legend className="mb-1 text-sm font-medium">I want to</legend>
            <div className="grid grid-cols-2 gap-3">
              {roles.map(({id, title, text, Icon}) => (
                <label key={id} className="block cursor-pointer">
                  <input type="radio" name="role" value={id} checked={role === id} onChange={() => setRole(id)} className="peer sr-only" />
                  <span className="flex h-full items-center gap-3 rounded-2xl border-2 border-line bg-white p-3 transition peer-checked:border-primary peer-checked:bg-panel peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-navy">
                    <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${role === id ? 'bg-primary text-white' : 'bg-panel text-primary'}`}><Icon className="h-5 w-5" /></span>
                    <span><span className="block font-head text-sm font-semibold text-primary">{title}</span>{!compact && <span className="block text-xs text-soft">{text}</span>}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {signup && role === 'lister' && (
          <fieldset>
            <legend className="mb-1 text-sm font-medium">I am a</legend>
            <div className="grid grid-cols-2 gap-3">
              {(['landlord', 'agent'] as const).map(t => (
                <label key={t} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border-2 border-line bg-white px-3 text-sm font-medium capitalize has-[:checked]:border-primary has-[:checked]:bg-panel">
                  <input type="radio" name="lister_type" className="accent-primary" checked={lt === t} onChange={() => setLt(t)} />{t}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {signup && (
          <div className={compact ? 'grid gap-4' : 'grid gap-4 sm:grid-cols-2'}>
            <Field label="Full name" name="name" autoComplete="name" value={v.name} onChange={e => set('name')(e.target.value)} error={errs.name} />
            <Field label="Phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="0801 234 5678" value={v.phone} onChange={e => set('phone')(e.target.value)} error={errs.phone} />
          </div>
        )}
        <Field label="Email" name="email" type="email" inputMode="email" autoComplete="email" placeholder="name@gmail.com" value={v.email} onChange={e => set('email')(e.target.value)} error={errs.email} />
        <div>
          <PasswordField label="Password" value={v.password} onChange={set('password')} error={errs.password} autoComplete={signup ? 'new-password' : 'current-password'} />
          {signup && v.password && (
            <div className="mt-2" aria-live="polite">
              <div className="grid grid-cols-4 gap-1">{[1, 2, 3, 4].map(n => <span key={n} className={`h-1.5 rounded-full transition ${score >= n ? (score >= 3 ? 'bg-primary' : 'bg-accent') : 'bg-panel'}`} />)}</div>
              <p className="mt-1 text-xs text-soft">Strength: {strengthLabel[score]}</p>
            </div>
          )}
        </div>

        {!signup && (
          <button type="button" className="-mt-2 min-h-11 self-start text-left text-sm font-medium text-navy underline underline-offset-4" onClick={() => { if (!emailOk(v.email)) return setNote('Enter your email above first.'); sendPasswordReset(v.email).then(() => setNote(`If ${v.email} has an account, a reset link is on its way.`)).catch(e => setErrs({form: (e as Error).message})); }}>Forgot password?</button>
        )}
        {errs.form && <p role="alert" className="rounded-xl bg-white px-4 py-3 text-sm text-ink ring-1 ring-inset ring-accent">{errs.form}</p>}
        {note && <p role="status" className="rounded-xl bg-panel px-4 py-3 text-sm text-primary">{note}</p>}

        {signup && (
          <div>
            <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm text-ink">
              <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-primary" checked={agree} onChange={e => { setAgree(e.target.checked); setErrs(x => ({...x, agree: ''})); }} />
              <span>I agree to the Dwell terms and understand payments are held until I get the key.</span>
            </label>
            {errs.agree && <p role="alert" className="mt-1 text-xs font-medium text-primary">{errs.agree}</p>}
          </div>
        )}

        <button type="submit" className="btn-accent mt-1" disabled={busy}>
          {busy ? 'Please wait…' : !signup ? 'Log in' : role === 'lister' ? 'Create lister account' : 'Create account'}
        </button>
        {signup && role === 'lister' && <p className="text-center text-xs text-soft">After this you verify your ID, so students can trust your listings.</p>}
      </form>
    </div>
  );
}
