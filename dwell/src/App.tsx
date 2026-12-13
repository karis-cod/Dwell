import {useCallback,useEffect,useState} from 'react';
import {MenuButton,MenuPanel} from './components/MobileMenu';
import ErrorBoundary from './components/ErrorBoundary';
import {Link,NavLink,Route,Routes,useLocation} from 'react-router-dom';
import Footer from './components/Footer';
import Home from './pages/Home';
import Auth from './pages/Auth';
import Explore from './pages/Explore';
import MapPage from './pages/MapPage';
import Property from './pages/Property';
import Messages from './pages/Messages';
import Booking from './pages/Booking';
import Bookings from './pages/Bookings';
import Account from './pages/Account';
import Lister from './pages/Lister';
import AddListing from './pages/AddListing';
import Admin from './pages/Admin';
import AuthGate from './components/AuthGate';
import {useSession} from './components/session';
import RequireAuth from './components/RequireAuth';
import LoadingOverlay from './components/LoadingOverlay';
import {configured} from './lib/supabase';

const baseNav=[['/explore','Explore'],['/map','Map'],['/messages','Messages'],['/bookings','Bookings'],['/lister','List a place'],['/account','Account']];

export default function App(){const {pathname}=useLocation();const user=useSession();const nav=user?(user.role==='admin'?[...baseNav,['/admin','Admin']]:baseNav):[...baseNav.filter(([t])=>t!=='/account'),['/auth','Sign up / Log in']];const [open,setOpen]=useState(false);const close=useCallback(()=>setOpen(false),[]);useEffect(()=>{window.scrollTo(0,0);close()},[pathname,close]);return <div className="flex min-h-screen flex-col">
<header className="sticky top-0 z-50 bg-purple/95 text-white backdrop-blur">
<div className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3">
<Link to="/" className="mr-auto flex items-center gap-2 font-head text-xl font-bold"><img src="/favicon.svg" alt="" className="h-9 w-9 rounded-xl ring-1 ring-white/60"/>Dwell</Link>
<nav className="hidden gap-1 md:flex">{nav.map(([to,label])=><NavLink key={to} to={to} className={({isActive})=>`rounded-full px-3 py-1.5 text-sm font-medium transition ${isActive?'bg-white text-purple':'hover:bg-white/15'}`}>{label}</NavLink>)}</nav>
<MenuButton open={open} onClick={()=>setOpen(o=>!o)}/></div></header>
<MenuPanel open={open} onClose={close} items={nav}/>
<AuthGate/>
<LoadingOverlay/>
{!configured&&<p role="alert" className="bg-accent px-4 py-2 text-center text-sm font-medium text-primary">Dwell is not connected to its database yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env (see .env.example), then restart.</p>}
<main key={pathname} className="rise mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6"><ErrorBoundary><Routes>
<Route path="/" element={<Home/>}/><Route path="/auth" element={<Auth/>}/>
<Route path="/explore" element={<Explore/>}/><Route path="/map" element={<MapPage/>}/>
<Route path="/property/:id" element={<Property/>}/><Route path="/messages" element={<RequireAuth><Messages/></RequireAuth>}/>
<Route path="/booking/:id" element={<RequireAuth><Booking/></RequireAuth>}/><Route path="/bookings" element={<RequireAuth><Bookings/></RequireAuth>}/>
<Route path="/account" element={<RequireAuth><Account/></RequireAuth>}/><Route path="/lister" element={<RequireAuth><Lister/></RequireAuth>}/>
<Route path="/lister/new" element={<RequireAuth role="lister"><AddListing/></RequireAuth>}/><Route path="/admin" element={<RequireAuth role="admin"><Admin/></RequireAuth>}/>
<Route path="*" element={<p>Page not found. <Link to="/explore" className="text-navy underline">Browse places</Link></p>}/>
</Routes></ErrorBoundary></main>
<Footer/>
</div>}
