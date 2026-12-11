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
<div className="my-5 inline-flex max-w-full gap-1 rounded-2xl bg-panel p-1">{['Listings','Requests','Money'].map(t=><button key={t} aria-pressed={t===tab} className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${t===tab?'bg-white text-purple shadow':'text-soft hover:text-purple'}`} onClick={()=>setTab(t)}>{t}</button>)}</div>
{l.loading||r.loading?<p>Loading…</p>:l.error||r.error?<p role="alert">{l.error??r.error}</p>:
tab==='Listings'?(l.data?.length?l.data.map(p=><div key={p.id} className="rise card mb-3 flex justify-between gap-3 hover:border-purple/40"><span>{p.title}, {naira(total(p))}</span><span className="text-navy">{p.status==='pending'?'Pending approval':'Live'}</span></div>):<p>No listings yet. Add your first place.</p>):
rows.length?rows.map(x=><div key={x.id} className="rise card mb-3 flex flex-wrap items-center justify-between gap-3"><span>{x.renter}: {x.title}, {naira(x.amount)}</span>
{x.status==='requested'?<button className="btn" onClick={()=>acceptRequest(x.id).then(r.reload)}>Accept</button>:x.status==='released'?<button className="btn" onClick={()=>acceptMoney(x.id).then(r.reload)}>Accept money</button>:<span className="capitalize text-navy">{x.status}</span>}</div>):<p>Nothing here yet.</p>}</>}
