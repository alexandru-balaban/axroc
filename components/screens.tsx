"use client";
import { useEffect, useState } from "react";
import { Plane, Home, Ticket, Mail, EyeOff, Check, Loader2, Sparkles, Users, Briefcase, MapPin, Baby, Shield, Fuel, Lock, LockOpen, Smartphone, Clock, CircleAlert } from "lucide-react";
import { Header, Btn, SourceChip, Card, fmtDate } from "./ui";
import type { Trip, PreparedBooking, LotCar } from "@/lib/types";
import type { ClassifiedEmail } from "@/lib/vacation-filter";

// ---------------------------------------------------------------- Welcome
export function Welcome({ onNext }: { onNext: () => void }) {
  return (
    <div className="flex h-full flex-col justify-between bg-ink px-6 pb-8 pt-10 text-white">
      <div>
        <span className="rounded bg-sixt px-2 py-1 text-sm font-black">SIXT</span>
        <h1 className="mt-10 text-[44px] font-black uppercase leading-[0.95] tracking-tight">
          Your trip is
          <br />
          already in
          <br />
          your inbox.
        </h1>
        <p className="mt-4 text-white/60">No forms. No counter. Connect your email, and we&apos;ll have the right car waiting.</p>
      </div>
      <button onClick={onNext} className="flex w-full items-center justify-center gap-3 rounded-xl bg-white px-4 py-3.5 font-semibold text-ink">
        <GoogleG /> Continue with Google
      </button>
    </div>
  );
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

// ---------------------------------------------------------------- Consent
export function Consent({ onAllow, onBack }: { onAllow: () => void; onBack: () => void }) {
  return (
    <div className="flex h-full flex-col px-6 pb-8 pt-6">
      <div className="mb-6 flex items-center gap-2 text-sm text-ink/60"><GoogleG /> Sign in with Google</div>
      <h2 className="text-xl font-semibold">SIXT wants access to your Google Account</h2>
      <p className="mt-1 text-sm text-ink/60">andrei.ionescu.demo@example.com</p>
      <Card className="mt-6">
        <p className="text-sm font-medium">This will allow SIXT to:</p>
        <ul className="mt-3 space-y-3 text-sm text-ink/80">
          <li className="flex gap-2"><Mail2 /> Read <b>travel confirmation emails</b> (flights, hotels, tickets). Nothing else.</li>
          <li className="flex gap-2"><Shield size={18} className="shrink-0 text-ink/50" /> Emails are processed once to plan your rental and never stored.</li>
        </ul>
      </Card>
      <div className="mt-auto space-y-2">
        <Btn variant="dark" onClick={onAllow}>Allow</Btn>
        <Btn variant="ghost" onClick={onBack}>Cancel</Btn>
      </div>
    </div>
  );
}
const Mail2 = () => <Plane size={18} className="shrink-0 text-ink/50" />;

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
      const t = setTimeout(() => setRows((r) => r + 1), 280);
      return () => clearTimeout(t);
    }
  }, [trip, shown, emails.length, rows, lines.length]);

  const done = trip && rows >= lines.length && lines.length > 0;
  return (
    <div className="flex h-full flex-col">
      <Header title="Reading your trip" sub="Only travel confirmations are read. Everything else stays private." />
      <div className="space-y-2 px-5">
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
            <div key={e.id} className="fade-up flex items-center gap-3 rounded-xl bg-white px-3 py-2.5 text-sm shadow-sm" title={e.vacation.reasons.join("\n")}>
              <I size={16} className="shrink-0 text-sixt" />
              <div className="min-w-0">
                <p className="truncate font-medium">{e.subject}</p>
                <p className="truncate text-xs text-ink/50">{e.from.split("<")[0]}</p>
              </div>
              <Check size={16} className="ml-auto shrink-0 text-emerald-600" />
            </div>
          );
        })}
        {shown < emails.length && <p className="flex items-center gap-2 py-2 text-sm text-ink/50"><Loader2 size={14} className="animate-spin" /> Scanning {shown + 1} of {emails.length}…</p>}
        {emails.length > 0 && shown >= emails.length && <SkippedSummary emails={emails} />}
      </div>
      {rows > 0 && (
        <div className="mt-4 px-5">
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink/50"><Sparkles size={12} /> What we found</p>
          <Card className="space-y-3">
            {lines.slice(0, rows).map((l) => (
              <div key={l.k} className="fade-up">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs text-ink/50">{l.k}</span>
                  <span className="text-right text-sm font-medium">{l.v}</span>
                </div>
                <div className="mt-0.5 text-right">{l.s && <SourceChip source={l.s} />}</div>
              </div>
            ))}
          </Card>
        </div>
      )}
      <div className="mt-auto p-5">{done && <Btn onClick={() => onDone(trip!)}>Looks right</Btn>}</div>
    </div>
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
    { k: "Pick up", v: `${t.pickupQuery.value} · ${fmtDate(t.pickupDate.value)}, ${t.pickupTime.value}`, s: t.pickupTime.source },
    { k: "Return", v: `${same ? "Same place" : t.returnQuery.value} · ${fmtDate(t.returnDate.value)}, ${t.returnTime.value}`, s: t.returnTime.source },
    { k: "Travellers", v: `${t.adults.value} adults${kids ? ` + ${kids}` : ""}`, s: t.adults.source },
    { k: "Luggage", v: `${t.bags.value} bags`, s: t.bags.source },
    { k: "Going to", v: t.destination.value, s: t.destination.source },
  ];
}

// ---------------------------------------------------------------- Booking card (note → add-ons, real MCP)
export function BookingScreen({ trip, onBooked }: { trip: Trip; onBooked: (b: PreparedBooking, reservationId: string) => void }) {
  const [note, setNote] = useState("");
  const [state, setState] = useState<"edit" | "preparing" | "review" | "confirming" | "error">("edit");
  const [booking, setBooking] = useState<PreparedBooking | null>(null);
  const [err, setErr] = useState("");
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

  return (
    <div className="flex h-full flex-col">
      <Header title={`${trip.pickupQuery.value}`} sub={`${fmtDate(trip.pickupDate.value)} → ${fmtDate(trip.returnDate.value)} · ${people} travellers`} />
      <div className="space-y-3 px-5">
        <Card>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sixt/10 text-sixt"><Users size={18} /></div>
            <div>
              <p className="text-sm font-semibold">A car for {people}, with room for {trip.bags.value} bags</p>
              <p className="text-xs text-ink/50">You pick the exact car on the lot</p>
            </div>
          </div>
          {trip.hints.length > 0 && (
            <ul className="mt-3 space-y-1 border-t border-ink/5 pt-3 text-xs text-ink/60">
              {trip.hints.map((h) => <li key={h} className="flex gap-1.5"><Sparkles size={12} className="mt-0.5 shrink-0 text-sixt" /> {h}</li>)}
            </ul>
          )}
        </Card>

        {state === "edit" && (
          <Card className="fade-up">
            <label className="text-sm font-semibold">Anything we should know?</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              placeholder="We're travelling with our 3-year-old, and my wife will drive too"
              className="mt-2 w-full resize-none rounded-lg bg-paper p-3 text-sm outline-none focus:ring-2 focus:ring-sixt/40"
            />
            <p className="mt-1 text-xs text-ink/50">Write it like a text message. We&apos;ll set up the extras.</p>
          </Card>
        )}

        {state === "preparing" && (
          <Card className="fade-up">
            <p className="flex items-center gap-2 text-sm font-medium"><Loader2 size={16} className="animate-spin text-sixt" /> Setting up your rental with SIXT…</p>
            <p className="mt-1 text-xs text-ink/50">Finding cars, choosing protection and extras for your trip.</p>
          </Card>
        )}

        {state === "error" && (
          <Card className="fade-up border border-red-200">
            <p className="flex items-center gap-2 text-sm font-medium text-red-700"><CircleAlert size={16} /> {err}</p>
            <div className="mt-3"><Btn variant="ghost" onClick={() => setState("edit")}>Try again</Btn></div>
          </Card>
        )}

        {booking && (state === "review" || state === "confirming") && <Review b={booking} />}
      </div>

      <div className="mt-auto space-y-2 p-5">
        {state === "edit" && <Btn onClick={prepare}>Set up my rental</Btn>}
        {state === "review" && (
          <>
            <Btn onClick={confirm}>Book · {booking!.summary.total_price} · pay at pickup</Btn>
            <p className="text-center text-[11px] text-ink/50">Free cancellation until 24h before pickup. By booking you accept SIXT&apos;s rental terms.</p>
          </>
        )}
        {state === "confirming" && <Btn disabled><Loader2 size={16} className="mr-2 inline animate-spin" />Booking…</Btn>}
      </div>
    </div>
  );
}

function Review({ b }: { b: PreparedBooking }) {
  const [showTrace, setShowTrace] = useState(false);
  return (
    <div className="fade-up space-y-3">
      <Card>
        <p className="text-xs uppercase tracking-wide text-ink/50">Your size class</p>
        <div className="mt-1 flex items-center gap-3">
          {b.offer.image && <img src={b.offer.image} alt="" className="h-14 w-24 object-contain" />}
          <div>
            <p className="font-semibold">{b.offer.passengers_count} seats · {b.offer.bags_count} bags · {b.offer.transmission_type}</p>
            <p className="text-xs text-ink/50">e.g. {b.offer.title}. Pick your exact car on arrival.</p>
          </div>
        </div>
      </Card>
      <Card className="space-y-2.5">
        <Row icon={<Shield size={15} />} title={b.protection.name} reason={b.protection.reason} />
        {b.addOns.map((a) => (
          <Row key={a.charge_code} icon={<Baby size={15} />} title={`${a.title}${a.quantity > 1 ? ` ×${a.quantity}` : ""}`} sub={a.price_label} reason={a.reason} />
        ))}
        {!b.addOns.length && <p className="text-xs text-ink/50">No extras needed.</p>}
      </Card>
      <button onClick={() => setShowTrace((s) => !s)} className="w-full text-center text-xs text-ink/50 underline">
        {showTrace ? "Hide" : "Show"} what the agent did ({b.trace.length} SIXT calls)
      </button>
      {showTrace && (
        <Card className="space-y-1 font-mono text-[11px]">
          {b.trace.map((t, i) => (
            <p key={i} className={t.ok ? "text-ink/70" : "text-red-600"}><span className="text-sixt">{t.tool}</span> · {t.summary} · {t.ms}ms</p>
          ))}
        </Card>
      )}
    </div>
  );
}

function Row({ icon, title, sub, reason }: { icon: React.ReactNode; title: string; sub?: string; reason: string }) {
  return (
    <div className="flex gap-2.5">
      <div className="mt-0.5 text-sixt">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2"><p className="text-sm font-medium">{title}</p>{sub && <p className="shrink-0 text-xs text-ink/50">{sub}</p>}</div>
        <p className="text-xs text-ink/60">{reason}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Confirmed
export function Confirmed({ b, reservationId, onNext }: { b: PreparedBooking; reservationId: string; onNext: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="px-5 pt-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500 text-white"><Check size={28} /></div>
        <h1 className="mt-4 text-[28px] font-black uppercase leading-tight">You&apos;re booked</h1>
        <p className="text-sm text-ink/60">Reservation {reservationId}</p>
      </div>
      <div className="mt-5 space-y-3 px-5">
        <Card className="space-y-2 text-sm">
          <Line k="Pick up" v={`${b.summary.pickup_location} · ${fmtDate(b.summary.pickup_at)}`} />
          <Line k="Return" v={`${b.summary.return_location} · ${fmtDate(b.summary.return_at)}`} />
          <Line k="Total" v={`${b.summary.total_price} · ${b.summary.payment_plan}`} />
        </Card>
        <Card className="flex gap-3">
          <Clock size={18} className="mt-0.5 shrink-0 text-sixt" />
          <p className="text-sm">Check-in opens <b>24 hours before pickup</b>. You&apos;ll see the cars on the lot and pick yours, like choosing a seat.</p>
        </Card>
        <Card className="flex gap-3">
          <Plane size={18} className="mt-0.5 shrink-0 text-sixt" />
          <p className="text-sm">We&apos;re tracking your flight. If it&apos;s late, your car waits.</p>
        </Card>
      </div>
      <div className="mt-auto p-5"><Btn variant="dark" onClick={onNext}>Got it</Btn></div>
    </div>
  );
}
const Line = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-3"><span className="text-ink/50">{k}</span><span className="text-right font-medium">{v}</span></div>
);

// ---------------------------------------------------------------- Check-in (24h before) + lot
export function Lot({ trip, b, mode, onTake }: { trip: Trip; b: PreparedBooking; mode: "checkin" | "arrived"; onTake: (c: LotCar) => void }) {
  const [cars, setCars] = useState<LotCar[] | null>(null);
  const [missing, setMissing] = useState("");
  const [sel, setSel] = useState<LotCar | null>(null);

  useEffect(() => {
    fetch("/api/lot", { method: "POST", body: JSON.stringify({ trip, booked: b.offer, offers: b.offers }) })
      .then((r) => r.json())
      .then((d) => { setCars(d.cars); setMissing(d.missing); });
  }, [trip, b]);

  const days = Math.max(1, Math.round((+new Date(b.summary.return_at.replace(" ", "T")) - +new Date(b.summary.pickup_at.replace(" ", "T"))) / 864e5));
  return (
    <div className="flex h-full flex-col">
      <Header
        title={mode === "checkin" ? "Check-in is open" : "Pick your car"}
        sub={mode === "checkin" ? "Tomorrow, 11:00 · these cars are expected on the lot" : `${b.summary.pickup_location} · P2, level B`}
      />
      {mode === "arrived" && missing && (
        <div className="mx-5 mb-3 rounded-xl bg-amber-100 px-3 py-2.5 text-[13px] text-amber-900">
          The {missing} you saw isn&apos;t here today. These cars fit your group. Pick one, upgrades in your class are on us.
        </div>
      )}
      <div className="px-5">
        {!cars && <p className="flex items-center gap-2 text-sm text-ink/50"><Loader2 size={14} className="animate-spin" /> Looking at the lot…</p>}
        {cars && (
          <div className="grid grid-cols-3 gap-1.5">
            {cars.map((c) => (
              <button
                key={c.spot}
                disabled={!c.fits}
                onClick={() => setSel(c)}
                className={`flex h-[84px] flex-col justify-between rounded-lg border p-1.5 text-left text-[10px] transition ${
                  sel?.spot === c.spot ? "border-2 border-sixt bg-sixt/5" : c.fits ? "border-ink/15 bg-white hover:border-ink/40" : "border-dashed border-ink/15 opacity-35"
                }`}
              >
                <span className="flex justify-between text-ink/50"><span>{c.spot}</span>{c.fits && c.tag && <span className={c.extraPerDay ? "" : "font-semibold text-emerald-700"}>{c.tag}</span>}</span>
                <span className="flex items-center gap-1 text-[11px] font-semibold leading-tight">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full border border-ink/20" style={{ background: c.color }} />
                  {c.title}
                </span>
                <span className="flex gap-2 text-ink/60"><span className="flex items-center gap-0.5"><Users size={10} />{c.passengers}</span><span className="flex items-center gap-0.5"><Briefcase size={10} />{c.bags}</span></span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-1.5 text-center text-[10px] text-ink/40">↑ Exit · you are at the elevator · faded cars don&apos;t fit your group</p>
      </div>

      {sel && (
        <Card className="fade-up mx-5 mt-3" key={sel.spot}>
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs text-ink/50">Spot {sel.spot} · {sel.transmission}</p>
              <p className="text-lg font-bold">{sel.title}</p>
            </div>
            {sel.image && <img src={sel.image} alt="" className="h-12 w-20 object-contain" />}
          </div>
          <div className="mt-1 flex gap-3 text-xs text-ink/60">
            <span className="flex items-center gap-1"><Users size={12} />{sel.passengers}</span>
            <span className="flex items-center gap-1"><Briefcase size={12} />{sel.bags}</span>
            <span className="flex items-center gap-1"><Fuel size={12} />{sel.fuel}%</span>
          </div>
          {sel.why && <p className="mt-2 flex gap-1.5 text-[13px] leading-snug"><Sparkles size={14} className="mt-0.5 shrink-0 text-sixt" />{sel.why}</p>}
          <p className="mt-2 text-xs text-ink/60">
            {sel.extraPerDay ? `+€${sel.extraPerDay}/day (€${sel.extraPerDay * days} for ${days} days)` : "No extra charge"} · Deposit €{sel.extraPerDay > 20 ? 800 : 500}, released after return
          </p>
        </Card>
      )}

      <div className="mt-auto p-5">
        {mode === "checkin" ? (
          <Btn variant="dark" disabled={!sel} onClick={() => sel && onTake(sel)}>{sel ? `Pin ${sel.title} as my favourite` : "Tap a car to pin it"}</Btn>
        ) : (
          <Btn disabled={!sel} onClick={() => sel && onTake(sel)}>{sel ? `Take this car · ${sel.spot}` : "Tap a car"}</Btn>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Pinned (between check-in and arrival)
export function Pinned({ car, onNext }: { car: LotCar; onNext: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <Header title="Pinned" sub="We'll try to keep it for you. Final pick happens when you land." />
      <div className="px-5">
        <Card className="flex items-center gap-3">
          {car.image && <img src={car.image} alt="" className="h-12 w-20 object-contain" />}
          <div><p className="font-semibold">{car.title}</p><p className="text-xs text-ink/50">Spot {car.spot} (expected)</p></div>
        </Card>
      </div>
      <div className="mt-auto p-5"><Btn variant="dark" onClick={onNext}>OK</Btn></div>
    </div>
  );
}

// ---------------------------------------------------------------- Wallet key + unlock
export function Key({ car, reservationId }: { car: LotCar; reservationId: string }) {
  const [unlocked, setUnlocked] = useState(false);
  return (
    <div className="flex h-full flex-col bg-ink text-white">
      <div className="px-5 pt-4">
        <p className="text-sm text-white/60">Wallet</p>
        <div className="mt-3 rounded-2xl bg-sixt p-4 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <span className="rounded bg-white px-1.5 py-0.5 text-xs font-black text-sixt">SIXT</span>
            <span className="text-xs opacity-80">Car key</span>
          </div>
          <p className="mt-6 text-2xl font-black">{car.title}</p>
          <p className="text-sm opacity-90">Spot {car.spot} · P2, level B</p>
          <div className="mt-6 flex justify-between text-xs opacity-80">
            <span>Reservation {reservationId}</span>
            <span>Andrei Ionescu</span>
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
        <button
          onClick={() => setUnlocked(true)}
          className={`flex h-28 w-28 items-center justify-center rounded-full transition ${unlocked ? "bg-emerald-500" : "pulse-ring bg-white/10"}`}
          aria-label="Unlock car"
        >
          {unlocked ? <LockOpen size={44} /> : <Lock size={44} />}
        </button>
        {unlocked ? (
          <div className="fade-up">
            <p className="text-xl font-bold">Unlocked</p>
            <p className="mt-1 text-sm text-white/60">Have a great trip to Rome. Return at the same spot. Park, walk away, we&apos;ll do the rest.</p>
          </div>
        ) : (
          <p className="flex items-center gap-2 text-sm text-white/70"><Smartphone size={16} /> Walk to {car.spot} and hold your phone near the door</p>
        )}
        <p className="flex items-center gap-1 text-[11px] text-white/40"><MapPin size={11} /> About 40 m on your left</p>
      </div>
    </div>
  );
}
