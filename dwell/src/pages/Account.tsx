import {useState} from 'react';
import type {FormEvent} from 'react';
import {Link, useNavigate} from 'react-router-dom';
import {FREE_LISTINGS, getMyListings, getMyVerification, getRequests, submitVerification, updateProfile} from '../lib/api';
import {useLoad} from '../lib/hooks';
import Field from '../components/Field';
import {IconHome, IconKey, IconSearch} from '../components/Icons';
import {getUser, signOut} from '../components/session';
import PageBanner from '../components/PageBanner';
import {refreshUser} from '../components/session';

const finished = ['settled', 'cancelled', 'refunded'];

export default function Account() {
  const nav = useNavigate();
  const me = getUser();
  const role = me?.role ?? 'renter';
  const [name, setName] = useState(me?.name ?? '');
  const [phone, setPhone] = useState(me?.phone ?? '');
  const [note, setNote] = useState('');
  const [planNote, setPlanNote] = useState('');
  const [verifyNote, setVerifyNote] = useState('');
  const lister = role === 'lister';
  const mine = useLoad(getMyListings);
  const reqs = useLoad(getRequests);
  const ver = useLoad(getMyVerification);
  const [busy, setBusy] = useState(false);

  const used = mine.data?.length ?? 0;
  const pct = Math.min(100, Math.round((used / FREE_LISTINGS) * 100));
  const active = reqs.data?.filter(r => !finished.includes(r.status)).length ?? 0;
  const openRequests = reqs.data?.filter(r => r.status === 'requested').length ?? 0;

  const save = (e: FormEvent) => {
    e.preventDefault();
    setNote('');
    updateProfile(name, phone).then(refreshUser).then(() => setNote('Saved.')).catch(err => setNote((err as Error).message));
  };
  const verify = (e: FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    const f = new FormData(form);
    const idFile = f.get('id') as File | null;
    const letter = f.get('letter') as File | null;
    if (!idFile?.size) return setVerifyNote('Add a photo or PDF of your ID.');
    setBusy(true);
    setVerifyNote('');
    submitVerification(idFile, letter?.size ? letter : null, String(f.get('ownerPhone') ?? ''))
      .then(() => { setVerifyNote('Sent for review. The Dwell team will check it.'); form.reset(); ver.reload(); })
      .catch(err => setVerifyNote((err as Error).message))
      .finally(() => setBusy(false));
  };
  const vState = ver.data?.request === 'pending' ? 'Pending review' : me?.verification === 'verified' ? 'Verified' : ver.data?.request === 'rejected' || me?.verification === 'rejected' ? 'Rejected. Send again' : 'Not verified yet';

  return (
    <>
      <PageBanner eyebrow="Your profile" title="Account">Your details, your plan and your verification.</PageBanner>
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start">
        {/* Left: who you are. The same for everyone. */}
        <form onSubmit={save} className="card grid gap-4 !p-6">
          <div className="flex items-center gap-4">
            <div aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-primary font-head text-2xl font-bold text-white">
              {name.trim().charAt(0).toUpperCase() || '?'}
            </div>
            <div className="min-w-0">
              <p className="truncate font-head text-lg font-semibold text-primary">{name.trim() || 'Your name'}</p>
              <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold text-primary ${lister ? 'bg-accent' : 'bg-panel'}`}>
                {role === 'admin' ? 'Admin' : lister ? 'Lister' : 'Renter'}
              </span>
            </div>
          </div>
          <Field label="Full name" name="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />
          <Field label="Phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} />
          <button type="submit" className="btn">Save</button>
          <p role="status" className="text-sm text-navy">{note}</p>
          <hr className="border-line" />
          <button type="button" className="btn-line" onClick={() => { signOut(); nav('/auth?mode=login'); }}>Log out</button>
        </form>

        {/* Right: what you do. Different for renters and listers. */}
        {lister ? (
          <div className="grid gap-6">
            <section className="card !p-6">
              <h2 className="!text-xl">Your dashboard</h2>
              <p className="mb-5 text-soft">Add places, answer requests and see your money in one place.</p>
              <div className="mb-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-panel p-4"><p className="text-sm text-soft">Listings</p><p className="font-head text-3xl font-bold text-primary">{used}</p></div>
                <div className="rounded-2xl bg-panel p-4"><p className="text-sm text-soft">Open requests</p><p className="font-head text-3xl font-bold text-primary">{openRequests}</p></div>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link to="/lister" className="btn">Open dashboard</Link>
                <Link to="/lister/new" className="btn-accent">Add listing</Link>
              </div>
            </section>

            <section className="card !p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="!mb-0 !text-xl">Your plan</h2>
                <span className="rounded-full bg-panel px-3 py-1 text-xs font-semibold text-primary">Free plan</span>
              </div>
              <p className="text-soft">{used} of {FREE_LISTINGS} free listings used</p>
              <div className="my-3 h-3 overflow-hidden rounded-full bg-panel" role="progressbar" aria-valuemin={0} aria-valuemax={FREE_LISTINGS} aria-valuenow={Math.min(used, FREE_LISTINGS)} aria-label="Free listings used">
                <div className="h-full rounded-full bg-primary transition-all" style={{width: `${pct}%`}} />
              </div>
              <p className="mb-4 text-sm text-soft">Need more? Premium lets you list without a limit.</p>
              <button type="button" className="btn-accent" onClick={() => setPlanNote('Premium is coming soon. For now every lister gets the free plan.')}>Upgrade to Premium</button>
              <p role="status" className="mt-2 text-sm text-navy">{planNote}</p>
            </section>

            <form onSubmit={verify} className="card grid gap-4 !p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="!mb-0 !text-xl">Verify yourself</h2>
                <span className="rounded-full bg-panel px-3 py-1 text-xs font-semibold text-primary">{vState}</span>
              </div>
              <p className="text-sm text-soft">Dwell checks your ID and proof that you may let the place, so students can trust your listings.</p>
              <Field label="ID (photo or PDF)" name="id" type="file" accept="image/*,.pdf" className="file:mr-3 file:rounded-lg file:border-0 file:bg-panel file:px-3 file:py-1 file:text-primary" />
              <Field label="Owner letter" name="letter" type="file" accept="image/*,.pdf" className="file:mr-3 file:rounded-lg file:border-0 file:bg-panel file:px-3 file:py-1 file:text-primary" />
              <Field label="Owner phone" name="ownerPhone" type="tel" autoComplete="off" />
              <button type="submit" className="btn" disabled={busy || vState === 'Pending review' || vState === 'Verified'}>{busy ? 'Sending…' : 'Submit for review'}</button>
              <p role="status" className="text-sm text-navy">{verifyNote}</p>
            </form>
          </div>
        ) : (
          <div className="grid gap-6">
            <section className="card !p-6">
              <h2 className="!text-xl">Your bookings</h2>
              <p className="mb-5 text-soft">Follow each request from "requested" to "settled".</p>
              <div className="mb-5 rounded-2xl bg-panel p-4"><p className="text-sm text-soft">Active bookings</p><p className="font-head text-3xl font-bold text-primary">{active}</p></div>
              <Link to="/bookings" className="btn">Open my bookings</Link>
            </section>
            <div className="grid gap-4 sm:grid-cols-2">
              <Link to="/explore" className="card group flex items-center gap-4 !p-5 hover:-translate-y-1 hover:shadow-lg hover:shadow-purple/10">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-panel text-primary"><IconSearch className="h-5 w-5" /></span>
                <span><span className="block font-head font-semibold text-primary">Find a place</span><span className="text-sm text-soft">Browse verified places</span></span>
              </Link>
              <Link to="/messages" className="card group flex items-center gap-4 !p-5 hover:-translate-y-1 hover:shadow-lg hover:shadow-purple/10">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-panel text-primary"><IconKey className="h-5 w-5" /></span>
                <span><span className="block font-head font-semibold text-primary">Messages</span><span className="text-sm text-soft">Chat with listers</span></span>
              </Link>
            </div>
            <section className="card flex flex-wrap items-center justify-between gap-4 !p-6">
              <div className="flex items-center gap-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent text-primary"><IconHome className="h-5 w-5" /></span>
                <div><h2 className="!mb-0 !text-lg">Own a place too?</h2><p className="text-sm text-soft">Create a lister account to add your own listings.</p></div>
              </div>
              <Link to="/auth?role=lister" className="btn-line">Join as a lister</Link>
            </section>
          </div>
        )}
      </div>
    </>
  );
}
