import {Link} from 'react-router-dom';
import {naira,total} from '../lib/api';
import Art from '../lib/Art';
import {useFiltered} from '../lib/hooks';
export default function Explore(){
const {list,loading,error,filters}=useFiltered();
return <><section className="hero mb-6"><h1>Find a place near campus</h1><p className="max-w-md text-white/80">See the full price up front. Release your money only after you get your key.</p></section>
<div className="card -mt-12 relative mx-2 mb-6 sm:mx-6">{filters}</div>
{loading?<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{[1,2,3].map(i=><div key={i} className="skeleton h-72"/>)}</div>:error?<p role="alert">{error}</p>:!list.length?<div className="card py-12 text-center"><h2>No place matches</h2><p className="text-soft">Clear a filter to see more.</p></div>:
<><p className="mb-3 text-sm text-soft">{list.length} {list.length===1?'place':'places'}</p><div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{list.map((p,i)=><Link key={p.id} to={`/property/${p.id}`} style={{animationDelay:`${i*80}ms`}} className="rise group block">
<article className="card h-full overflow-hidden !p-0 group-hover:-translate-y-1.5 group-hover:shadow-xl group-hover:shadow-purple/15"><div className="relative h-48 overflow-hidden">
{p.photos[0]?<img src={p.photos[0]} alt={p.title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105"/>:<Art className="h-full transition duration-500 group-hover:scale-105"/>}
<span className="absolute left-3 top-3 rounded-full bg-white px-3 py-1 text-xs font-semibold text-navy">{p.type}</span></div>
<div className="p-4"><h3 className="text-lg">{p.title}</h3><p className="text-sm text-soft">{p.area}</p><p className="mt-3 border-t border-line pt-3 font-head text-2xl font-bold text-purple">{naira(total(p))} <span className="font-sans text-xs font-normal text-soft">all-in</span></p></div></article></Link>)}</div></>}</>}
