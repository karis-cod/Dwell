import {useState,type FormEvent} from 'react';
import {CircleMarker,MapContainer,TileLayer,useMapEvents} from 'react-leaflet';
import {useNavigate} from 'react-router-dom';
import {createListing,naira,total} from '../lib/api';
function Picker({onPick}:{onPick:(p:[number,number])=>void}){useMapEvents({click:e=>onPick([e.latlng.lat,e.latlng.lng])});return null}
export default function AddListing(){
const go=useNavigate();
const [t,setT]=useState({title:'',area:'',type:'Self-contain',facilities:'',description:''});
const [fee,setFee]=useState({rent:0,agent:0,caution:0,other:0});
const [photos,setPhotos]=useState<string[]>([]);
const [files,setFiles]=useState<File[]>([]);
const [pin,setPin]=useState<[number,number]>();
const [err,setErr]=useState('');
const [busy,setBusy]=useState(false);
async function submit(e:FormEvent){e.preventDefault();
if(!t.title.trim()||!t.area.trim()||fee.rent<=0)return setErr('Add a title, area and rent.');
if(!photos.length||!pin)return setErr('Add at least one photo and tap the map to pin the place.');
setBusy(true);
try{await createListing({...t,...fee,photos,files,lat:pin[0],lng:pin[1]});go('/lister')}catch(e){setErr((e as Error).message||'Could not submit. Try again.');setBusy(false)}}
return <form onSubmit={submit} className="card mx-auto grid max-w-2xl gap-4 sm:!p-8"><h1>Add listing</h1>
{(['title','area'] as const).map(k=><input key={k} className="field capitalize" placeholder={k} aria-label={k} value={t[k]} onChange={e=>setT({...t,[k]:e.target.value})}/>)}
<select className="field" aria-label="Room type" value={t.type} onChange={e=>setT({...t,type:e.target.value})}>{['Single room','Self-contain','Flat'].map(x=><option key={x}>{x}</option>)}</select>
<div className="grid grid-cols-2 gap-2">{(['rent','agent','caution','other'] as const).map(k=><label key={k} className="text-sm capitalize">{k} (₦)<input className="field" type="number" min="0" value={fee[k]||''} onChange={e=>setFee({...fee,[k]:Math.max(0,Number(e.target.value))})}/></label>)}</div>
<p className="font-head font-semibold">Total: {naira(total(fee))}</p>
{(['facilities','description'] as const).map(k=><textarea key={k} className="field capitalize" placeholder={k} aria-label={k} value={t[k]} onChange={e=>setT({...t,[k]:e.target.value})}/>)}
<label>Photos<input className="field" type="file" accept="image/*" multiple onChange={e=>{const f=Array.from(e.target.files??[]);setFiles(f);setPhotos(f.map(x=>URL.createObjectURL(x)))}}/></label>
<div className="flex gap-2 overflow-x-auto">{photos.map(s=><img key={s} src={s} alt="Preview" className="h-20 rounded-lg"/>)}</div>
<p>Tap the map to pin the location.</p>
<MapContainer center={[7.4905,4.534]} zoom={14} className="z-0 h-64 rounded-xl"><TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors"/><Picker onPick={setPin}/>{pin&&<CircleMarker center={pin} radius={10}/>}</MapContainer>
<p role="alert" className="text-red-700">{err}</p><button className="btn" disabled={busy}>Submit for review</button></form>}
