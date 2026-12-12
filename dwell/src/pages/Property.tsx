import {useCallback,useState} from 'react';
import {Link,useParams} from 'react-router-dom';
import {getProperty,naira,requestRoom,total} from '../lib/api';
import SafeImg from '../components/SafeImg';
import {useLoad} from '../lib/hooks';
export default function Property(){
const {id=''}=useParams();
const {data:p,loading,error}=useLoad(useCallback(()=>getProperty(id),[id]));
const [note,setNote]=useState('');
if(loading)return <div className="skeleton h-96"/>;
if(error||!p||p.status!=='approved')return <p>{error??'This place is not available.'} <Link to="/explore" className="text-navy underline">Browse places</Link></p>;
return <div className="grid gap-6 md:grid-cols-2">
<div>{p.photos.length?p.photos.map(src=><SafeImg key={src} src={src} alt={p.title} className="mb-3 w-full rounded-3xl object-cover"/>):<SafeImg alt={p.title} className="h-72 rounded-3xl md:h-96"/>}</div>
<div><h1>{p.title}</h1><p className="text-soft">{p.type}, {p.area}</p>
<dl className="card my-4 !bg-panel !p-5">{([['Rent',p.rent],['Agent fee',p.agent],['Caution',p.caution],['Other fees',p.other],['Total',total(p)]] as const).map(([k,v])=><div key={k} className="flex justify-between py-1 last:border-t last:border-line last:mt-2 last:pt-3 last:font-head last:text-xl last:font-bold last:text-purple"><dt>{k}</dt><dd>{naira(v)}</dd></div>)}</dl>
<h2>What was checked</h2><ul className="mb-4 grid gap-2 text-sm">{['Lister ID verified','Authority to let confirmed','Place visited by the Dwell team'].map(x=><li key={x} className="flex items-center gap-2"><span className="grid h-5 w-5 place-items-center rounded-full bg-accent text-xs font-bold text-primary">✓</span>{x}</li>)}<li className="text-xs text-soft">Demo data for the hackathon.</li></ul>
<h2>Facilities</h2><ul className="mb-3 flex flex-wrap gap-2">{p.facilities.split(',').filter(Boolean).map(x=><li key={x} className="rounded-full bg-panel px-3 py-1 text-sm text-navy">{x.trim()}</li>)}</ul><p className="mb-4">{p.description}</p>
<div className="flex flex-wrap gap-2"><Link to="/messages" className="btn-navy">Chat</Link>
<button className="btn" onClick={()=>requestRoom(p.id).then(()=>setNote('Request sent. Wait for the lister to accept before paying.'))}>Request</button>
<button className="btn-line" onClick={()=>setNote('Reporting is not connected yet.')}>Report</button></div>
<p role="status" className="mt-3 text-navy">{note}</p></div></div>}
