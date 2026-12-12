// Fake data for now. Keep these function names; swap the insides for Supabase.
export type Property={id:string;title:string;area:string;type:string;rent:number;agent:number;caution:number;other:number;lat:number;lng:number;description:string;facilities:string;photos:string[];status:'pending'|'approved';mine?:boolean};
export type Request={id:string;renter:string;title:string;amount:number;status:'requested'|'accepted'|'released'|'settled'};
export const total=(p:Pick<Property,'rent'|'agent'|'caution'|'other'>)=>p.rent+p.agent+p.caution+p.other;
export const naira=(n:number)=>'₦'+n.toLocaleString('en-NG');
const base={description:'Sample listing for the demo.',facilities:'Water, prepaid meter, fenced compound',photos:[] as string[]}
const img=(i:string)=>`https://images.unsplash.com/photo-${i}?auto=format&fit=crop&w=900&q=70`;;
const properties:Property[]=[
{...base,id:'1',title:'Sample Lodge',area:'Campus gate',type:'Self-contain',rent:150000,agent:15000,caution:15000,other:0,lat:7.4986,lng:4.5232,photos:[img('1522708323590-d24dbb6b0267'),img('1493809842364-78817add7ffb')],status:'approved',mine:true},
{...base,id:'2',title:'Sample Flat 2',area:'Mayfair',type:'Flat',rent:250000,agent:25000,caution:25000,other:0,lat:7.4905,lng:4.545,photos:[img('1502672260266-1c1ef2d93688'),img('1560448204-e02f11c3d0e2')],status:'approved'},
{...base,id:'3',title:'Sample Room 5',area:'Asherifa',type:'Single room',rent:100000,agent:10000,caution:10000,other:0,lat:7.481,lng:4.535,photos:[img('1555854877-bab0e564b8d5'),img('1493809842364-78817add7ffb')],status:'approved'}];
const requests:Request[]=[
{id:'r1',renter:'Tunde',title:'Sample Lodge',amount:180000,status:'requested'},
{id:'r2',renter:'Ada',title:'Sample Lodge',amount:180000,status:'released'}];
export async function getListings(){return properties.filter(p=>p.status==='approved')}
export async function getProperty(id:string){return properties.find(p=>p.id===id)}
export async function getMyListings(){return properties.filter(p=>p.mine)}
export async function createListing(p:Omit<Property,'id'|'status'|'mine'>){properties.push({...p,id:String(Date.now()),status:'pending',mine:true})}
export async function getRequests(){return requests.map(r=>({...r}))}
export async function acceptRequest(id:string){const r=requests.find(x=>x.id===id);if(r?.status==='requested')r.status='accepted'}
export async function acceptMoney(id:string){const r=requests.find(x=>x.id===id);if(r?.status==='released')r.status='settled'}
export async function requestRoom(propertyId:string){const p=await getProperty(propertyId);if(p&&!requests.some(r=>r.id===p.id))requests.push({id:p.id,renter:'You',title:p.title,amount:total(p),status:'requested'})}
