// /booking/:id — status steps, pay, release checklist, report a problem. Buttons depend on status and role.
// Novac sends the renter back to /booking/:id?ref=KH...; we re-check that payment on the server.
import { useCallback, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  acceptBooking, acceptReleasedMoney, cancelBooking, getBooking, getMyProfile, releaseBooking, reportProblem,
  startPayment, subscribeToBooking, verifyPayment, type Booking, type BookingStatus, type ReleaseChecklist,
} from "../lib/api";
import { naira } from "../lib/format";
import { Btn, Notice, Spinner } from "../lib/ui";

const STEPS: { key: BookingStatus; label: string }[] = [
  { key: "requested", label: "Requested" },
  { key: "accepted", label: "Accepted" },
  { key: "held", label: "Held" },
  { key: "released", label: "Released" },
  { key: "settled", label: "Settled" },
];
const CHECKS: { key: keyof ReleaseChecklist; label: string }[] = [
  { key: "saw_it", label: "I saw the place" },
  { key: "matches", label: "It matches the listing" },
  { key: "have_key", label: "I have the key" },
  { key: "owner_confirmed", label: "The owner or authorised agent confirmed" },
];
const NONE: ReleaseChecklist = { saw_it: false, matches: false, have_key: false, owner_confirmed: false };

export default function BookingPage() {
  const { id = "" } = useParams();
  const [params, setParams] = useSearchParams();
  const [b, setB] = useState<Booking | null>(null);
  const [myId, setMyId] = useState("");
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [checks, setChecks] = useState<ReleaseChecklist>(NONE);
  const [mode, setMode] = useState<"" | "release" | "problem">("");
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    try { setB(await getBooking(id)); } catch (e) { setErr((e as Error).message); }
  }, [id]);

  useEffect(() => {
    getMyProfile().then((p) => setMyId(p?.id ?? ""));
    load();
    return subscribeToBooking(id, load);
  }, [id, load]);

  // Back from checkout (Novac adds ?reference=...&status=...): confirm with the server, never trust the URL.
  const ref = params.get("reference");
  useEffect(() => {
    if (!ref) return;
    setNote("Confirming your payment…");
    verifyPayment(ref)
      .then(() => setNote("Payment confirmed. Your money is now held."))
      .catch((e) => { setNote(""); setErr(e.message); })
      .finally(() => { setParams({}, { replace: true }); load(); });
  }, [ref]); // eslint-disable-line react-hooks/exhaustive-deps

  async function run(fn: () => Promise<unknown>, done?: string) {
    setBusy(true); setErr(""); setNote("");
    try { await fn(); if (done) setNote(done); await load(); setMode(""); } catch (e) { setErr((e as Error).message); }
    finally { setBusy(false); }
  }

  if (!b) return err ? <div className="p-6"><Notice kind="error">{err}</Notice></div> : <Spinner label="Loading booking…" />;

  const isRenter = myId === b.renter_id;
  const isLister = myId === b.lister_id;
  const idx = STEPS.findIndex((s) => s.key === b.status);
  const allChecked = Object.values(checks).every(Boolean);

  return (
    <main className="mx-auto max-w-2xl space-y-5 p-4">
      <Link to="/bookings" className="text-sm text-slate-500">‹ My bookings</Link>
      <h1 className="text-xl font-semibold text-slate-900">{b.property_title}</h1>
      <p className="text-sm text-slate-600">{b.room_type} · {b.property_area}</p>

      {idx >= 0 ? (
        <ol className="flex flex-wrap gap-2 text-sm" aria-label="Booking progress">
          {STEPS.map((s, i) => (
            <li key={s.key} aria-current={i === idx ? "step" : undefined}
              className={`rounded-full px-3 py-1 ${i < idx ? "bg-emerald-100 text-emerald-900" : i === idx ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-500"}`}>
              {s.label}
            </li>
          ))}
        </ol>
      ) : (
        <Notice kind={b.status === "refunded" ? "ok" : "info"}>
          {b.status === "cancelled" && "This booking was cancelled."}
          {b.status === "refunded" && "Admin ruled in your favour. The money goes back to the renter (simulated)."}
          {b.status === "disputed" && "A problem was reported. The money is frozen until admin decides."}
        </Notice>
      )}
      {b.status === "disputed" && idx < 0 && b.dispute && (
        <Notice kind="info">Reported: “{b.dispute.reason}”. Nothing can be released or accepted while this is open.</Notice>
      )}

      <section className="rounded-lg border border-slate-200 p-4">
        <dl className="grid grid-cols-2 gap-y-2 text-sm">
          <dt className="text-slate-500">Renter</dt><dd>{b.renter_name}</dd>
          <dt className="text-slate-500">Landlord or agent</dt><dd>{b.lister_name}</dd>
          <dt className="text-slate-500">All-in total</dt><dd className="text-lg font-semibold text-slate-900">{naira(b.amount)}</dd>
        </dl>
        {b.transactions.length > 0 && (
          <p className="mt-3 text-xs text-slate-500">Payment reference: {b.transactions[0].reference}</p>
        )}
      </section>

      {note && <Notice kind="ok">{note}</Notice>}
      {err && <Notice kind="error">{err}</Notice>}

      {/* Actions, by status and role */}
      {b.status === "requested" && isLister && (
        <div className="flex gap-2">
          <Btn disabled={busy} onClick={() => run(() => acceptBooking(b.id), "Request accepted. The renter can now pay.")}>Accept request</Btn>
          <Btn tone="ghost" disabled={busy} onClick={() => run(() => cancelBooking(b.id))}>Decline</Btn>
        </div>
      )}
      {b.status === "requested" && isRenter && (
        <div className="space-y-2">
          <Notice>Waiting for {b.lister_name} to accept your request.</Notice>
          <Btn tone="ghost" disabled={busy} onClick={() => run(() => cancelBooking(b.id))}>Cancel request</Btn>
        </div>
      )}

      {b.status === "accepted" && isRenter && (
        <div className="space-y-2">
          <Btn disabled={busy} onClick={() => run(async () => { window.location.href = await startPayment(b.id); })}>
            Pay {naira(b.amount)} (test mode)
          </Btn>
          <p className="text-xs text-slate-500">Sandbox payment · settlement simulated. The money is held, not sent to the lister.</p>
          <Btn tone="ghost" disabled={busy} onClick={() => run(() => cancelBooking(b.id))}>Cancel booking</Btn>
        </div>
      )}
      {b.status === "accepted" && isLister && <Notice>Waiting for the renter to pay. Nothing is paid to you yet.</Notice>}

      {b.status === "held" && isRenter && mode === "" && (
        <div className="space-y-2">
          <Notice kind="ok">Your money is held. Visit the place and collect the key before you release it.</Notice>
          <div className="flex gap-2">
            <Btn onClick={() => setMode("release")}>Release money</Btn>
            <Btn tone="danger" onClick={() => setMode("problem")}>Report a problem</Btn>
          </div>
        </div>
      )}
      {b.status === "held" && isLister && (
        <Notice>The renter has paid and the money is held. You will be able to accept it once they have the key and release it.</Notice>
      )}

      {b.status === "held" && isRenter && mode === "release" && (
        <fieldset className="space-y-2 rounded-lg border border-slate-300 p-4">
          <legend className="px-1 text-sm font-semibold">Before you release</legend>
          {CHECKS.map((c) => (
            <label key={c.key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={checks[c.key]} onChange={(e) => setChecks({ ...checks, [c.key]: e.target.checked })} />
              {c.label}
            </label>
          ))}
          <p className="text-xs text-rose-700">Releasing cannot be undone.</p>
          <div className="flex gap-2">
            <Btn disabled={busy || !allChecked} onClick={() => run(() => releaseBooking(b.id, checks), "Money released. Waiting for the lister to accept.")}>
              Release {naira(b.amount)}
            </Btn>
            <Btn tone="ghost" onClick={() => setMode("")}>Back</Btn>
          </div>
        </fieldset>
      )}
      {b.status === "held" && isRenter && mode === "problem" && (
        <div className="space-y-2 rounded-lg border border-slate-300 p-4">
          <label className="text-sm font-semibold" htmlFor="reason">What went wrong?</label>
          <textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
            placeholder="For example: the owner says he never collected money, or the key was not given."
            className="w-full rounded-md border border-slate-300 p-2 text-sm" />
          <p className="text-xs text-slate-500">This freezes the money. Admin will review and decide.</p>
          <div className="flex gap-2">
            <Btn tone="danger" disabled={busy || !reason.trim()} onClick={() => run(() => reportProblem(b.id, reason), "Reported. The money is frozen.")}>Freeze money and report</Btn>
            <Btn tone="ghost" onClick={() => setMode("")}>Back</Btn>
          </div>
        </div>
      )}

      {b.status === "released" && isLister && (
        <div className="space-y-2">
          <Notice kind="ok">{b.renter_name} released {naira(b.amount)}.</Notice>
          <Btn disabled={busy} onClick={() => run(() => acceptReleasedMoney(b.id), "Money accepted. This booking is settled (simulated).")}>Accept money</Btn>
        </div>
      )}
      {b.status === "released" && isRenter && <Notice>You released the money. Waiting for {b.lister_name} to accept it.</Notice>}
      {b.status === "settled" && <Notice kind="ok">Settled. The lister has accepted the money (simulated). Enjoy the new place.</Notice>}
    </main>
  );
}
