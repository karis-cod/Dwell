import {divIcon} from 'leaflet';
import {MapContainer,Marker,Popup,TileLayer} from 'react-leaflet';
import {Link} from 'react-router-dom';
import {naira,total} from '../lib/api';
import {useFiltered} from '../lib/hooks';
export default function MapPage(){
const {list,loading,error,filters}=useFiltered();
return <><h1>Places on the map</h1><div className="card mb-3">{filters}</div><p className="mb-2 text-sm text-soft">{loading?'Loading places…':error??(list.length?`${list.length} places`:'No place matches these filters.')}</p>
<MapContainer center={[7.4905,4.534]} zoom={14} className="z-0 h-[65vh] rounded-3xl border border-line shadow-lg shadow-purple/10">
<TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap contributors"/>
{list.map(p=><Marker key={p.id} position={[p.lat,p.lng]} icon={divIcon({className:'',iconSize:[84,28],html:`<div class="rounded-full bg-purple py-1 text-center text-xs font-semibold text-white">${naira(total(p))}</div>`})}>
<Popup><b>{p.title}</b><br/><Link to={`/property/${p.id}`}>View</Link></Popup></Marker>)}
</MapContainer></>}
