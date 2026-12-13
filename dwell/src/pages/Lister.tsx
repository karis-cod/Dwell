import {useState} from 'react';
import {Link} from 'react-router-dom';
import {acceptMoney,acceptRequest,getMyListings,getRequests,naira,total} from '../lib/api';
import {useLoad} from '../lib/hooks';
export default function Lister(){
const [tab,setTab]=useState('Listings');
const l=useLoad(getMyListings),r=useLoad(getRequests);
const money=r.data?.filter(x=>x.status==='released'||x.status==='settled')??[];
const rows=tab==='Requests'?r.data?.filter(x=>x.status==='requested'||x.status==='accepted')??[]:money;
return <><section className="hero flex flex-wrap items-center justify-between gap-4"><div><h1 className="!mb-1">Your places</h1><p className="text-white/80">Manage listings, requests and released money.</p></div><Link to="/lister/new" className="btn !bg-white !text-purple">Add listing</Link></section>
<div className="mt-5 grid gap-3 sm:grid-cols-3">{[['Listings',l.data?.length??0],['Open requests',r.data?.filter(x=>x.status==='requested').length??0],['Awaiting your accept',r.data?.filter(x=>x.status==='released').length??0]].map(([k,v])=><div key={k} className="card"><p className="text-sm text-soft">{k}</p><p className="font-head text-3xl font-bold text-primary">{v}</p></div>)}</div>
<div className="my-5 inline-flex max-w-full gap-1 rounded-2xl bg-panel p-1">{['Listings','Requests','Money'].map(t=><button key={t} aria-pressed={t===tab} className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${t===tab?'bg-white text-purple shadow':'text-soft hover:text-purple'}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
{l.loading||r.loading?<p>Loading…</p>:l.error||r.error?<p role="alert">{l.error??r.error}</p>:
tab==='Listings'?(l.data?.length?l.data.map(p=><div key={p.id} className="rise card mb-3 flex justify-between gap-3 hover:border-purple/40"><span>{p.title}, {naira(total(p))}</span><span className="text-navy">{({pending:'Pending approval',approved:'Live',rejected:'Rejected',archived:'Archived'} as const)[p.status]}</span></div>):<p>No listings yet. Add your first place.</p>):
rows.length?rows.map(x=><div key={x.id} className="rise card mb-3 flex flex-wrap items-center justify-between gap-3"><span>{x.renter}: {x.title}, {naira(x.amount)}</span>
{x.status==='requested'?<button className="btn" onClick={()=>acceptRequest(x.id).catch(()=>{}).then(r.reload)}>Accept</button>:x.status==='released'?<button className="btn" onClick={()=>acceptMoney(x.id).catch(()=>{}).then(r.reload)}>Accept money</button>:<span className="capitalize text-navy">{x.status}</span>}</div>):<p>Nothing here yet.</p>}</>}
