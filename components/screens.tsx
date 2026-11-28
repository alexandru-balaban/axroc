"use client";
import { useEffect, useState } from "react";
import {
  Plane, Home, Ticket, Mail, EyeOff, Check, Loader2, Sparkles, Users, Briefcase, MapPin, Baby, Shield, Fuel, Lock, LockOpen,
  Smartphone, Clock, CircleAlert, UserRound, Info, ChevronDown, ChevronRight, Gauge, Navigation, UserPlus, Pin,
} from "lucide-react";
import { Header, Btn, SourceChip, Card, Screen, GoogleG, fmtDate } from "./ui";
import { CarTop } from "./car";
import { LotMap } from "./lotmap";
import type { Trip, PreparedBooking, LotCar, AddOnChoice } from "@/lib/types";
import type { ClassifiedEmail } from "@/lib/vacation-filter";

const USER = { name: "Andrei Ionescu", email: "andrei.ionescu.demo@example.com" };

// ---------------------------------------------------------------- Welcome
export function Welcome({ onNext }: { onNext: () => void }) {
  return (
    <Screen
      footer={
        <div className="space-y-3">
          <button onClick={onNext} className="flex w-full items-center justify-center gap-3 rounded-full bg-white px-4 py-3.5 text-[15px] font-medium text-[#1f1f1f] transition active:scale-[.98]">
            <GoogleG size={20} /> Continue with Google
          </button>
          <p className="text-center text-[11px] leading-snug text-white/40">We only read travel confirmations: flights, hotels and tickets.</p>
        </div>
      }
    >
      <div className="px-6 pt-4">
        <span className="rounded-[4px] bg-sixt px-2 py-1 text-sm font-black">SIXT</span>
        {/* little top-down lot illustration */}
        <svg viewBox="0 0 300 150" className="mt-8 w-full">
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <line x1={20 + i * 55} y1={10} x2={20 + i * 55} y2={140} stroke="rgba(255,255,255,.15)" strokeWidth={1.5} />
              {i < 4 && (
                <g transform={`translate(${47 + i * 55},75)`} opacity={i === 2 ? 1 : 0.9}>
                  <CarTop body={(["compact", "sedan", "suv", "wagon"] as const)[i]} fill={i === 2 ? "#ff5f00" : "#3a3a3a"} glass={i === 2 ? "#2a1a10" : "#222"} />
                </g>
              )}
            </g>
          ))}
          <circle cx={157} cy={75} r={44} fill="none" stroke="#ff5f00" strokeWidth={1.5} strokeDasharray="3 5" />
        </svg>
        <h1 className="mt-8 text-[40px] font-black uppercase leading-[0.95] tracking-tight">
          Your trip is already in your inbox.
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-white/60">
          No forms and no counter. We plan the rental from your travel emails, and on the lot you pick the exact car you want.
        </p>
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------- Google: choose an account
function GoogleTopBar() {
  return (
    <div className="flex items-center gap-2 border-b border-[#dadce0] px-5 pb-3 text-[13px] text-[#444746]">
      <GoogleG size={16} /> Sign in with Google
      <span className="ml-auto rounded bg-[#f1f3f4] px-1.5 py-0.5 text-[10px] text-[#5f6368]">Demo</span>
    </div>
  );
}

function Avatar({ size = 36 }: { size?: number }) {
  return (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-[#7b5ea7] font-medium text-white" style={{ width: size, height: size, fontSize: size * 0.45 }}>
      A
    </span>
  );
}

export function GoogleChooser({ onPick, onBack }: { onPick: () => void; onBack: () => void }) {
  return (
    <div className="flex h-full flex-col bg-white font-[Arial,Helvetica,sans-serif] text-[#1f1f1f]">
      <GoogleTopBar />
      <div className="flex-1 px-6 pt-8">
        <div className="flex justify-center"><span className="rounded-[4px] bg-sixt px-2 py-1 text-sm font-black text-white" style={{ fontFamily: "var(--font-sans)" }}>SIXT</span></div>
        <h2 className="mt-5 text-center text-[24px] font-normal">Choose an account</h2>
        <p className="mt-2 text-center text-[15px]">to continue to <span className="font-medium text-[#0b57d0]">SIXT</span></p>
        <div className="mt-8 divide-y divide-[#dadce0] border-y border-[#dadce0]">
          <button onClick={onPick} className="flex w-full items-center gap-3 px-1 py-3.5 text-left transition hover:bg-[#f8f9fa]">
            <Avatar />
            <div className="min-w-0">
              <p className="text-[14px] font-medium">{USER.name}</p>
              <p className="truncate text-[12px] text-[#444746]">{USER.email}</p>
            </div>
          </button>
          <div className="flex w-full items-center gap-3 px-1 py-3.5 text-left text-[#444746] opacity-60">
            <span className="flex h-9 w-9 items-center justify-center"><UserRound size={20} /></span>
            <p className="text-[14px] font-medium">Use another account</p>
          </div>
        </div>
        <p className="mt-6 text-[12px] leading-relaxed text-[#444746]">
          To continue, Google will share your name, email address and profile picture with SIXT. Before using this app, you can review SIXT&apos;s privacy policy and terms of service.
        </p>
      </div>
      <div className="flex justify-between px-6 pb-8 text-[12px] text-[#444746]">
        <button onClick={onBack} className="hover:underline">Cancel</button>
        <span className="flex gap-4"><span>Help</span><span>Privacy</span><span>Terms</span></span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Google: consent
export function GoogleConsent({ onAllow, onBack }: { onAllow: () => void; onBack: () => void }) {
  const [gmail, setGmail] = useState(true);
  return (
    <div className="flex h-full flex-col bg-white font-[Arial,Helvetica,sans-serif] text-[#1f1f1f]">
      <GoogleTopBar />
      <div className="min-h-0 flex-1 overflow-y-auto px-6 pt-6">
        <span className="rounded-[4px] bg-sixt px-2 py-1 text-xs font-black text-white" style={{ fontFamily: "var(--font-sans)" }}>SIXT</span>
        <h2 className="mt-4 text-[22px] font-normal leading-snug">SIXT wants access to your Google Account</h2>
        <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#dadce0] py-1 pl-1 pr-3 text-[13px] text-[#444746]">
          <Avatar size={20} /> {USER.email} <ChevronDown size={14} />
        </span>
        <p className="mt-6 text-[14px]">This will allow SIXT to:</p>
        <div className="mt-3 flex items-start gap-3 border-b border-[#dadce0] pb-4">
          <svg width="22" height="22" viewBox="0 0 48 48" className="mt-0.5 shrink-0" aria-hidden>
            <path fill="#4caf50" d="M45 16.2l-5 2.75-5 4.75V40h7a3 3 0 003-3V16.2z" /><path fill="#1e88e5" d="M3 16.2l3.6 1.7L13 23.7V40H6a3 3 0 01-3-3V16.2z" />
            <polygon fill="#e53935" points="35,11.2 24,19.45 13,11.2 12,17 13,23.7 24,31.95 35,23.7 36,17" /><path fill="#c62828" d="M3 12.3v3.9l10 7.5V11.2L9.9 8.9A4.1 4.1 0 003 12.3z" />
            <path fill="#fbc02d" d="M45 12.3v3.9l-10 7.5V11.2l3.1-2.3A4.1 4.1 0 0145 12.3z" />
          </svg>
          <div className="flex-1">
            <p className="text-[14px]">Read your <b className="font-medium">travel confirmation emails</b> (flights, hotels, tickets)</p>
            <p className="mt-1 text-[12px] text-[#444746]">Used once to plan your rental. Not stored, never shared.</p>
          </div>
          <input type="checkbox" checked={gmail} onChange={(e) => setGmail(e.target.checked)} className="mt-1 h-[18px] w-[18px] accent-[#0b57d0]" aria-label="Allow reading travel emails" />
        </div>
        <div className="mt-5 flex gap-2 text-[12px] leading-relaxed text-[#444746]">
          <Info size={16} className="mt-0.5 shrink-0" />
          <p>
            <b className="font-medium text-[#1f1f1f]">Make sure you trust SIXT.</b> You can see and remove access in your Google Account at any time.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2 px-6 pb-8 pt-3">
        <button onClick={onBack} className="rounded-full px-5 py-2.5 text-[14px] font-medium text-[#0b57d0] hover:bg-[#f1f5fe]">Cancel</button>
        <button onClick={onAllow} disabled={!gmail} className="rounded-full bg-[#0b57d0] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#0a4ab5] disabled:opacity-40">Continue</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Scan inbox → trip
const iconFor = { plane: Plane, home: Home, ticket: Ticket, mail: Mail };
const skipLabel: Record<string, string> = { work: "Work", newsletter: "Newsletter", spam: "Spam", finance: "Finance", other: "Not travel" };

export function Scan({ onDone }: { onDone: (trip: Trip) => void }) {
  const [emails, setEmails] = useState<ClassifiedEmail[]>([]);
  const [shown, setShown] = useState(0);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [rows, setRows] = useState(0);

  useEffect(() => {
    fetch("/api/inbox").then((r) => r.json()).then((d) => setEmails(d.emails));
    fetch("/api/trip", { method: "POST" }).then((r) => r.json()).then((d) => setTrip(d.trip));
  }, []);
  useEffect(() => {
    if (shown < emails.length) {
      const t = setTimeout(() => setShown((s) => s + 1), emails[shown]?.vacation.match ? 420 : 160);
      return () => clearTimeout(t);
    }
  }, [shown, emails]);
  const lines = trip ? tripLines(trip) : [];
  useEffect(() => {
    if (trip && shown >= emails.length && emails.length && rows < lines.length) {
      const t = setTimeout(() => setRows((r) => r + 1), 260);
      return () => clearTimeout(t);
    }
  }, [trip, shown, emails.length, rows, lines.length]);

  const done = trip && rows >= lines.length && lines.length > 0;
  return (
    <Screen footer={<Btn onClick={() => onDone(trip!)} disabled={!done}>{done ? "Looks right" : <><Loader2 size={16} className="animate-spin" /> Reading…</>}</Btn>}>
      <Header title="Reading your trip" sub="Only travel confirmations are read. Everything else stays private." kicker="Step 1 of 3" />
      <div className="space-y-1.5 px-5">
        {emails.slice(0, shown).map((e) => {
          const I = iconFor[e.icon] ?? Mail;
          if (!e.vacation.match) {
            if (shown >= emails.length) return null; // collapsed into the summary line below
            return (
              <div key={e.id} className="fade-up flex items-center gap-2 px-3 text-xs text-ink/35">
                <EyeOff size={12} className="shrink-0" />
                <p className="min-w-0 truncate">{e.subject}</p>
                <span className="ml-auto shrink-0">{skipLabel[e.vacation.category] ?? "Skipped"}</span>
              </div>
            );
          }
          return (
            <div key={e.id} className="fade-up flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-[13px] shadow-[0_1px_3px_rgba(0,0,0,.06)]" title={e.vacation.reasons.join("\n")}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sixt/10 text-sixt"><I size={14} /></span>
              <div className="min-w-0">
                <p className="truncate font-medium">{e.subject}</p>
                <p className="truncate text-[11px] text-ink/45">{e.from.split("<")[0]}</p>
              </div>
              <Check size={15} className="ml-auto shrink-0 text-emerald-600" />
            </div>
          );
        })}
        {shown < emails.length && <p className="flex items-center gap-2 py-2 text-[13px] text-ink/50"><Loader2 size={14} className="animate-spin" /> Scanning {shown + 1} of {emails.length}…</p>}
        {emails.length > 0 && shown >= emails.length && <SkippedSummary emails={emails} />}
      </div>
      {rows > 0 && (
        <div className="mt-5 px-5">
          <p className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ink/45"><Sparkles size={12} className="text-sixt" /> Your trip</p>
          <Card className="divide-y divide-ink/5 py-1">
            {lines.slice(0, rows).map((l) => (
              <div key={l.k} className="fade-up flex items-start justify-between gap-3 py-2.5">
                <span className="pt-0.5 text-[12px] text-ink/45">{l.k}</span>
                <div className="text-right">
                  <p className="text-[13.5px] font-semibold leading-tight">{l.v}</p>
                  <div className="mt-1">{l.s && <SourceChip source={l.s} />}</div>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </Screen>
  );
}

function SkippedSummary({ emails }: { emails: ClassifiedEmail[] }) {
  const skipped = emails.filter((e) => !e.vacation.match);
  if (!skipped.length) return null;
  const counts = Object.entries(
    skipped.reduce<Record<string, number>>((m, e) => ({ ...m, [e.vacation.category]: (m[e.vacation.category] ?? 0) + 1 }), {}),
  ).map(([c, n]) => `${n} ${(skipLabel[c] ?? c).toLowerCase()}`);
  return (
    <p className="fade-up flex items-center gap-2 px-1 pt-1 text-xs text-ink/45">
      <EyeOff size={12} className="shrink-0" /> {skipped.length} other emails not read ({counts.join(", ")})
    </p>
  );
}

function tripLines(t: Trip) {
  const kids = t.children.value.map((c) => `${c.age}-year-old`).join(", ");
  const same = t.returnQuery.value === t.pickupQuery.value;
  return [
    { k: "Pick up", v: `${t.pickupQuery.value}, ${fmtDate(t.pickupDate.value)} ${t.pickupTime.value}`, s: t.pickupTime.source },
    { k: "Return", v: `${same ? "Same place" : t.returnQuery.value}, ${fmtDate(t.returnDate.value)} ${t.returnTime.value}`, s: t.returnTime.source },
    { k: "Travellers", v: `${t.adults.value} adults${kids ? ` + ${kids}` : ""}`, s: t.adults.source },
    { k: "Luggage", v: `${t.bags.value} bags`, s: t.bags.source },
    { k: "Going to", v: t.destination.value, s: t.destination.source },
  ];
}

// ---------------------------------------------------------------- Booking (note → add-ons, real MCP)
const ICON_FOR_CODE: Record<string, typeof Baby> = { BS: Baby, CS: Baby, BO: Baby, AD: UserPlus, NG: Navigation };

export function BookingScreen({ trip, onBooked }: { trip: Trip; onBooked: (b: PreparedBooking, reservationId: string) => void }) {
  const [note, setNote] = useState("");
  const [state, setState] = useState<"edit" | "preparing" | "review" | "confirming" | "error">("edit");
  const [booking, setBooking] = useState<PreparedBooking | null>(null);
  const [err, setErr] = useState("");
  const [updating, setUpdating] = useState(false);
  const [recommended, setRecommended] = useState<{ id: string; reason: string } | null>(null);

  /** Customer edited protection or extras: push the change to SIXT and refresh the price. */
  async function applyChange(packageId: string, nextAddOns: AddOnChoice[]) {
    if (!booking) return;
    setUpdating(true);
    setErr("");
    const removed = booking.addOns.filter((a) => !nextAddOns.some((n) => n.charge_code === a.charge_code)).map((a) => ({ charge_code: a.charge_code, quantity: 0 }));
    const r = await fetch("/api/booking/update", {
      method: "POST",
      body: JSON.stringify({ bookingId: booking.bookingId, packageId, addOns: [...nextAddOns.map(({ charge_code, quantity }) => ({ charge_code, quantity })), ...removed] }),
    });
    const d = await r.json();
    setUpdating(false);
    if (!r.ok) { setErr(d.error); return; }
    const pkg = booking.packages.find((p) => p.id === packageId);
    const rec = recommended ?? { id: booking.protection.id, reason: booking.protection.reason };
    if (!recommended) setRecommended(rec);
    setBooking({
      ...booking,
      summary: d.summary,
      addOns: nextAddOns,
      protection: { id: packageId, name: pkg?.name ?? booking.protection.name, reason: packageId === rec.id ? rec.reason : `Your choice. ${pkg?.deductible_text ?? ""}`.trim() },
      trace: [...booking.trace, ...d.trace],
    });
  }
  const people = trip.adults.value + trip.children.value.length;

  async function prepare() {
    setState("preparing");
    const r = await fetch("/api/booking/prepare", { method: "POST", body: JSON.stringify({ trip, note }) });
    const d = await r.json();
    if (!r.ok) { setErr(d.error); setState("error"); return; }
    setBooking(d);
    setState("review");
  }
  async function confirm() {
    if (!booking) return;
    setState("confirming");
    const r = await fetch("/api/booking/confirm", {
      method: "POST",
      body: JSON.stringify({ bookingId: booking.bookingId, agreedTotal: booking.summary.total_price, terms: booking.summary.terms, whatsapp: false }),
    });
    const d = await r.json();
    if (!r.ok) { setErr(d.error); setState("error"); return; }
    onBooked(booking, d.reservationId);
  }

  const footer =
    state === "edit" ? <Btn onClick={prepare}>Set up my rental</Btn>
    : state === "preparing" ? <Btn disabled><Loader2 size={16} className="animate-spin" /> Talking to SIXT…</Btn>
    : state === "review" ? (
      <div className="space-y-2">
        <Btn onClick={confirm} disabled={updating}>{updating ? <><Loader2 size={16} className="animate-spin" /> Updating price…</> : `Book · ${booking!.summary.total_price}`}</Btn>
        <p className="text-center text-[10.5px] leading-snug text-ink/45">Pay at pickup. Free cancellation until 24h before. By booking you accept SIXT&apos;s rental terms.</p>
      </div>
    )
    : state === "confirming" ? <Btn disabled><Loader2 size={16} className="animate-spin" /> Booking…</Btn>
    : <Btn variant="dark" onClick={() => setState("edit")}>Try again</Btn>;

  return (
    <Screen footer={footer}>
      <Header title={trip.pickupQuery.value} sub={`${fmtDate(trip.pickupDate.value)} → ${fmtDate(trip.returnDate.value)} · ${people} travellers · ${trip.bags.value} bags`} kicker="Step 2 of 3" />
      <div className="space-y-3 px-5">
        {trip.hints.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {trip.hints.map((h) => <span key={h} className="rounded-full bg-white px-2.5 py-1 text-[11px] text-ink/65 shadow-[0_1px_2px_rgba(0,0,0,.05)]">{h}</span>)}
          </div>
        )}

        {state === "edit" && (
          <Card className="fade-up">
            <label htmlFor="note" className="text-[15px] font-bold">Anything we should know?</label>
            <p className="mt-0.5 text-[12px] text-ink/50">Write it like a text message. We&apos;ll set up the extras.</p>
            <textarea
              id="note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="We're travelling with our 3-year-old, and my wife will drive too"
              className="mt-3 w-full resize-none rounded-xl bg-paper p-3 text-[14px] outline-none ring-sixt/40 focus:ring-2"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {["My wife drives too", "We bring our own skis", "Need CarPlay"].map((s) => (
                <button key={s} onClick={() => setNote((n) => (n ? `${n}, ${s.toLowerCase()}` : s))} className="rounded-full border border-ink/10 px-2.5 py-1 text-[11px] text-ink/60 hover:bg-ink/5">+ {s}</button>
              ))}
            </div>
          </Card>
        )}

        {state === "preparing" && <Preparing />}

        {state === "error" && (
          <Card className="fade-up ring-1 ring-red-200">
            <p className="flex items-center gap-2 text-sm font-medium text-red-700"><CircleAlert size={16} /> {err}</p>
          </Card>
        )}

        {booking && (state === "review" || state === "confirming") && (
          <Review b={booking} recommendedId={recommended?.id ?? booking.protection.id} updating={updating} error={err} onChange={applyChange} />
        )}
      </div>
    </Screen>
  );
}

function Preparing() {
  const steps = ["Finding cars for your group", "Holding the right size", "Picking protection for mountain roads", "Setting up your extras", "Getting the final price"];
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((x) => Math.min(x + 1, steps.length - 1)), 1600);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <Card className="fade-up space-y-2.5">
      {steps.map((s, i) => (
        <p key={s} className={`flex items-center gap-2.5 text-[13px] transition ${i > n ? "text-ink/25" : "text-ink"}`}>
          {i < n ? <Check size={15} className="text-emerald-600" /> : i === n ? <Loader2 size={15} className="animate-spin text-sixt" /> : <span className="h-[15px] w-[15px] rounded-full border border-ink/15" />}
          {s}
        </p>
      ))}
    </Card>
  );
}

function Review({ b, recommendedId, updating, error, onChange }: {
  b: PreparedBooking; recommendedId: string; updating: boolean; error: string;
  onChange: (packageId: string, addOns: AddOnChoice[]) => void;
}) {
  const [showTrace, setShowTrace] = useState(false);
  const [editProt, setEditProt] = useState(false);
  const [editExtras, setEditExtras] = useState(false);

  const setQty = (code: string, qty: number) => {
    const a = b.available.find((x) => x.charge_code === code);
    const exists = b.addOns.find((x) => x.charge_code === code);
    const next = qty <= 0
      ? b.addOns.filter((x) => x.charge_code !== code)
      : exists
        ? b.addOns.map((x) => (x.charge_code === code ? { ...x, quantity: qty } : x))
        : [...b.addOns, { charge_code: code, quantity: qty, reason: "Added by you.", title: a?.title, price_label: a?.price_label }];
    onChange(b.protection.id, next);
  };

  return (
    <div className="fade-up space-y-3">
      <Card className="overflow-hidden p-0">
        <div className="flex items-center gap-3 bg-gradient-to-br from-paper to-white p-4">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-sixt">Your size, reserved</p>
            <p className="mt-1 text-[17px] font-black leading-tight">{b.offer.passengers_count} seats · {b.offer.bags_count} bags</p>
            <p className="text-[12px] capitalize text-ink/55">{b.offer.transmission_type} · e.g. {b.offer.title}</p>
          </div>
          {b.offer.image && <img onError={(e) => (e.currentTarget.style.display = "none")} src={b.offer.image} alt="" className="h-16 w-28 object-contain" />}
        </div>
        <p className="flex items-center gap-1.5 border-t border-ink/5 px-4 py-2 text-[11.5px] text-ink/55"><MapPin size={12} className="text-sixt" /> You pick the exact car on the lot, at check-in.</p>
      </Card>

      {/* Protection */}
      <Card className={updating ? "opacity-60 transition" : "transition"}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1"><Row icon={<Shield size={15} />} title={b.protection.name} reason={b.protection.reason} /></div>
          <EditBtn open={editProt} onClick={() => setEditProt((v) => !v)} />
        </div>
        {editProt && (
          <div className="mt-3 space-y-1.5 border-t border-ink/5 pt-3">
            {b.packages.map((p) => {
              const active = p.id === b.protection.id;
              return (
                <button
                  key={p.id}
                  disabled={updating}
                  onClick={() => { if (!active) onChange(p.id, b.addOns); setEditProt(false); }}
                  className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left transition ${active ? "border-sixt bg-sixt/5" : "border-ink/10 hover:border-ink/30"}`}
                >
                  <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${active ? "border-sixt" : "border-ink/25"}`}>{active && <span className="h-2 w-2 rounded-full bg-sixt" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-semibold">{p.name}</span>
                      <span className="shrink-0 text-[11px] text-ink/50">{p.price_label}</span>
                    </span>
                    <span className="block text-[11.5px] text-ink/55">{p.deductible_text}</span>
                    {p.id === recommendedId && <span className="mt-1 inline-block rounded-full bg-sixt px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-white">Recommended for your trip</span>}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </Card>

      {/* Extras */}
      <Card className={updating ? "opacity-60 transition" : "transition"}>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/40">Extras</p>
          <EditBtn open={editExtras} onClick={() => setEditExtras((v) => !v)} />
        </div>
        <div className="space-y-3">
          {b.addOns.map((a) => {
            const I = ICON_FOR_CODE[a.charge_code] ?? Sparkles;
            const max = b.available.find((x) => x.charge_code === a.charge_code)?.max_quantity ?? 1;
            return (
              <div key={a.charge_code} className="flex items-start gap-2">
                <div className="min-w-0 flex-1"><Row icon={<I size={15} />} title={`${a.title}${a.quantity > 1 ? ` ×${a.quantity}` : ""}`} sub={a.price_label} reason={a.reason} /></div>
                {editExtras && <Stepper qty={a.quantity} max={max} disabled={updating} onChange={(q) => setQty(a.charge_code, q)} />}
              </div>
            );
          })}
          {!b.addOns.length && <p className="text-[12px] text-ink/50">No extras needed.</p>}
        </div>
        {editExtras && (
          <div className="mt-3 space-y-1 border-t border-ink/5 pt-3">
            <p className="mb-1 text-[11px] text-ink/45">Add more</p>
            {b.available.filter((x) => !b.addOns.some((a) => a.charge_code === x.charge_code)).map((x) => (
              <div key={x.charge_code} className="flex items-center justify-between gap-2 py-1">
                <span className="min-w-0 text-[12.5px]">{x.title}<span className="block text-[10.5px] text-ink/45">{x.price_label}</span></span>
                <button disabled={updating} onClick={() => setQty(x.charge_code, 1)} className="shrink-0 rounded-full border border-ink/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-ink/5 disabled:opacity-40">+ Add</button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {error && <p className="flex items-center gap-2 rounded-xl bg-red-50 p-2.5 text-[12px] text-red-700"><CircleAlert size={14} /> {error}</p>}

      <button onClick={() => setShowTrace((s) => !s)} className="flex w-full items-center justify-center gap-1 text-[11.5px] text-ink/45">
        <ChevronRight size={12} className={`transition ${showTrace ? "rotate-90" : ""}`} /> What the agent did · {b.trace.length} SIXT calls
      </button>
      {showTrace && (
        <div className="space-y-1 rounded-2xl bg-ink p-3 font-mono text-[10.5px] text-white/70">
          {b.trace.map((t, i) => (
            <p key={i} className={t.ok ? "" : "text-red-400"}><span className="text-sixt">{t.tool}</span> {t.summary} <span className="text-white/30">{t.ms}ms</span></p>
          ))}
        </div>
      )}
    </div>
  );
}

function EditBtn({ open, onClick }: { open: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className="shrink-0 rounded-full bg-ink/5 px-2.5 py-1 text-[11px] font-semibold text-ink/70 hover:bg-ink/10">
      {open ? "Done" : "Edit"}
    </button>
  );
}

function Stepper({ qty, max, disabled, onChange }: { qty: number; max: number; disabled: boolean; onChange: (q: number) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button disabled={disabled} onClick={() => onChange(qty - 1)} aria-label="Less" className="h-7 w-7 rounded-full border border-ink/15 text-[15px] leading-none hover:bg-ink/5 disabled:opacity-40">−</button>
      <span className="w-3 text-center text-[13px] font-semibold">{qty}</span>
      <button disabled={disabled || qty >= max} onClick={() => onChange(qty + 1)} aria-label="More" className="h-7 w-7 rounded-full border border-ink/15 text-[15px] leading-none hover:bg-ink/5 disabled:opacity-40">+</button>
    </div>
  );
}

function Row({ icon, title, sub, reason }: { icon: React.ReactNode; title: string; sub?: string; reason: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sixt/10 text-sixt">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2"><p className="text-[13.5px] font-semibold">{title}</p>{sub && <p className="shrink-0 text-[11px] text-ink/45">{sub}</p>}</div>
        <p className="text-[12px] leading-snug text-ink/55">{reason}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Confirmed
export function Confirmed({ b, reservationId, onNext }: { b: PreparedBooking; reservationId: string; onNext: () => void }) {
  return (
    <Screen footer={<Btn variant="dark" onClick={onNext}>Done</Btn>}>
      <div className="px-5 pt-6">
        <div className="fade-up flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_8px_24px_-6px_rgba(16,185,129,.6)]"><Check size={32} strokeWidth={3} /></div>
        <h1 className="mt-5 text-[30px] font-black uppercase leading-none">You&apos;re booked</h1>
        <p className="mt-2 font-mono text-[12px] text-ink/50">Reservation {reservationId}</p>
      </div>
      <div className="mt-6 space-y-3 px-5">
        <Card className="space-y-2.5 text-[13px]">
          <Line k="Pick up" v={`${b.summary.pickup_location}, ${fmtDate(b.summary.pickup_at)}`} />
          <Line k="Return" v={`${b.summary.return_location}, ${fmtDate(b.summary.return_at)}`} />
          <Line k="Total" v={`${b.summary.total_price}, ${b.summary.payment_plan}`} />
        </Card>
        <Card className="flex gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sixt/10 text-sixt"><Clock size={15} /></span>
          <p className="text-[13px] leading-snug">Check-in opens <b>24 hours before pickup</b>. See the cars on the lot and pick yours, like choosing a seat.</p>
        </Card>
        <Card className="flex gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sixt/10 text-sixt"><Plane size={15} /></span>
          <p className="text-[13px] leading-snug">We&apos;re tracking your flight. If it&apos;s late, your car waits.</p>
        </Card>
      </div>
    </Screen>
  );
}
const Line = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-3"><span className="text-ink/45">{k}</span><span className="text-right font-semibold">{v}</span></div>
);

// ---------------------------------------------------------------- Check-in (24h before) + lot map
export function Lot({ trip, b, mode, pinned, onTake }: { trip: Trip; b: PreparedBooking; mode: "checkin" | "arrived"; pinned?: LotCar | null; onTake: (c: LotCar) => void }) {
  const [cars, setCars] = useState<LotCar[] | null>(null);
  const [missing, setMissing] = useState("");
  const [sel, setSel] = useState<LotCar | null>(null);

  useEffect(() => {
    fetch("/api/lot", { method: "POST", body: JSON.stringify({ trip, booked: b.offer, offers: b.offers }) })
      .then((r) => r.json())
      .then((d: { cars: LotCar[]; missing: string }) => {
        // On arrival, the pinned car may have been taken: show that honestly.
        const list = mode === "arrived" && pinned ? d.cars.filter((c) => c.spot !== pinned.spot) : d.cars;
        setCars(list);
        setMissing(mode === "arrived" && pinned ? pinned.title : d.missing);
      });
  }, [trip, b, mode, pinned]);

  const days = Math.max(1, Math.round((+new Date(b.summary.return_at.replace(" ", "T")) - +new Date(b.summary.pickup_at.replace(" ", "T"))) / 864e5));
  const fitting = cars?.filter((c) => c.fits).length ?? 0;

  const footer =
    mode === "checkin" ? (
      <Btn variant="dark" disabled={!sel} onClick={() => sel && onTake(sel)}>{sel ? <><Pin size={16} /> Pin the {sel.title}</> : "Tap an orange car"}</Btn>
    ) : (
      <Btn disabled={!sel} onClick={() => sel && onTake(sel)}>{sel ? `Take this car · ${sel.spot}` : "Tap an orange car"}</Btn>
    );

  return (
    <Screen footer={footer}>
      <Header
        title={mode === "checkin" ? "Check-in is open" : "Pick your car"}
        sub={mode === "checkin" ? `Tomorrow 11:00 · cars expected at ${b.summary.pickup_location}` : `${b.summary.pickup_location} · P2, level B`}
        kicker={mode === "checkin" ? "24h before" : "You've landed"}
      />
      {mode === "arrived" && missing && (
        <div className="fade-up mx-5 mb-3 flex gap-2 rounded-xl bg-amber-100 px-3 py-2.5 text-[12.5px] leading-snug text-amber-900">
          <CircleAlert size={16} className="mt-0.5 shrink-0" />
          <span>The {missing} you {pinned ? "pinned" : "saw"} was taken this morning. {fitting} other cars fit your group, and upgrades in your class are on us.</span>
        </div>
      )}
      <div className="px-4">
        {!cars ? (
          <div className="flex h-[300px] items-center justify-center rounded-[18px] bg-[#262626] text-[13px] text-white/50"><Loader2 size={16} className="mr-2 animate-spin" /> Looking at the lot…</div>
        ) : (
          <LotMap cars={cars} selected={sel?.spot} onSelect={setSel} />
        )}
        <div className="mt-2 flex items-center justify-center gap-4 text-[11px] text-ink/50">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-sixt" /> Fits your group</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#5a5a5a]" /> Too small</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> You</span>
        </div>
      </div>

      {sel && (
        <Card className="sheet mx-4 mt-3" key={sel.spot}>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink/40">Spot {sel.spot}</p>
              <p className="text-[18px] font-black leading-tight">{sel.title}</p>
              <div className="mt-1.5 flex gap-3 text-[11.5px] capitalize text-ink/55">
                <span className="flex items-center gap-1"><Users size={12} />{sel.passengers}</span>
                <span className="flex items-center gap-1"><Briefcase size={12} />{sel.bags}</span>
                <span className="flex items-center gap-1"><Gauge size={12} />{sel.transmission}</span>
                <span className="flex items-center gap-1"><Fuel size={12} />{sel.fuel}%</span>
              </div>
            </div>
            {sel.image && <img onError={(e) => (e.currentTarget.style.display = "none")} src={sel.image} alt="" className="h-14 w-24 object-contain" />}
          </div>
          {sel.why && (
            <p className="mt-3 flex gap-2 rounded-xl bg-sixt/5 p-2.5 text-[12.5px] leading-snug">
              <Sparkles size={14} className="mt-0.5 shrink-0 text-sixt" /> {sel.why}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between text-[12px]">
            <span className={`font-semibold ${sel.extraPerDay ? "" : "text-emerald-700"}`}>
              {sel.extraPerDay ? `+€${sel.extraPerDay}/day · €${sel.extraPerDay * days} total` : sel.tag === "Free upgrade" ? "Free upgrade" : "Included in your booking"}
            </span>
            <span className="text-ink/45">Deposit €{sel.extraPerDay > 20 ? 800 : 500}</span>
          </div>
        </Card>
      )}
    </Screen>
  );
}

// ---------------------------------------------------------------- Pinned
export function Pinned({ car, onNext }: { car: LotCar; onNext: () => void }) {
  return (
    <Screen footer={<Btn variant="dark" onClick={onNext}>OK</Btn>}>
      <Header title="Pinned" sub="We'll try to keep it for you. Your final pick happens when you land." kicker="Check-in done" />
      <div className="px-5">
        <Card className="flex items-center gap-4">
          <svg viewBox="-30 -45 60 90" className="h-24 w-14"><CarTop body={car.body} fill="#ff5f00" glass="#2a1a10" /></svg>
          <div>
            <p className="text-[18px] font-black leading-tight">{car.title}</p>
            <p className="text-[12px] text-ink/50">Spot {car.spot} (expected)</p>
            <p className="mt-2 flex items-center gap-1.5 text-[12px] text-ink/60"><Plane size={12} className="text-sixt" /> We&apos;ll ping you when you land</p>
          </div>
        </Card>
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------- Wallet key + unlock
export function Key({ car, reservationId }: { car: LotCar; reservationId: string }) {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <div className="flex h-full flex-col px-5">
      <p className="pt-1 text-[28px] font-bold">Wallet</p>
      <div className="fade-up mt-3 overflow-hidden rounded-[20px] bg-sixt text-white shadow-[0_20px_40px_-12px_rgba(255,95,0,.55)]">
        <div className="flex items-center justify-between px-4 pt-4">
          <span className="rounded-[4px] bg-white px-1.5 py-0.5 text-[11px] font-black text-sixt">SIXT</span>
          <span className="text-[11px] font-semibold uppercase tracking-wider opacity-80">Car key</span>
        </div>
        <div className="flex items-end justify-between px-4 pb-4 pt-5">
          <div>
            <p className="text-[24px] font-black leading-none">{car.title}</p>
            <p className="mt-1.5 text-[13px] opacity-90">Spot {car.spot} · P2, level B</p>
          </div>
          <svg viewBox="-24 -42 48 84" className="h-20 w-11 -rotate-12 opacity-95"><CarTop body={car.body} fill="#fff" glass="#3a2418" /></svg>
        </div>
        <div className="flex justify-between bg-black/10 px-4 py-2.5 text-[11px]">
          <span className="opacity-80">Andrei Ionescu</span>
          <span className="font-mono opacity-80">{reservationId}</span>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 pb-10 text-center">
        <button
          onClick={() => setUnlocked(true)}
          className={`flex h-28 w-28 items-center justify-center rounded-full transition duration-500 ${unlocked ? "scale-110 bg-emerald-500" : "pulse-ring bg-white/10 hover:bg-white/15"}`}
          aria-label="Unlock car"
        >
          {unlocked ? <LockOpen size={44} /> : <Lock size={44} />}
        </button>
        {unlocked ? (
          <div className="fade-up">
            <p className="text-[20px] font-bold">Unlocked</p>
            <p className="mt-1 text-[13px] leading-snug text-white/60">Enjoy Rome. To return, park in any SIXT spot and walk away. We&apos;ll handle the rest.</p>
          </div>
        ) : (
          <>
            <p className="flex items-center gap-2 text-[14px] text-white/80"><Smartphone size={16} /> Hold near the door to unlock</p>
            <p className="flex items-center gap-1 text-[11px] text-white/40"><MapPin size={11} /> {car.spot} is about 40 m ahead on your left</p>
          </>
        )}
      </div>
    </div>
  );
}
