// Real data from Supabase. Pages only ever call these functions, never Supabase directly.
// A "Property" here is one bookable room together with its building, so the screens stay simple.
import {explain, fnError, supabase} from './supabase';
import {silently} from './busy';
import {getUser} from '../components/session';

export type ListingStatus = 'pending' | 'approved' | 'rejected' | 'archived';
export type Property = {id: string; property_id: string; title: string; area: string; type: string; rent: number; agent: number; caution: number; other: number; lat: number; lng: number; description: string; facilities: string; photos: string[]; status: ListingStatus; roomStatus: string; lister_id: string; admin_note?: string | null; mine?: boolean; lister_name?: string; lister_verified?: boolean};
export type BookingStatus = 'requested' | 'accepted' | 'held' | 'released' | 'settled' | 'cancelled' | 'disputed' | 'refunded';
export type ReleaseChecklist = {saw_it: boolean; matches: boolean; have_key: boolean; owner_confirmed: boolean};
export type Transaction = {reference: string; amount: number; status: 'initiated' | 'successful' | 'failed'};
export type Booking = {id: string; room_id: string; renter: string; title: string; amount: number; status: BookingStatus; renter_id: string; lister_id: string; renter_name: string; lister_name: string; property_title: string; property_area: string; room_type: string; created_at: string; transactions: Transaction[]; dispute?: {id: string; reason: string; status: string}};
export type Request = Booking;

export const total = (p: Pick<Property, 'rent' | 'agent' | 'caution' | 'other'>) => p.rent + p.agent + p.caution + p.other;
export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
// Daniel's Premium idea: a few free listings, Premium for more. Checked here for now; Blessed can also enforce it in the database.
export const FREE_LISTINGS = 3;
export const isSandbox = import.meta.env.VITE_NOVAC_MODE !== 'live';

const need = <T>(r: {data: T; error: {message: string} | null}): T => { if (r.error) throw explain(r.error); return r.data; };
const rows = <T>(r: {data: T[] | null; error: {message: string} | null}): T[] => need(r) ?? [];
const one = <T>(r: {data: T; error: {message: string} | null}): NonNullable<T> => { const d = need(r); if (!d) throw new Error('Not found.'); return d as NonNullable<T>; };
const me = () => { const u = getUser(); if (!u) throw new Error('Sign in first.'); return u; };

// ---------- listings ----------
const ROOM = 'id, type, rent, agent_fee, caution_fee, other_fees, status, properties!inner(id, title, area, description, facilities, lat, lng, status, admin_note, lister_id, property_images(path, position))';
const img = (path: string) => (/^https?:/.test(path) ? path : supabase.storage.from('property-images').getPublicUrl(path).data.publicUrl);

/* eslint-disable @typescript-eslint/no-explicit-any */
function toProperty(r: any): Property {
  const p = r.properties;
  return {
    id: r.id, property_id: p.id, title: p.title, area: p.area, type: r.type,
    rent: r.rent, agent: r.agent_fee, caution: r.caution_fee, other: r.other_fees,
    lat: p.lat ?? 7.4905, lng: p.lng ?? 4.534, description: p.description ?? '', facilities: (p.facilities ?? []).join(', '),
    photos: [...(p.property_images ?? [])].sort((a: any, b: any) => a.position - b.position).map((i: any) => img(i.path)),
    status: p.status, roomStatus: r.status, lister_id: p.lister_id, admin_note: p.admin_note,
  };
}

export async function getListings() {
  const list = rows(await supabase.from('rooms').select(ROOM).eq('properties.status', 'approved').eq('status', 'available'));
  return list.map(toProperty);
}
export async function getProperty(id: string) {
  const r = need(await supabase.from('rooms').select(ROOM).eq('id', id).maybeSingle());
  if (!r) return undefined;
  const lister = one(await supabase.from('public_listers').select('full_name, verification').eq('id', (r as any).properties.lister_id).maybeSingle().then(x => ({data: x.data ?? {full_name: '', verification: 'unverified'}, error: x.error})));
  return {...toProperty(r), lister_name: lister.full_name, lister_verified: lister.verification === 'verified'};
}
export async function getMyListings() {
  const u = me();
  const list = rows(await supabase.from('rooms').select(ROOM).eq('properties.lister_id', u.id));
  return list.map(r => ({...toProperty(r), mine: true}));
}
// Admin: every building, any status. One row per building (its first room).
export async function getAllListings() {
  const list = rows(await supabase.from('rooms').select(ROOM));
  const seen = new Set<string>();
  return list.map(toProperty).filter(p => !seen.has(p.property_id) && !!seen.add(p.property_id)).sort((a, b) => Number(b.status === 'pending') - Number(a.status === 'pending'));
}
export async function decideListing(propertyId: string, status: 'approved' | 'rejected', note?: string) {
  need(await supabase.from('properties').update({status, admin_note: note ?? null}).eq('id', propertyId).select('id'));
}

export async function createListing(p: Omit<Property, 'id' | 'property_id' | 'status' | 'roomStatus' | 'lister_id' | 'mine'> & {files?: File[]}) {
  const u = me();
  if (u.role !== 'lister') throw new Error('Only lister accounts can add places.');
  const {count: used} = await supabase.from('properties').select('id', {count: 'exact', head: true}).eq('lister_id', u.id).neq('status', 'archived');
  if ((used ?? 0) >= FREE_LISTINGS) throw new Error(`Free plan limit reached (${FREE_LISTINGS} places). Premium is coming soon.`);
  const prop = one(await supabase.from('properties').insert({
    lister_id: u.id, title: p.title.trim(), area: p.area.trim(), description: p.description.trim(),
    facilities: p.facilities.split(',').map(s => s.trim()).filter(Boolean), lat: p.lat, lng: p.lng,
  }).select('id').single());
  need(await supabase.from('rooms').insert({property_id: prop.id, type: p.type, rent: p.rent, agent_fee: p.agent, caution_fee: p.caution, other_fees: p.other}));
  const files = p.files ?? [];
  const imgRows: {property_id: string; path: string; position: number}[] = [];
  for (let i = 0; i < files.length; i++) {
    const ext = (files[i].name.split('.').pop() ?? 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${u.id}/${prop.id}-${i}.${ext || 'jpg'}`;
    const up = await supabase.storage.from('property-images').upload(path, files[i], {contentType: files[i].type, upsert: true});
    if (up.error) throw explain(up.error);
    imgRows.push({property_id: prop.id, path, position: i});
  }
  if (imgRows.length) need(await supabase.from('property_images').insert(imgRows));
}

// ---------- names of the other person (profiles are private, so a safe view is used) ----------
async function names(ids: string[]) {
  const uniq = [...new Set(ids)];
  if (!uniq.length) return new Map<string, string>();
  const list = rows(await supabase.from('counterparties').select('id, full_name').in('id', uniq));
  return new Map(list.map((r: any) => [r.id as string, (r.full_name as string) || 'Dwell user']));
}

// ---------- bookings (same 8 statuses as the database) ----------
const BOOKING = 'id, room_id, renter_id, lister_id, amount, status, created_at, rooms(type, properties(title, area)), payments!payments_booking_id_fkey(reference, amount, status), disputes!disputes_booking_id_fkey(id, reason, status, created_at)';
async function toBookings(rows: any[]): Promise<Booking[]> {
  const n = await names(rows.flatMap(r => [r.renter_id, r.lister_id]));
  return rows.map(r => {
    const d = [...(r.disputes ?? [])].sort((a: any, b: any) => b.created_at.localeCompare(a.created_at))[0];
    const renter_name = n.get(r.renter_id) ?? 'Renter';
    return {
      id: r.id, room_id: r.room_id, renter: renter_name, renter_name, lister_name: n.get(r.lister_id) ?? 'Lister',
      title: r.rooms?.properties?.title ?? 'Place', property_title: r.rooms?.properties?.title ?? 'Place', property_area: r.rooms?.properties?.area ?? '', room_type: r.rooms?.type ?? '',
      amount: r.amount, status: r.status, renter_id: r.renter_id, lister_id: r.lister_id, created_at: r.created_at,
      transactions: (r.payments ?? []).map((p: any) => ({reference: p.reference, amount: p.amount, status: p.status})),
      dispute: d ? {id: d.id, reason: d.reason, status: d.status} : undefined,
    };
  });
}
export async function getRequests() {
  return toBookings(rows(await supabase.from('bookings').select(BOOKING).order('created_at', {ascending: false})));
}
export async function getBooking(id: string) {
  const r = need(await supabase.from('bookings').select(BOOKING).eq('id', id).maybeSingle());
  if (!r) throw new Error('Booking not found');
  return (await toBookings([r]))[0];
}
export async function getMyProfile() { const u = getUser(); return u ? {id: u.id, name: u.name, role: u.role} : null; }

const rpc = async (fn: string, args: Record<string, unknown>) => { const {data, error} = await supabase.rpc(fn, args); if (error) throw explain(error); return data; };
export async function requestRoom(roomId: string, offerId?: string): Promise<string> { me(); return (await rpc('request_booking', {p_room: roomId, p_offer: offerId ?? null})) as string; }
export const acceptBooking = (id: string) => rpc('accept_booking', {p_booking: id}).then(() => undefined);
export const acceptRequest = acceptBooking;
export const cancelBooking = (id: string) => rpc('cancel_booking', {p_booking: id}).then(() => undefined);
export const reportProblem = (id: string, reason: string) => {
  if (reason.trim().length < 5) return Promise.reject(new Error('Say a little more about what went wrong.'));
  return rpc('open_dispute', {p_booking: id, p_reason: reason.trim()}).then(() => undefined);
};
// The checklist is the renter's own confirmation before releasing. The database only records the release.
export const releaseBooking = (id: string, c: ReleaseChecklist) => {
  if (!(c.saw_it && c.matches && c.have_key && c.owner_confirmed)) return Promise.reject(new Error('Tick every box first.'));
  return rpc('release_booking', {p_booking: id}).then(() => undefined);
};
export const acceptReleasedMoney = (id: string) => rpc('settle_booking', {p_booking: id}).then(() => undefined);
export const acceptMoney = acceptReleasedMoney;

// ---------- payment with Novac (through Edge Functions; secret keys never reach the browser) ----------
export async function startPayment(bookingId: string) {
  const {data, error} = await supabase.functions.invoke('novac-initiate', {body: {booking_id: bookingId}});
  if (error) throw await fnError(error);
  if (!data?.checkout_url) throw new Error('Could not start the payment.');
  return data.checkout_url as string; // Novac's checkout page, or our sandbox page in test mode
}
export async function verifyPayment(reference: string, quiet = false): Promise<{status: string; paid?: boolean}> {
  if (quiet) return silently(() => verifyPayment(reference));
  const {data, error} = await supabase.functions.invoke('novac-verify', {body: {reference}});
  if (error) throw await fnError(error);
  return data as {status: string; paid?: boolean};
}
export function subscribeToBooking(id: string, cb: () => void) {
  const ch = supabase.channel(`booking-${id}-${Math.random().toString(36).slice(2)}`).on('postgres_changes', {event: '*', schema: 'public', table: 'bookings', filter: `id=eq.${id}`}, cb).subscribe();
  return () => { supabase.removeChannel(ch); };
}

// ---------- messages, offers, files and voice notes ----------
// Every chat is monitored. Messages go through the database function send_message, which refuses contact details,
// payment outside Dwell, and arranging to meet before the money is paid into Dwell. Blocked tries are kept for the Dwell team.
export type Attachment = {kind: 'image' | 'file' | 'audio'; name: string; path: string; secs: number | null};
export type Message = {id: string; sender_id: string; text: string; at: number; attachment?: Attachment; offer?: {id: string; amount: number; status: 'pending' | 'accepted' | 'declined'; proposer_id: string}};
export type Thread = {id: string; room_id: string; title: string; total: number; renter_id: string; lister_id: string; renter_name: string; lister_name: string; messages: Message[]};
const THREAD = 'id, room_id, renter_id, lister_id, created_at, rooms(type, total, properties(title)), messages!messages_conversation_id_fkey(id, sender_id, body, offer_id, created_at, attachment_path, attachment_kind, attachment_name, attachment_secs), offers!offers_conversation_id_fkey(id, proposer_id, amount, status)';
export async function getThreads(): Promise<Thread[]> {
  const list = rows(await supabase.from('conversations').select(THREAD)) as any[];
  const n = await names(list.flatMap(r => [r.renter_id, r.lister_id]));
  return list.map(r => {
    const offers = new Map<string, any>((r.offers ?? []).map((o: any) => [o.id, o]));
    const messages: Message[] = [...(r.messages ?? [])].sort((a: any, b: any) => a.created_at.localeCompare(b.created_at)).map((m: any) => {
      const o = m.offer_id ? offers.get(m.offer_id) : undefined;
      return {
        id: m.id, sender_id: m.sender_id, text: m.body ?? '', at: new Date(m.created_at).getTime(),
        attachment: m.attachment_path ? {kind: m.attachment_kind, name: m.attachment_name ?? 'File', path: m.attachment_path, secs: m.attachment_secs} : undefined,
        offer: o ? {id: o.id, amount: o.amount, status: o.status, proposer_id: o.proposer_id} : undefined,
      };
    });
    return {id: r.id, room_id: r.room_id, title: r.rooms?.properties?.title ?? 'Place', total: r.rooms?.total ?? 0, renter_id: r.renter_id, lister_id: r.lister_id, renter_name: n.get(r.renter_id) ?? 'Renter', lister_name: n.get(r.lister_id) ?? 'Lister', messages};
  }).sort((a, b) => (b.messages[b.messages.length - 1]?.at ?? 0) - (a.messages[a.messages.length - 1]?.at ?? 0));
}
// Opens (or creates) the chat between the signed-in renter and the lister of a room.
export async function startChat(roomId: string) {
  const u = me();
  const existing = need(await supabase.from('conversations').select('id').eq('room_id', roomId).eq('renter_id', u.id).maybeSingle());
  if (existing) return existing.id as string;
  const room = one(await supabase.from('rooms').select('properties!inner(lister_id)').eq('id', roomId).single()) as any;
  const row = one(await supabase.from('conversations').insert({room_id: roomId, renter_id: u.id, lister_id: room.properties.lister_id}).select('id').single());
  return row.id as string;
}

export type SendResult = {sent: true} | {sent: false; reason: string};
export const BLOCK_TEXT: Record<string, string> = {
  contact: 'Phone numbers, emails, links and social accounts cannot be shared here. Keep the conversation on Dwell.',
  payment: 'Do not arrange payment outside Dwell. Pay on Dwell and your money is held until you get the key.',
  meet_first: 'Pay on Dwell first. Once your payment is held, you can arrange to see the place.',
  too_many: 'Too many blocked messages. You can message again in an hour.',
};
async function send(conversationId: string, args: {p_body?: string | null; p_path?: string; p_kind?: string; p_name?: string; p_secs?: number}): Promise<SendResult> {
  me();
  const {data, error} = await supabase.rpc('send_message', {p_conversation: conversationId, ...args});
  if (error) throw explain(error);
  return data?.sent ? {sent: true} : {sent: false, reason: BLOCK_TEXT[data?.reason as string] ?? 'That message was not sent.'};
}
export const sendMessage = (conversationId: string, text: string) => send(conversationId, {p_body: text});

export const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = /^(image\/(jpeg|png|webp|gif)|application\/(pdf|msword|vnd\.openxmlformats-officedocument\.wordprocessingml\.document)|audio\/.+)$/;
async function upload(conversationId: string, blob: Blob, ext: string, name: string) {
  const path = `${conversationId}/${me().id}-${Date.now()}.${ext.replace(/[^a-z0-9]/gi, '') || 'bin'}`;
  const up = await supabase.storage.from('chat-files').upload(path, blob, {contentType: blob.type || 'application/octet-stream'});
  if (up.error) throw explain(up.error);
  return path;
}
// Photos, PDFs and Word files, up to 10 MB.
export async function sendFile(conversationId: string, file: File): Promise<SendResult> {
  if (file.size > MAX_FILE) throw new Error('That file is bigger than 10 MB.');
  if (!FILE_TYPES.test(file.type)) throw new Error('Send a photo, a PDF or a Word file.');
  const path = await upload(conversationId, file, file.name.split('.').pop() ?? 'bin', file.name);
  const res = await send(conversationId, {p_path: path, p_kind: file.type.startsWith('image/') ? 'image' : 'file', p_name: file.name.slice(0, 120)});
  if (!res.sent) await supabase.storage.from('chat-files').remove([path]);
  return res;
}
export async function sendVoice(conversationId: string, blob: Blob, secs: number): Promise<SendResult> {
  if (blob.size > 5 * 1024 * 1024) throw new Error('That voice note is too long.');
  const ext = blob.type.includes('mp4') ? 'm4a' : blob.type.includes('ogg') ? 'ogg' : 'webm';
  const path = await upload(conversationId, blob, ext, 'Voice note');
  return send(conversationId, {p_path: path, p_kind: 'audio', p_name: 'Voice note', p_secs: Math.max(1, Math.min(300, Math.round(secs)))});
}
const urls = new Map<string, {url: string; until: number}>();
export async function fileUrl(path: string) {
  const hit = urls.get(path);
  if (hit && hit.until > Date.now()) return hit.url;
  const {data} = await supabase.storage.from('chat-files').createSignedUrl(path, 3600);
  if (!data) throw new Error('Could not open the file.');
  urls.set(path, {url: data.signedUrl, until: Date.now() + 50 * 60 * 1000});
  return data.signedUrl;
}

// Offers: only the lister sends them, never above the listed price. The renter accepts or declines.
export const createOffer = (conversationId: string, amount: number) => rpc('create_offer', {p_conversation: conversationId, p_amount: Math.round(amount)}).then(() => undefined);
export const answerOffer = (offerId: string, accept: boolean) => rpc('respond_offer', {p_offer: offerId, p_accept: accept}).then(() => undefined);
export function subscribeToMessages(cb: () => void) {
  const ch = supabase.channel(`chat-${Math.random().toString(36).slice(2)}`)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'messages'}, cb)
    .on('postgres_changes', {event: '*', schema: 'public', table: 'offers'}, cb).subscribe();
  return () => { supabase.removeChannel(ch); };
}

// ---------- monitoring (admin) ----------
export type Flag = {id: string; conversation_id: string; user_name: string; body: string; reason: string; reviewed: boolean; created_at: string};
export async function getFlags(): Promise<Flag[]> {
  const list = rows(await supabase.from('moderation_flags').select('id, conversation_id, user_id, body, reason, reviewed, created_at').order('created_at', {ascending: false}).limit(200)) as any[];
  const n = await names(list.map(f => f.user_id));
  return list.map(f => ({id: f.id, conversation_id: f.conversation_id, user_name: n.get(f.user_id) ?? 'User', body: f.body ?? '', reason: f.reason, reviewed: f.reviewed, created_at: f.created_at}));
}
export async function markFlagReviewed(id: string) { need(await supabase.from('moderation_flags').update({reviewed: true}).eq('id', id).select('id')); }

// ---------- verification ----------
export type Verification = {id: string; user_id: string; name: string; phone: string; status: 'unverified' | 'pending' | 'verified' | 'rejected'; created_at: string; id_doc_path: string; authority_doc_path: string | null};
export async function getMyVerification() {
  const u = me();
  const r = need(await supabase.from('verification_requests').select('status, created_at').eq('user_id', u.id).order('created_at', {ascending: false}).limit(1).maybeSingle());
  return {profile: u.verification, request: (r?.status as string | undefined) ?? null};
}
export async function submitVerification(idFile: File, letterFile: File | null, ownerPhone: string) {
  const u = me();
  const put = async (f: File, tag: string) => {
    const ext = (f.name.split('.').pop() ?? 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
    const path = `${u.id}/${tag}-${Date.now()}.${ext}`;
    const up = await supabase.storage.from('verification-docs').upload(path, f, {contentType: f.type});
    if (up.error) throw explain(up.error);
    return path;
  };
  const id_doc_path = await put(idFile, 'id');
  const authority_doc_path = letterFile ? await put(letterFile, 'owner-letter') : null;
  need(await supabase.from('verification_requests').insert({user_id: u.id, id_doc_path, authority_doc_path, owner_phone: ownerPhone.trim() || null, status: 'pending'}));
}
export async function getVerifications(): Promise<Verification[]> {
  const list = rows(await supabase.from('verification_requests').select('id, user_id, owner_phone, status, created_at, id_doc_path, authority_doc_path, profiles!verification_requests_user_id_fkey(full_name, phone)').order('created_at', {ascending: false})) as any[];
  return list.map(r => ({id: r.id, user_id: r.user_id, name: r.profiles?.full_name || 'Lister', phone: r.owner_phone || r.profiles?.phone || '', status: r.status, created_at: r.created_at, id_doc_path: r.id_doc_path, authority_doc_path: r.authority_doc_path}));
}
export async function decideVerification(v: Verification, status: 'verified' | 'rejected') {
  const admin = me();
  need(await supabase.from('verification_requests').update({status, reviewed_by: admin.id}).eq('id', v.id).select('id'));
  need(await supabase.from('profiles').update({verification: status}).eq('id', v.user_id).select('id'));
}
export async function getDocUrl(path: string) {
  const {data} = await supabase.storage.from('verification-docs').createSignedUrl(path, 120);
  return data?.signedUrl ?? null;
}

// ---------- admin disputes ----------
export const resolveDispute = (disputeId: string, outcome: 'refund' | 'pay_lister') => rpc('resolve_dispute', {p_dispute: disputeId, p_refund: outcome === 'refund', p_note: null}).then(() => undefined);

export async function updateProfile(name: string, phone: string) {
  const u = me();
  const {error} = await supabase.from('profiles').update({full_name: name.trim(), phone: phone.trim() || null}).eq('id', u.id);
  if (error) throw new Error(/phone/i.test(error.message) ? 'Enter a valid phone number, like 0801 234 5678.' : error.message);
}
