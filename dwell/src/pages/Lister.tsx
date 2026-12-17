import {useState} from 'react';
import {Link} from 'react-router-dom';
import {acceptMoney,acceptRequest,cancelBooking,getMyListings,getRequests,naira,total} from '../lib/api';
import {useSession} from '../components/session';
import StatusBadge from '../components/StatusBadge';
import {useLoad} from '../lib/hooks';
export default function Lister(){
const [tab,setTab]=useState('Listings');
const l=useLoad(getMyListings),r=useLoad(getRequests);
const user=useSession();
const [busy,setBusy]=useState('');
const [err,setErr]=useState('');
const mine=r.data?.filter(x=>x.lister_id===user?.id)??[];
const rows=mine.filter(x=>(tab==='Requests'?['requested','accepted']:['held','released','settled','disputed']).includes(x.status));
// Show why an action failed instead of hiding it.
const run=async(id:string,fn:(id:string)=>Promise<unknown>)=>{setBusy(id);setErr('');try{await fn(id)}catch(e){setErr((e as Error).message)}finally{setBusy('');r.reload()}};
return <><section className="hero flex flex-wrap items-center justify-between gap-4"><div><h1 className="!mb-1">Your places</h1><p className="text-white/80">Manage listings, requests and released money.</p></div><Link to="/lister/new" className="btn !bg-white !text-purple">Add listing</Link></section>
<div className="mt-5 grid gap-3 sm:grid-cols-3">{[['Listings',l.data?.length??0],['Open requests',mine.filter(x=>x.status==='requested').length],['Awaiting your accept',mine.filter(x=>x.status==='released').length]].map(([k,v])=><div key={k} className="card"><p className="text-sm text-soft">{k}</p><p className="font-head text-3xl font-bold text-primary">{v}</p></div>)}</div>
<div className="my-5 inline-flex max-w-full gap-1 rounded-2xl bg-panel p-1">{['Listings','Requests','Money'].map(t=><button key={t} aria-pressed={t===tab} className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${t===tab?'bg-white text-purple shadow':'text-soft hover:text-purple'}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
{err&&<p role="alert" className="mb-3 rounded-xl bg-white px-4 py-3 text-sm ring-1 ring-inset ring-accent">{err}</p>}
{l.loading||r.loading?<p>Loading…</p>:l.error||r.error?<p role="alert">{l.error??r.error}</p>:
tab==='Listings'?(l.data?.length?l.data.map(p=><div key={p.id} className="rise card mb-3 flex justify-between gap-3 hover:border-purple/40"><span>{p.title}, {naira(total(p))}</span><span className="text-navy">{({pending:'Pending approval',approved:'Live',rejected:'Rejected',archived:'Archived'} as const)[p.status]}</span></div>):<p>No listings yet. Add your first place.</p>):
rows.length?rows.map(x=><div key={x.id} className="rise card mb-3 flex flex-wrap items-center justify-between gap-3"><span>{x.renter}: {x.title}, {naira(x.amount)}</span>
<div className="flex flex-wrap items-center gap-2"><StatusBadge status={x.status}/>
{x.status==='requested'&&<><button className="btn" disabled={!!busy} onClick={()=>run(x.id,acceptRequest)}>{busy===x.id?'Working…':'Accept'}</button><button className="btn-line" disabled={!!busy} onClick={()=>run(x.id,cancelBooking)}>Decline</button></>}
{x.status==='released'&&<button className="btn" disabled={!!busy} onClick={()=>run(x.id,acceptMoney)}>{busy===x.id?'Working…':'Accept money'}</button>}
<Link to={`/booking/${x.id}`} className="btn-line">Open</Link></div></div>):<p>Nothing here yet.</p>}</>}
