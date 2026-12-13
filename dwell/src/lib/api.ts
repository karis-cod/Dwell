import {getRole} from '../components/demoRole';
// Fake data for now. Keep these function names; swap the insides for Supabase.
export type Property={id:string;title:string;area:string;type:string;rent:number;agent:number;caution:number;other:number;lat:number;lng:number;description:string;facilities:string;photos:string[];status:'pending'|'approved'|'rejected';mine?:boolean};
export type BookingStatus='requested'|'accepted'|'held'|'released'|'settled'|'cancelled'|'disputed'|'refunded';
export type ReleaseChecklist={saw_it:boolean;matches:boolean;have_key:boolean;owner_confirmed:boolean};
export type Transaction={reference:string;amount:number;status:'initiated'|'paid'|'refunded'|'paid_out'};
export type Booking={id:string;renter:string;title:string;amount:number;status:BookingStatus;renter_id:string;lister_id:string;renter_name:string;lister_name:string;property_title:string;property_area:string;room_type:string;transactions:Transaction[];dispute?:{reason:string}};
export type Request=Booking;
export const total=(p:Pick<Property,'rent'|'agent'|'caution'|'other'>)=>p.rent+p.agent+p.caution+p.other;
export const naira=(n:number)=>'₦'+n.toLocaleString('en-NG');
const base={description:'Sample listing for the demo.',facilities:'Water, prepaid meter, fenced compound',photos:[] as string[]}
const img=(i:string)=>`https://images.unsplash.com/photo-${i}?auto=format&fit=crop&w=900&q=70`;;
const properties:Property[]=[
{...base,id:'1',title:'Sample Lodge',area:'Campus gate',type:'Self-contain',rent:150000,agent:15000,caution:15000,other:0,lat:7.4986,lng:4.5232,photos:[img('1522708323590-d24dbb6b0267'),img('1493809842364-78817add7ffb')],status:'approved',mine:true},
{...base,id:'2',title:'Sample Flat 2',area:'Mayfair',type:'Flat',rent:250000,agent:25000,caution:25000,other:0,lat:7.4905,lng:4.545,photos:[img('1502672260266-1c1ef2d93688'),img('1560448204-e02f11c3d0e2')],status:'approved'},
{...base,id:'3',title:'Sample Room 5',area:'Asherifa',type:'Single room',rent:100000,agent:10000,caution:10000,other:0,lat:7.481,lng:4.535,photos:[img('1555854877-bab0e564b8d5'),img('1493809842364-78817add7ffb')],status:'approved'},
{...base,id:'4',title:'Sample Hostel Block B',area:'Parakin',type:'Single room',rent:90000,agent:9000,caution:9000,other:0,lat:7.488,lng:4.55,photos:[img('1502672260266-1c1ef2d93688')],status:'pending'}];

const mk=(b:Partial<Booking>&Pick<Booking,'id'|'renter'|'title'|'amount'|'status'>):Booking=>({renter_id:'u-'+b.renter.toLowerCase(),lister_id:'lister-1',renter_name:b.renter,lister_name:'Mr Adeyemi',property_title:b.title,property_area:'Campus gate',room_type:'Self-contain',transactions:[],...b});
const paid=(ref:string,amount:number):Transaction[]=>[{reference:ref,amount,status:'paid'}];
const requests:Booking[]=[
mk({id:'r1',renter:'Tunde',title:'Sample Lodge',amount:180000,status:'requested'}),
mk({id:'r2',renter:'Ada',title:'Sample Lodge',amount:180000,status:'released',transactions:paid('DW-DEMO-0002',180000)}),
mk({id:'r3',renter:'You',title:'Sample Flat 2',amount:300000,status:'accepted',property_area:'Mayfair',room_type:'Flat',renter_id:'me',lister_name:'Mrs Bello',lister_id:'lister-2'}),
mk({id:'r4',renter:'Chidi',title:'Sample Room 5',amount:120000,status:'disputed',property_area:'Asherifa',room_type:'Single room',transactions:paid('DW-DEMO-0004',120000),dispute:{reason:'The room is smaller than in the photos and the lister has not come with the key.'}}),
mk({id:'r5',renter:'You',title:'Sample Lodge',amount:180000,status:'held',renter_id:'me',transactions:paid('DW-DEMO-0005',180000)})];

export type Message={id:string;from:'renter'|'lister';text:string;at:number;offer?:{amount:number;status:'pending'|'accepted'|'declined'}};
export type Thread={id:string;property_id:string;title:string;renter_name:string;lister_name:string;messages:Message[]};
const t0=Date.now();
const threads:Thread[]=[
{id:'t1',property_id:'1',title:'Sample Lodge',renter_name:'You',lister_name:'Mr Adeyemi',messages:[
{id:'m1',from:'renter',text:'Good evening. Is the room still available for this session?',at:t0-36e5*5},
{id:'m2',from:'lister',text:'Yes, it is. You can come and see it on Saturday.',at:t0-36e5*4},
{id:'m3',from:'renter',text:'Can we agree a lower price?',at:t0-36e5*3,offer:{amount:170000,status:'pending'}}]},
{id:'t2',property_id:'2',title:'Sample Flat 2',renter_name:'You',lister_name:'Mrs Bello',messages:[{id:'m4',from:'lister',text:'Welcome. Ask me anything about the flat.',at:t0-36e5*26}]}];

export type Verification={id:string;name:string;phone:string;kind:'Lister ID and owner letter';status:'pending'|'approved'|'rejected'};
const verifications:Verification[]=[
{id:'v1',name:'Mr Adeyemi',phone:'0801 000 0001',kind:'Lister ID and owner letter',status:'approved'},
{id:'v2',name:'Mrs Bello',phone:'0802 000 0002',kind:'Lister ID and owner letter',status:'pending'},
{id:'v3',name:'Mr Okon',phone:'0803 000 0003',kind:'Lister ID and owner letter',status:'pending'}];

// Demo only: the data survives a page refresh on this device. Real data lives in Supabase later.
const KEY='dwell-demo-db-v2';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify({properties,requests,threads,verifications}))}catch{/* private window: demo still works until refresh */}};
(()=>{try{const raw=localStorage.getItem(KEY);if(!raw)return;const d=JSON.parse(raw);
properties.splice(0,properties.length,...d.properties);requests.splice(0,requests.length,...d.requests);threads.splice(0,threads.length,...d.threads);verifications.splice(0,verifications.length,...d.verifications)}catch{/* ignore a broken save */}})();
export function resetDemoData(){try{localStorage.removeItem(KEY)}catch{/* ignore */}location.reload()}

const listeners=new Map<string,Set<()=>void>>();
const ping=(id:string)=>{save();listeners.get(id)?.forEach(f=>f())};
const find=(id:string)=>{const b=requests.find(x=>x.id===id);if(!b)throw new Error('Booking not found');return b};
const need=(b:Booking,...ok:BookingStatus[])=>{if(!ok.includes(b.status))throw new Error(`This booking is ${b.status}, so you cannot do that now.`)};

export async function getListings(){return properties.filter(p=>p.status==='approved')}
export async function getProperty(id:string){return properties.find(p=>p.id===id)}
export async function getMyListings(){return properties.filter(p=>p.mine)}
export async function createListing(p:Omit<Property,'id'|'status'|'mine'>){properties.push({...p,id:String(Date.now()),status:'pending',mine:true});save()}

// ---- bookings (same 8 statuses as the database) ----
export async function getRequests(){return requests.map(r=>({...r}))}
export async function getBooking(id:string){return {...find(id)}}
export async function getMyProfile(){return {id:'me',name:'You',role:getRole()}}
export async function requestRoom(propertyId:string){const p=await getProperty(propertyId);if(p&&!requests.some(r=>r.id===p.id)){requests.push(mk({id:p.id,renter:'You',renter_id:'me',title:p.title,amount:total(p),status:'requested',property_area:p.area,room_type:p.type}));save()}}
export async function acceptBooking(id:string){const b=find(id);need(b,'requested');b.status='accepted';ping(id)}
export const acceptRequest=acceptBooking;
export async function cancelBooking(id:string){const b=find(id);need(b,'requested','accepted');b.status='cancelled';ping(id)}
export async function reportProblem(id:string,reason:string){const b=find(id);need(b,'held','released');if(!reason.trim())throw new Error('Say what went wrong.');b.status='disputed';b.dispute={reason:reason.trim()};ping(id)}
export async function releaseBooking(id:string,c:ReleaseChecklist){const b=find(id);need(b,'held');if(!(c.saw_it&&c.matches&&c.have_key&&c.owner_confirmed))throw new Error('Tick every box first.');b.status='released';ping(id)}
export async function acceptReleasedMoney(id:string){const b=find(id);need(b,'released');b.status='settled';b.transactions.forEach(t=>{if(t.status==='paid')t.status='paid_out'});ping(id)}
export const acceptMoney=acceptReleasedMoney;

// ---- payment (Novac sandbox) ----
// Sandbox: we send the person to our own simulated checkout. Live: the Edge Function "novac-initiate" returns Novac's checkout link.
// Only server code ever marks a booking paid; the browser asks "verify" and the server checks with Novac.
const LIVE=import.meta.env.VITE_NOVAC_MODE==='live';
export const isSandbox=!LIVE;
export async function startPayment(id:string){const b=find(id);need(b,'accepted');
if(LIVE){const r=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/novac-initiate`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`},body:JSON.stringify({booking_id:id})});
const j=await r.json();if(!r.ok||!j.checkout_url)throw new Error(j.error??'Could not start the payment.');return j.checkout_url as string}
const ref='DW-'+Math.random().toString(36).slice(2,10).toUpperCase();b.transactions=[{reference:ref,amount:b.amount,status:'initiated'}];ping(id);
return `/booking/${id}?reference=${ref}&status=simulated`}
export async function verifyPayment(reference:string){
if(LIVE){const r=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/novac-verify`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`},body:JSON.stringify({reference})});
const j=await r.json();if(!r.ok)throw new Error(j.error??'Could not confirm the payment.');return j as {status:string}}
const b=requests.find(x=>x.transactions.some(t=>t.reference===reference));if(!b)throw new Error('Payment reference not found.');
if(b.status==='accepted'){b.status='held';b.transactions.forEach(t=>{if(t.reference===reference)t.status='paid'});ping(b.id)}
return {status:b.status}}
export function subscribeToBooking(id:string,cb:()=>void){const s=listeners.get(id)??new Set();s.add(cb);listeners.set(id,s);return()=>{s.delete(cb)}}

// ---- messages and price offers ----
export async function getThreads(){return threads.map(t=>({...t,messages:[...t.messages]}))}
export async function getThread(id:string){const t=threads.find(x=>x.id===id);return t?{...t,messages:[...t.messages]}:undefined}
const addMsg=(id:string,text:string,offer?:Message['offer'])=>{const t=threads.find(x=>x.id===id);if(!t)throw new Error('Chat not found');
t.messages.push({id:'m'+Date.now()+Math.random().toString(36).slice(2,5),from:getRole()==='lister'?'lister':'renter',text,at:Date.now(),offer});save()};
export async function sendMessage(id:string,text:string){if(text.trim())addMsg(id,text.trim())}
export async function sendOffer(id:string,amount:number){if(!(amount>0))throw new Error('Enter an amount.');addMsg(id,'I would like to offer this price.',{amount,status:'pending'})}
export async function answerOffer(id:string,messageId:string,accept:boolean){const m=threads.find(t=>t.id===id)?.messages.find(x=>x.id===messageId);if(m?.offer?.status==='pending'){m.offer.status=accept?'accepted':'declined';save()}}

// ---- admin ----
export async function getAllListings(){return [...properties].sort((a,b)=>Number(b.status==='pending')-Number(a.status==='pending'))}
export async function decideListing(id:string,status:'approved'|'rejected'){const p=properties.find(x=>x.id===id);if(p){p.status=status;save()}}
export async function getVerifications(){return verifications.map(v=>({...v}))}
export async function submitVerification(name:string,phone:string){verifications.unshift({id:'v'+Date.now(),name:name||'New lister',phone,kind:'Lister ID and owner letter',status:'pending'});save()}
export async function decideVerification(id:string,status:'approved'|'rejected'){const v=verifications.find(x=>x.id===id);if(v){v.status=status;save()}}
export async function resolveDispute(id:string,outcome:'refund'|'pay_lister'){const b=find(id);need(b,'disputed');
if(outcome==='refund'){b.status='refunded';b.transactions.forEach(t=>{if(t.status==='paid')t.status='refunded'})}else{b.status='settled';b.transactions.forEach(t=>{if(t.status==='paid')t.status='paid_out'})}ping(id)}
