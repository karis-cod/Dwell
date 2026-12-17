import {createClient} from '@supabase/supabase-js';
import {isQuiet, markFailed, track} from './busy';

// Only the project URL and the publishable (anon) key belong in the browser. Never put a secret key here.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? import.meta.env.VITE_SUPABASE_ANON_KEY) as string | undefined;

// Every request to Supabase goes through here, so the loading overlay knows when the app is waiting.
const trackedFetch: typeof fetch = async (input, init) => {
  const done = isQuiet() ? () => {} : track();
  try {
    const res = await fetch(input, init);
    done(true);
    return res;
  } catch (e) {
    if ((e as Error).name !== 'AbortError') markFailed(); // no internet, or the server cannot be reached
    done(false);
    throw e;
  }
};

export const configured = Boolean(url && key);

// A placeholder keeps the app from crashing when the keys are missing; App.tsx shows a setup banner instead.
export const supabase = createClient(url || 'http://localhost:54321', key || 'not-configured', {
  auth: {persistSession: true, autoRefreshToken: true},
  global: {fetch: trackedFetch},
});

// Turns a Supabase / Edge Function error into a short sentence a person can read.
export function explain(e: unknown): Error {
  const m = (e as {message?: string})?.message ?? 'Something went wrong. Try again.';
  const map: [RegExp, string][] = [
    [/room not available/i, 'This room is no longer available.'],
    [/only renters can book/i, 'Only renter accounts can book a room.'],
    [/duplicate key.*one_live_booking/i, 'This room already has an accepted booking. Cancel that one first, or decline this request.'],
    [/wrong booking status/i, 'This booking has already moved on. Refresh the page.'],
    [/not allowed/i, 'You cannot do that on this booking.'],
    [/send_message|create_offer|attachment_|moderation_flags|chat-files/i, 'Chat needs a database update (migration 0009). Ask the team to run it in Supabase.'],
    [/Failed to fetch|NetworkError/i, 'Could not reach the server. Check your connection.'],
  ];
  return new Error(map.find(([r]) => r.test(m))?.[1] ?? m);
}

// Edge Function errors hide the useful message in the response body.
export async function fnError(error: unknown): Promise<Error> {
  try {
    const body = await (error as {context?: Response}).context?.json();
    if (body?.error) return new Error(body.error);
  } catch {
    // fall through
  }
  return explain(error);
}
