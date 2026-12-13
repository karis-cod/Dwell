import {useSyncExternalStore} from 'react';
import {configured, supabase} from '../lib/supabase';

// Real sign-in through Supabase Auth. The profile (role, name, verification) comes from the profiles table.
export type Role = 'renter' | 'lister' | 'admin';
export type SessionUser = {id: string; email: string; name: string; phone: string; role: Role; verification: string; lister_type: string | null};
type State = {user: SessionUser | null; ready: boolean};

let state: State = {user: null, ready: !configured};
const subs = new Set<() => void>();
const set = (s: State) => { state = s; subs.forEach(f => f()); };

async function load(uid: string, email: string): Promise<SessionUser | null> {
  const {data} = await supabase.from('profiles').select('id, role, full_name, phone, verification, lister_type').eq('id', uid).maybeSingle();
  if (!data) return null;
  return {id: data.id, email, name: data.full_name ?? '', phone: data.phone ?? '', role: data.role as Role, verification: data.verification, lister_type: data.lister_type};
}

export async function refreshUser() {
  const {data} = await supabase.auth.getSession();
  const u = data.session?.user;
  set({user: u ? await load(u.id, u.email ?? '') : null, ready: true});
}

if (configured) {
  refreshUser();
  supabase.auth.onAuthStateChange((_e, session) => {
    // Defer: calling Supabase inside this callback can deadlock the auth lock.
    setTimeout(async () => {
      const u = session?.user;
      set({user: u ? await load(u.id, u.email ?? '') : null, ready: true});
    }, 0);
  });
}

export const getUser = () => state.user;
export const getRole = (): Role => state.user?.role ?? 'renter';

export async function signUp(v: {name: string; phone: string; email: string; password: string; role: 'renter' | 'lister'; lister_type?: 'landlord' | 'agent'}) {
  const {data, error} = await supabase.auth.signUp({
    email: v.email.trim(), password: v.password,
    options: {data: {full_name: v.name.trim(), phone: v.phone.trim(), role: v.role, lister_type: v.role === 'lister' ? v.lister_type ?? 'agent' : ''}},
  });
  if (error) throw new Error(/already registered/i.test(error.message) ? 'That email already has an account. Log in instead.' : error.message);
  // No session means the project asks people to confirm their email first.
  return {needsConfirm: !data.session};
}

export async function signIn(email: string, password: string) {
  const {error} = await supabase.auth.signInWithPassword({email: email.trim(), password});
  if (error) throw new Error(/invalid login/i.test(error.message) ? 'Wrong email or password.' : /not confirmed/i.test(error.message) ? 'Confirm your email first. Check your inbox.' : error.message);
  await refreshUser();
}

export async function signOut() {
  await supabase.auth.signOut();
  set({user: null, ready: true});
}

export async function sendPasswordReset(email: string) {
  const {error} = await supabase.auth.resetPasswordForEmail(email.trim(), {redirectTo: `${location.origin}/auth?mode=login`});
  if (error) throw new Error(error.message);
}

const subscribe = (cb: () => void) => { subs.add(cb); return () => { subs.delete(cb); }; };
export const useAuth = () => useSyncExternalStore(subscribe, () => state, () => state);
export const useSession = () => useAuth().user;
