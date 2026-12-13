import {useCallback,useEffect,useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {getListings,total,type Property} from './api';
export function useLoad<T>(fn:()=>Promise<T>){
const [state,set]=useState<{data?:T;loading:boolean;error?:string}>({loading:true});
const reload=useCallback(()=>{fn().then(data=>set({data,loading:false})).catch(()=>set({loading:false,error:'Could not load. Refresh to try again.'}))},[fn]);
useEffect(reload,[reload]);
// When the internet comes back, try the failed load again.
useEffect(()=>{window.addEventListener('dwell-online',reload);return()=>window.removeEventListener('dwell-online',reload)},[reload]);
return {...state,reload};
}
export function useFiltered(){
const {data=[],loading,error}=useLoad(getListings);
const [q,setQ]=useSearchParams();
const get=(k:string)=>q.get(k)??'';
const put=(k:string,v:string)=>{const n=new URLSearchParams(q);if(v)n.set(k,v);else n.delete(k);setQ(n,{replace:true})};
const list=data.filter((p:Property)=>(p.area+p.title).toLowerCase().includes(get('area').toLowerCase())&&(!get('type')||p.type===get('type'))&&(!get('max')||total(p)<=Number(get('max'))))
.sort((a,b)=>get('sort')==='high'?total(b)-total(a):total(a)-total(b));
const filters=<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
<input className="field" placeholder="Area or name" aria-label="Area or name" value={get('area')} onChange={e=>put('area',e.target.value)}/>
<input className="field" type="number" placeholder="Max total (₦)" aria-label="Max total" value={get('max')} onChange={e=>put('max',e.target.value)}/>
<select className="field" aria-label="Room type" value={get('type')} onChange={e=>put('type',e.target.value)}><option value="">All room types</option>{['Single room','Self-contain','Flat'].map(t=><option key={t}>{t}</option>)}</select>
<select className="field" aria-label="Sort" value={get('sort')} onChange={e=>put('sort',e.target.value)}><option value="">Lowest price</option><option value="high">Highest price</option></select>
</div>;
return {list,loading,error,filters};
}
