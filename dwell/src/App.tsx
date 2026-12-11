import {Link,NavLink,Route,Routes,useLocation} from 'react-router-dom';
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

const nav=[['/explore','Explore'],['/map','Map'],['/messages','Messages'],['/bookings','Bookings'],['/lister','List a place'],['/account','Account']];

export default function App(){const {pathname}=useLocation();return <div className="flex min-h-screen flex-col">
<header className="sticky top-0 z-50 bg-purple/95 text-white backdrop-blur">
<div className="mx-auto flex max-w-6xl items-center gap-1 px-4 py-3">
<Link to="/" className="mr-auto flex items-center gap-2 font-head text-xl font-bold"><img src="/favicon.svg" alt="" className="h-9 w-9 rounded-xl ring-1 ring-white/60"/>Dwell</Link>
<nav className="hidden gap-1 md:flex">{nav.map(([to,label])=><NavLink key={to} to={to} className={({isActive})=>`rounded-full px-3 py-1.5 text-sm font-medium transition ${isActive?'bg-white text-purple':'hover:bg-white/15'}`}>{label}</NavLink>)}</nav>
</div></header>
<nav className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-6 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">{nav.map(([to,label])=><NavLink key={to} to={to} className={({isActive})=>`border-t-2 py-3 text-center text-[11px] font-medium transition ${isActive?'border-purple text-purple':'border-transparent text-soft'}`}>{label==='List a place'?'List':label==='Messages'?'Chats':label}</NavLink>)}</nav>
<main key={pathname} className="rise mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6"><Routes>
<Route path="/" element={<Home/>}/><Route path="/auth" element={<Auth/>}/>
<Route path="/explore" element={<Explore/>}/><Route path="/map" element={<MapPage/>}/>
<Route path="/property/:id" element={<Property/>}/><Route path="/messages" element={<Messages/>}/>
<Route path="/booking/:id" element={<Booking/>}/><Route path="/bookings" element={<Bookings/>}/>
<Route path="/account" element={<Account/>}/><Route path="/lister" element={<Lister/>}/>
<Route path="/lister/new" element={<AddListing/>}/><Route path="/admin" element={<Admin/>}/>
<Route path="*" element={<p>Page not found. <Link to="/explore" className="text-navy underline">Browse places</Link></p>}/>
</Routes></main>
<footer className="bg-navy p-6 pb-24 text-center md:pb-6 text-sm text-white">Find a place. Pay safely. Move in.</footer>
</div>}
