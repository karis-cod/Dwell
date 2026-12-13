import {useCallback,useState} from 'react';
import {Link,useNavigate,useParams} from 'react-router-dom';
import {getProperty,naira,requestRoom,startChat,total} from '../lib/api';
import SafeImg from '../components/SafeImg';
import {getUser} from '../components/session';
import {useLoad} from '../lib/hooks';
export default function Property(){
const {id=''}=useParams();
const {data:p,loading,error}=useLoad(useCallback(()=>getProperty(id),[id]));
const [note,setNote]=useState('');
const go=useNavigate();
const [busy,setBusy]=useState(false);
const act=(fn:()=>Promise<void>)=>{setBusy(true);setNote('');fn().catch(e=>setNote((e as Error).message)).finally(()=>setBusy(false))};
if(loading)return <div className="skeleton h-96"/>;
if(error||!p)return <p>{error??'This place is not available.'} <Link to="/explore" className="text-navy underline">Browse places</Link></p>;
return <div className="grid gap-6 md:grid-cols-2">
<div>{p.photos.length?p.photos.map(src=><SafeImg key={src} src={src} alt={p.title} className="mb-3 w-full rounded-3xl object-cover"/>):<SafeImg alt={p.title} className="h-72 rounded-3xl md:h-96"/>}</div>
<div><h1>{p.title}</h1><p className="text-soft">{p.type}, {p.area}</p>
<dl className="card my-4 !bg-panel !p-5">{([['Rent',p.rent],['Agent fee',p.agent],['Caution',p.caution],['Other fees',p.other],['Total',total(p)]] as const).map(([k,v])=><div key={k} className="flex justify-between py-1 last:border-t last:border-line last:mt-2 last:pt-3 last:font-head last:text-xl last:font-bold last:text-purple"><dt>{k}</dt><dd>{naira(v)}</dd></div>)}</dl>
{p.status!=='approved'&&<p role="status" className="mb-3 rounded-xl bg-panel px-4 py-2 text-sm text-primary">This listing is {p.status}. Only you and the Dwell team can see it.</p>}
<h2>What was checked</h2><ul className="mb-4 grid gap-2 text-sm">{([[p.lister_verified?`${p.lister_name||'Lister'}: ID and owner letter verified`:`${p.lister_name||'Lister'} is not verified yet`,!!p.lister_verified],['Listing approved by the Dwell team',p.status==='approved']] as const).map(([x,ok])=><li key={x} className="flex items-center gap-2"><span className={`grid h-5 w-5 place-items-center rounded-full text-xs font-bold ${ok?'bg-accent text-primary':'bg-panel text-soft'}`}>{ok?'✓':'–'}</span>{x}</li>)}</ul>
<h2>Facilities</h2><ul className="mb-3 flex flex-wrap gap-2">{p.facilities.split(',').filter(Boolean).map(x=><li key={x} className="rounded-full bg-panel px-3 py-1 text-sm text-navy">{x.trim()}</li>)}</ul><p className="mb-4">{p.description}</p>
{getUser()?.id!==p.lister_id&&<div className="flex flex-wrap gap-2"><button className="btn-navy" disabled={busy} onClick={()=>act(async()=>{go('/messages?chat='+await startChat(p.id))})}>Chat</button>
<button className="btn" disabled={busy||p.roomStatus!=='available'} onClick={()=>act(async()=>{go('/booking/'+await requestRoom(p.id))})}>{p.roomStatus==='available'?'Request':'Not available'}</button></div>}
<p role="status" className="mt-3 text-navy">{note}</p></div></div>}
