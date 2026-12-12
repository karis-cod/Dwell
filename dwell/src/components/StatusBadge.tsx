// One look for every booking status, used on Bookings and anywhere else a status shows.
// Colours come from the shared tokens only. The word is always shown, so colour is never the only signal.
const look: Record<string, {label: string; hint: string; cls: string}> = {
  requested: {label: 'Requested', hint: 'Waiting for the lister to accept', cls: 'bg-white text-soft ring-line'},
  accepted: {label: 'Accepted', hint: 'Accepted: pay now', cls: 'bg-panel text-primary ring-transparent'},
  held: {label: 'Held', hint: 'Money held until you get the key', cls: 'bg-accent text-primary ring-transparent'},
  released: {label: 'Released', hint: 'You released the money', cls: 'bg-navy text-white ring-transparent'},
  settled: {label: 'Settled', hint: 'The lister has been paid', cls: 'bg-primary text-white ring-transparent'},
  cancelled: {label: 'Cancelled', hint: 'Cancelled before payment', cls: 'bg-cream text-soft ring-line'},
  disputed: {label: 'Disputed', hint: 'Dwell is looking into it', cls: 'bg-white text-ink ring-accent'},
  refunded: {label: 'Refunded', hint: 'Your money was returned', cls: 'bg-panel text-ink ring-line'},
};
const fallback = {label: '', hint: '', cls: 'bg-white text-soft ring-line'};

export function statusHint(status: string) {
  return (look[status] ?? fallback).hint;
}

export default function StatusBadge({status}: {status: string}) {
  const s = look[status] ?? {...fallback, label: status};
  return (
    <span className={`inline-flex min-w-[6.5rem] items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${s.cls}`}>
      {s.label}
    </span>
  );
}
