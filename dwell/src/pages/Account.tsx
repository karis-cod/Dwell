import {useState} from 'react';
import type {FormEvent} from 'react';
import {useNavigate} from 'react-router-dom';
import {getMyListings} from '../lib/api';
import {useLoad} from '../lib/hooks';
import Field from '../components/Field';

export default function Account() {
  const nav = useNavigate();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  // For now a person with listings counts as a lister. Blessed swaps this for the real role.
  const {data: mine = []} = useLoad(getMyListings);
  const isLister = mine.length > 0;

  const save = (e: FormEvent) => {
    e.preventDefault();
    setNote('Saved. Demo only, nothing is stored yet.');
  };

  return (
    <div className="mx-auto max-w-xl">
      <h1>Account</h1>
      <form onSubmit={save} className="card grid gap-4">
        <div className="flex items-center gap-4">
          <div aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full bg-primary font-head text-2xl font-bold text-white">
            {name.trim().charAt(0).toUpperCase() || '?'}
          </div>
          <div>
            <p className="font-head text-lg font-semibold text-purple">{name.trim() || 'Your name'}</p>
            <p className="text-sm text-soft">{isLister ? 'Lister' : 'Renter'}</p>
          </div>
        </div>

        <Field label="Full name" name="name" autoComplete="name" value={name} onChange={e => setName(e.target.value)} />
        <Field label="Phone" name="phone" type="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} />

        {isLister && (
          <section aria-labelledby="verify" className="grid gap-4 rounded-2xl bg-panel p-4">
            <h2 id="verify" className="!mb-0">Verify yourself</h2>
            <p className="text-sm text-soft">Listers only. Dwell checks your ID and proof that you may let the place before a listing goes live.</p>
            <Field label="ID (a mock one is fine for the demo)" name="id" type="file" accept="image/*,.pdf" className="file:mr-3 file:rounded-lg file:border-0 file:bg-panel file:px-3 file:py-1 file:text-primary" />
            <Field label="Owner letter" name="letter" type="file" accept="image/*,.pdf" className="file:mr-3 file:rounded-lg file:border-0 file:bg-panel file:px-3 file:py-1 file:text-primary" />
            <Field label="Owner phone" name="ownerPhone" type="tel" autoComplete="off" />
          </section>
        )}

        <div className="flex flex-wrap gap-3">
          <button type="submit" className="btn">Save</button>
          <button type="button" className="btn-line" onClick={() => nav('/auth')}>Log out</button>
        </div>
        <p role="status" className="text-sm text-navy">{note}</p>
      </form>
    </div>
  );
}
