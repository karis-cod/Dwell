import {useEffect} from 'react';
import {Link,NavLink} from 'react-router-dom';
const ease='ease-[cubic-bezier(.7,0,.2,1)]';
export function MenuButton({open,onClick}:{open:boolean;onClick:()=>void}){
const bar=`absolute right-3 h-0.5 rounded-full bg-white transition-all duration-500 ${ease}`;
return <button onClick={onClick} aria-label={open?'Close menu':'Open menu'} aria-expanded={open} aria-controls="mobile-menu" className="relative h-11 w-11 rounded-full bg-white/10 ring-1 ring-white/25 transition hover:bg-white/20 active:scale-90 md:hidden">
<span className={`${bar} top-[17px] w-5 ${open?'translate-y-1 rotate-45':''}`}/>
<span className={`${bar} top-[25px] ${open?'w-5 -translate-y-1 -rotate-45':'w-3'}`}/>
<span className={`absolute left-3 top-[21px] h-1.5 w-1.5 rounded-full bg-accent transition-all duration-500 ${open?'scale-0 opacity-0':''}`}/></button>}
export function MenuPanel({open,onClose,items}:{open:boolean;onClose:()=>void;items:string[][]}){
useEffect(()=>{document.body.style.overflow=open?'hidden':'';const k=(e:KeyboardEvent)=>e.key==='Escape'&&onClose();addEventListener('keydown',k);return()=>{removeEventListener('keydown',k);document.body.style.overflow=''}},[open,onClose]);
return <div className={`fixed inset-0 z-[60] transition-[visibility] duration-500 md:hidden ${open?'visible':'invisible'}`}>
<button aria-label="Close menu" tabIndex={-1} onClick={onClose} className={`absolute inset-0 bg-ink/50 backdrop-blur-sm transition-opacity duration-500 ${open?'opacity-100':'opacity-0'}`}/>
<aside id="mobile-menu" className={`absolute right-0 top-0 flex h-full w-[min(88vw,360px)] flex-col overflow-y-auto rounded-l-[2rem] bg-gradient-to-b from-primary to-navy p-6 text-white shadow-2xl transition-transform duration-500 ${ease} ${open?'translate-x-0':'translate-x-full'}`}>
<div className="mb-8 flex items-center justify-between"><span className="flex items-center gap-2 font-head text-xl font-bold"><img src="/favicon.svg" alt="" className="h-9 w-9 rounded-xl ring-1 ring-white/60"/>Dwell</span>
<button onClick={onClose} aria-label="Close menu" className="grid h-11 w-11 place-items-center rounded-full bg-white/10 ring-1 ring-white/25 transition hover:rotate-90 hover:bg-white/20"><svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-white stroke-2" strokeLinecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
<nav className="flex-1">{items.map(([to,label],i)=><NavLink key={to} to={to} style={{transitionDelay:open?`${150+i*60}ms`:'0ms'}} className={({isActive})=>`group flex items-baseline gap-4 border-b border-white/10 py-4 font-head text-2xl font-semibold transition-all duration-500 ${open?'translate-x-0 opacity-100':'translate-x-8 opacity-0'} ${isActive?'text-accent':'text-white'}`}>
<span className="font-sans text-xs font-medium text-accent">{String(i+1).padStart(2,'0')}</span>{label}<span className="ml-auto -translate-x-2 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100">→</span></NavLink>)}</nav>
<div className="mt-6"><Link to="/lister/new" className="btn-accent w-full">List your place</Link><p className="mt-4 text-center text-xs text-white/60">Pay safely. Your money is held until you get your key.</p></div></aside></div>}
