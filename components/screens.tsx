"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Plane, Home, Ticket, Mail, EyeOff, Check, Loader2, Sparkles, Users, Briefcase, MapPin, Baby, Shield, Fuel, Lock, LockOpen,
  Smartphone, Clock, CircleAlert, UserRound, Info, ChevronDown, ChevronRight, Gauge, Navigation, UserPlus, Pin,
  Mic, Keyboard, Square, Pencil, CalendarPlus, History, Video, ShieldCheck, ScanSearch, Upload, WalletCards, Receipt, X, CreditCard, ScanFace, Paperclip, FileText, Image as ImageIcon,
} from "lucide-react";
import { Header, Btn, SourceChip, Card, Screen, GoogleG, fmtDate } from "./ui";
import { CarTop } from "./car";
import { LotMap } from "./lotmap";
import type { Trip, PreparedBooking, LotCar, AddOnChoice, PrepareOptions, Body } from "@/lib/types";
import { EXAMPLE_TRANSCRIPT } from "@/lib/voice-example";
import { DEMO_DAMAGES, type ConditionReport } from "@/lib/condition";
import type { ClassifiedEmail } from "@/lib/vacation-filter";
import { buildOfferRequest, isMissing, missingRequired, type Choices } from "@/lib/offers-request";

const USER = { name: "Andrei Ionescu", email: "andrei.ionescu.demo@example.com" };

// ---------------------------------------------------------------- Welcome
export function Welcome({ onVoice, onGmail }: { onVoice: () => void; onGmail: () => void }) {
  // Hero: a full-bleed, top-down parking level. Your car is lit in orange and the route leads to it,
  // which is the whole product in one picture.
  const W = 370, H = 450, SW = 66, OFF = -14, Y = 64; // Y: rows start below the status bar so the logo sits on clear asphalt
  const topRow: Body[] = ["sedan", "suv", "compact", "wagon", "sedan", "suv"];
  const botRow: Body[] = ["suv", "compact", "sedan", "van", "sedan", "wagon"];
  const MINE = 2; // index in bottom row
  const cx = (i: number) => OFF + SW / 2 + i * SW;
  return (
    <div className="relative flex h-full flex-col">
      <div className="relative -mt-12 shrink-0">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" aria-hidden>
          <defs>
            <radialGradient id="spot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#ff5f00" stopOpacity=".28" />
              <stop offset="100%" stopColor="#ff5f00" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#191919" stopOpacity="0" />
              <stop offset="100%" stopColor="#191919" stopOpacity="1" />
            </linearGradient>
          </defs>
          <rect width={W} height={H} fill="#141414" />
          {/* lane */}
          <rect x={0} y={150 + Y} width={W} height={70} fill="#1b1b1b" />
          <line x1={0} y1={185 + Y} x2={W} y2={185 + Y} stroke="rgba(255,255,255,.12)" strokeWidth={1.5} strokeDasharray="10 10" />
          {/* bays */}
          {Array.from({ length: 7 }).map((_, i) => (
            <g key={i} stroke="rgba(255,255,255,.14)" strokeWidth={1.4}>
              <line x1={OFF + i * SW} y1={40 + Y} x2={OFF + i * SW} y2={150 + Y} />
              <line x1={OFF + i * SW} y1={220 + Y} x2={OFF + i * SW} y2={330 + Y} />
            </g>
          ))}
          {/* spotlight on your car */}
          <circle cx={cx(MINE)} cy={275 + Y} r={70} fill="url(#spot)" />
          {topRow.map((b, i) => (
            <g key={`t${i}`} transform={`translate(${cx(i)},${96 + Y}) rotate(180) scale(1.18)`}><CarTop body={b} fill={i % 2 ? "#2f2f2f" : "#383838"} glass="#1c1c1c" stroke="rgba(0,0,0,.4)" /></g>
          ))}
          {botRow.map((b, i) => (
            <g key={`b${i}`} transform={`translate(${cx(i)},${275 + Y}) scale(1.18)`}>
              <CarTop body={b} fill={i === MINE ? "#ff5f00" : i % 2 ? "#383838" : "#2f2f2f"} glass={i === MINE ? "#2a1a10" : "#1c1c1c"} stroke={i === MINE ? "rgba(255,255,255,.55)" : "rgba(0,0,0,.4)"} />
            </g>
          ))}
          {/* route: from you, along the lane, into your bay */}
          <path d={`M${W - 34},${185 + Y} L${cx(MINE)},${185 + Y} L${cx(MINE)},${224 + Y}`} fill="none" stroke="#ff5f00" strokeWidth={3} strokeLinecap="round" strokeDasharray="2 7" className="route" />
          <circle cx={W - 34} cy={185 + Y} r={11} fill="#3b82f6" opacity=".25" className="you-pulse" />
          <circle cx={W - 34} cy={185 + Y} r={6} fill="#3b82f6" stroke="#fff" strokeWidth={2} />
          <rect x={0} y={H - 110} width={W} height={110} fill="url(#fade)" />
        </svg>
        <span className="absolute left-6 top-[58px] rounded-[4px] bg-sixt px-2 py-1 text-[13px] font-black text-white">SIXT</span>
      </div>

      <div className="relative z-10 mt-1 flex flex-1 flex-col px-6">
        <h1 className="text-balance text-[38px] font-black uppercase leading-[0.94] tracking-[-0.02em]">
          Just tell us where you&apos;re going
        </h1>
        <p className="mt-3 text-pretty text-[16px] leading-snug text-white/65">
          One sentence. We set up the rental, and on the lot you pick the exact car.
        </p>
        <div className="mt-auto space-y-2 pb-8 pt-6">
          <button onClick={onVoice} className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-2xl bg-sixt text-[17px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(255,95,0,.7)] transition duration-150 hover:bg-sixt-dark active:scale-[.98]">
            <Mic size={20} /> Tell me about your trip
          </button>
          <button onClick={onGmail} className="flex min-h-11 w-full items-center justify-center gap-2 text-[14px] text-white/60 hover:text-white">
            <GoogleG size={15} /> Import it from Gmail instead
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Google: choose an account
function GoogleTopBar() {
  return (
    <div className="flex items-center gap-2 border-b border-[#dadce0] px-5 pb-3 text-[14px] text-[#444746]">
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
        <p className="mt-2 text-center text-[16px]">to continue to <span className="font-medium text-[#0b57d0]">SIXT</span></p>
        <div className="mt-8 divide-y divide-[#dadce0] border-y border-[#dadce0]">
          <button onClick={onPick} className="flex w-full items-center gap-3 px-1 py-3.5 text-left transition hover:bg-[#f8f9fa]">
            <Avatar />
            <div className="min-w-0">
              <p className="text-[15px] font-medium">{USER.name}</p>
              <p className="truncate text-[13px] text-[#444746]">{USER.email}</p>
            </div>
          </button>
          <div className="flex w-full items-center gap-3 px-1 py-3.5 text-left text-[#444746] opacity-60">
            <span className="flex h-9 w-9 items-center justify-center"><UserRound size={20} /></span>
            <p className="text-[15px] font-medium">Use another account</p>
          </div>
        </div>
        <p className="mt-6 text-[13px] leading-relaxed text-[#444746]">
          To continue, Google will share your name, email address and profile picture with SIXT. Before using this app, you can review SIXT&apos;s privacy policy and terms of service.
        </p>
      </div>
      <div className="flex justify-between px-6 pb-8 text-[13px] text-[#444746]">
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
        <span className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#dadce0] py-1 pl-1 pr-3 text-[14px] text-[#444746]">
          <Avatar size={20} /> {USER.email} <ChevronDown size={14} />
        </span>
        <p className="mt-6 text-[15px]">This will allow SIXT to:</p>
        <div className="mt-3 flex items-start gap-3 border-b border-[#dadce0] pb-4">
          <svg width="22" height="22" viewBox="0 0 48 48" className="mt-0.5 shrink-0" aria-hidden>
            <path fill="#4caf50" d="M45 16.2l-5 2.75-5 4.75V40h7a3 3 0 003-3V16.2z" /><path fill="#1e88e5" d="M3 16.2l3.6 1.7L13 23.7V40H6a3 3 0 01-3-3V16.2z" />
            <polygon fill="#e53935" points="35,11.2 24,19.45 13,11.2 12,17 13,23.7 24,31.95 35,23.7 36,17" /><path fill="#c62828" d="M3 12.3v3.9l10 7.5V11.2L9.9 8.9A4.1 4.1 0 003 12.3z" />
            <path fill="#fbc02d" d="M45 12.3v3.9l-10 7.5V11.2l3.1-2.3A4.1 4.1 0 0145 12.3z" />
          </svg>
          <div className="flex-1">
            <p className="text-[15px]">Read your <b className="font-medium">travel confirmation emails</b> (flights, hotels, tickets)</p>
            <p className="mt-1 text-[13px] text-[#444746]">Used once to plan your rental. Not stored, never shared.</p>
          </div>
          <input type="checkbox" checked={gmail} onChange={(e) => setGmail(e.target.checked)} className="mt-1 h-[18px] w-[18px] accent-[#0b57d0]" aria-label="Allow reading travel emails" />
        </div>
        <div className="mt-5 flex gap-2 text-[13px] leading-relaxed text-[#444746]">
          <Info size={16} className="mt-0.5 shrink-0" />
          <p>
            <b className="font-medium text-[#1f1f1f]">Make sure you trust SIXT.</b> You can see and remove access in your Google Account at any time.
          </p>
        </div>
      </div>
      <div className="flex justify-end gap-2 px-6 pb-8 pt-3">
        <button onClick={onBack} className="rounded-full px-5 py-2.5 text-[15px] font-medium text-[#0b57d0] hover:bg-[#f1f5fe]">Cancel</button>
        <button onClick={onAllow} disabled={!gmail} className="rounded-full bg-[#0b57d0] px-6 py-2.5 text-[15px] font-medium text-white hover:bg-[#0a4ab5] disabled:opacity-40">Continue</button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Scan inbox → trip
const iconFor = { plane: Plane, home: Home, ticket: Ticket, mail: Mail };
const skipLabel: Record<string, string> = { work: "Work", newsletter: "Newsletter", spam: "Spam", finance: "Finance", other: "Not travel" };

export function Scan({ onDone }: { onDone: (trip: Trip, choices?: Choices) => void }) {
  const [emails, setEmails] = useState<ClassifiedEmail[]>([]);
  const [shown, setShown] = useState(0);
  const [trip, setTrip] = useState<Trip | null>(null);
  const [choices, setChoices] = useState<Choices | undefined>();
  const [rows, setRows] = useState(0);

  useEffect(() => {
    fetch("/api/inbox").then((r) => r.json()).then((d) => setEmails(d.emails));
    fetch("/api/trip", { method: "POST" }).then((r) => r.json()).then((d) => { setTrip(d.trip); setChoices(d.choices); });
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
    <Screen footer={<Btn onClick={() => onDone(trip!, choices)} disabled={!done}>{done ? "Continue" : <><Loader2 size={16} className="animate-spin" /> Reading…</>}</Btn>}>
      <Header title="Reading your trip" sub="Only travel confirmations are read. Everything else stays private." step={1} />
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
            <div key={e.id} className="fade-up flex items-center gap-3 rounded-xl bg-white px-3 py-2 text-[14px] shadow-[0_1px_3px_rgba(0,0,0,.06)]" title={e.vacation.reasons.join("\n")}>
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-ink/[.06] text-ink"><I size={14} /></span>
              <div className="min-w-0">
                <p className="truncate font-medium">{e.subject}</p>
                <p className="truncate text-[12px] text-ink-3">{e.from.split("<")[0]}</p>
              </div>
              <Check size={15} className="ml-auto shrink-0 text-emerald-600" />
            </div>
          );
        })}
        {shown < emails.length && <p className="flex items-center gap-2 py-2 text-[14px] text-ink-3"><Loader2 size={14} className="animate-spin" /> Scanning {shown + 1} of {emails.length}…</p>}
        {emails.length > 0 && shown >= emails.length && <SkippedSummary emails={emails} />}
      </div>
      {rows > 0 && (
        <div className="mt-5 px-5">
          <h2 className="mb-2 text-[16px] font-bold">Your trip</h2>
          <Card className="divide-y divide-ink/5 py-1">
            {lines.slice(0, rows).map((l) => (
              <div key={l.k} className="fade-up flex items-start justify-between gap-3 py-2.5">
                <span className="shrink-0 whitespace-nowrap pt-0.5 text-[13px] text-ink-3">{l.k}</span>
                <div className="text-right">
                  <p className="text-[14.5px] font-semibold leading-tight">{l.v}</p>
                  <div className="mt-1 flex flex-col items-end gap-1">{[l.s, ...("more" in l ? l.more ?? [] : [])].map((src, i) => src && <SourceChip key={i} source={src} />)}</div>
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
    <p className="fade-up flex items-center gap-2 px-1 pt-1 text-xs text-ink-3">
      <EyeOff size={12} className="shrink-0" /> {skipped.length} other emails not read ({counts.join(", ")})
    </p>
  );
}

function tripLines(t: Trip) {
  const kids = t.children.value.map((c) => `${c.age}-year-old`).join(", ");
  const same = !isMissing(t.returnQuery) && t.returnQuery.value === t.pickupQuery.value;
  // A time we only assumed isn't sent to SIXT (it's optional there), so don't show it as if it were part of the trip
  const at = (time: Trip["pickupTime"]) => (time.source.kind === "assumed" || isMissing(time) ? "" : ` ${time.value}`);
  // One chip per part that needs a look (missing or estimated); otherwise the most telling source
  const end = (q: Trip["pickupQuery"], d: Trip["pickupDate"], time: Trip["pickupTime"], sameLabel?: boolean) => {
    const flagged = [q, d].filter((f) => isMissing(f) || f.source.kind === "assumed").map((f) => f.source);
    const [s, ...more] = flagged.length ? flagged : [time.source.kind === "assumed" ? q.source : time.source];
    return { v: `${isMissing(q) ? "Place needed" : sameLabel ? "Same place" : q.value}, ${isMissing(d) ? "date needed" : fmtDate(d.value)}${at(time)}`, s, more };
  };
  return [
    { k: "Pick up", ...end(t.pickupQuery, t.pickupDate, t.pickupTime) },
    { k: "Return", ...end(t.returnQuery, t.returnDate, t.returnTime, same) },
    { k: "Travellers", v: `${t.adults.value + t.children.value.length} ${t.adults.value + t.children.value.length === 1 ? "person" : "people"}${kids ? ` (kids: ${kids})` : ""}`, s: t.children.value.length ? t.children.source : t.adults.source },
    { k: "Luggage", v: `${t.bags.value} bag${t.bags.value === 1 ? "" : "s"}`, s: t.bags.source },
    { k: "Going to", v: t.destination.value, s: t.destination.source },
  ];
}


// ---------------------------------------------------------------- Voice: tell us about your trip
type SR = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: any) => void) | null; onend: (() => void) | null; onerror: ((e: any) => void) | null };

// Attachments: tickets, booking confirmations, itineraries, screenshots. Images are downscaled in the browser so the request stays small.
const MAX_ATTACH = 4;
type Attached = { kind: "image" | "pdf" | "text"; payload: { name: string; type: string; text?: string; dataUrl?: string; base64?: string } };
export type AttachInfo = { attached: string[]; unread: string[] };

async function prepareFile(f: File): Promise<Attached> {
  const base = { name: f.name, type: f.type };
  if (f.type.startsWith("image/")) {
    const url = URL.createObjectURL(f);
    try {
      const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(`Couldn't open ${f.name}.`)); i.src = url; });
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      return { kind: "image", payload: { ...base, dataUrl: c.toDataURL("image/jpeg", 0.82) } };
    } finally { URL.revokeObjectURL(url); }
  }
  if (f.type === "application/pdf" || /\.pdf$/i.test(f.name)) {
    if (f.size > 2.5e6) throw new Error(`${f.name} is too big (max 2.5 MB). A screenshot works too.`);
    const bytes = new Uint8Array(await f.arrayBuffer());
    let bin = ""; for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    return { kind: "pdf", payload: { ...base, base64: btoa(bin) } };
  }
  if (f.size > 300e3) throw new Error(`${f.name} is too big.`);
  return { kind: "text", payload: { ...base, text: await f.text() } };
}

export function Voice({ onDone }: { onDone: (trip: Trip, transcript: string, files?: AttachInfo, choices?: Choices) => void }) {
  const [mode, setMode] = useState<"idle" | "listening" | "thinking">("idle");
  const [text, setText] = useState("");
  const [interim, setInterim] = useState("");
  const [err, setErr] = useState("");
  const [files, setFiles] = useState<Attached[]>([]);
  const [reading, setReading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const typeRef = useRef<HTMLTextAreaElement>(null);
  const recRef = useRef<SR | null>(null);
  const finalRef = useRef("");
  const supported = typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window);

  function listen() {
    setErr("");
    const Ctor = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition;
    if (!Ctor) { typeRef.current?.focus(); return; }
    const rec: SR = new Ctor();
    rec.lang = "en-US";
    rec.continuous = true;
    rec.interimResults = true;
    finalRef.current = text ? text + " " : "";
    rec.onresult = (e: any) => {
      let fin = "", tmp = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) fin += r[0].transcript; else tmp += r[0].transcript;
      }
      if (fin) { finalRef.current += fin + " "; setText(finalRef.current.trim()); }
      setInterim(tmp);
    };
    rec.onerror = (e: any) => { setErr(e.error === "not-allowed" ? "Microphone blocked. Allow it in the browser, or type instead." : `Couldn't hear you (${e.error}). Try again or type.`); setMode("idle"); };
    rec.onend = () => { setInterim(""); setMode((m) => (m === "listening" ? "idle" : m)); };
    recRef.current = rec;
    rec.start();
    setMode("listening");
  }
  function stop() { recRef.current?.stop(); setMode("idle"); }
  useEffect(() => () => recRef.current?.stop(), []);

  // Demo safety net: "type" the example as if it were being heard
  function example() {
    stop();
    setMode("listening");
    let i = 0;
    const words = EXAMPLE_TRANSCRIPT.split(" ");
    const iv = setInterval(() => {
      i++;
      setText(words.slice(0, i).join(" "));
      if (i >= words.length) { clearInterval(iv); setMode("idle"); }
    }, 70);
  }

  async function attach(list: FileList | null) {
    if (!list?.length) return;
    setErr("");
    setReading(true);
    const room = MAX_ATTACH - files.length;
    const picked = Array.from(list).slice(0, Math.max(0, room));
    if (list.length > room) setErr(`Up to ${MAX_ATTACH} files.`);
    const ready: Attached[] = [];
    for (const f of picked) {
      try { ready.push(await prepareFile(f)); } catch (e) { setErr((e as Error).message); }
    }
    setFiles((cur) => [...cur, ...ready].slice(0, MAX_ATTACH));
    setReading(false);
    if (fileRef.current) fileRef.current.value = "";
  }

  async function submit() {
    const transcript = (text + " " + interim).trim();
    if (!transcript && !files.length) { setErr("Say or type a sentence about your trip, or attach a ticket."); return; }
    stop();
    setMode("thinking");
    const r = await fetch("/api/trip", { method: "POST", body: JSON.stringify({ transcript, files: files.map((f) => f.payload) }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.trip) { setErr(d.error ?? "Couldn't understand that. Try again."); setMode("idle"); return; }
    const unread = (d.files ?? []).filter((f: { read: boolean }) => !f.read).map((f: { name: string }) => f.name);
    onDone(d.trip, transcript, { attached: files.map((f) => f.payload.name), unread }, d.choices);
  }

  const shown = (text + (interim ? " " + interim : "")).trim();
  return (
    <Screen
      footer={
        <div className="space-y-2">
          <Btn onClick={submit} disabled={mode === "thinking" || mode === "listening" || reading || (!shown && !files.length)}>
            {mode === "thinking" ? <><Loader2 size={16} className="animate-spin" /> Planning your trip…</> : "Plan my rental"}
          </Btn>
          <div className="flex justify-center gap-4 text-[13px] text-ink-3">
            <button onClick={() => { stop(); typeRef.current?.focus(); }} className="flex items-center gap-1 hover:text-ink"><Keyboard size={13} /> Type instead</button>
            <button onClick={example} className="flex items-center gap-1 hover:text-ink"><Sparkles size={13} /> Use an example</button>
          </div>
        </div>
      }
    >
      <Header title="Tell me about your trip" sub="Where, when, how many of you, anything special. Talk like you would to a friend." step={1} />
      <div className="px-5">
        <div className="flex flex-col items-center pt-4">
          <button
            onClick={mode === "listening" ? stop : listen}
            aria-label={mode === "listening" ? "Stop listening" : "Start talking"}
            className={`flex h-32 w-32 items-center justify-center rounded-full text-white transition active:scale-95 ${mode === "listening" ? "pulse-ring bg-sixt" : "bg-ink hover:bg-black"}`}
          >
            {mode === "listening" ? <Square size={36} fill="currentColor" /> : <Mic size={48} />}
          </button>
          <p className="mt-4 text-[14px] text-ink-3">
            {mode === "listening" ? "Listening… tap to stop" : supported ? "Tap and talk, or type below" : "Voice isn't supported in this browser. Type below."}
          </p>
          <textarea
            ref={typeRef}
            value={mode === "listening" ? shown : text}
            readOnly={mode === "listening" || mode === "thinking"}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); } }}
            rows={5}
            aria-label="Describe your trip"
            placeholder="I need a car for three days in Italy. We're going skiing, four of us…"
            className="mt-5 min-h-[120px] w-full resize-none rounded-2xl bg-white p-4 text-[16px] leading-relaxed shadow-[0_1px_3px_rgba(0,0,0,.06)] outline-none ring-sixt/40 placeholder:text-ink/30 focus:ring-2"
          />
        </div>
        <div className="mt-3">
          <input ref={fileRef} type="file" multiple accept="image/*,.pdf,.txt,.eml,.ics,.html,.htm" className="hidden" onChange={(e) => attach(e.target.files)} />
          {files.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-1.5">
              {files.map((f, i) => (
                <span key={i} className="fade-up inline-flex max-w-full items-center gap-1.5 rounded-full bg-white py-1 pl-2.5 pr-1 text-[13px] font-medium shadow-[0_1px_3px_rgba(0,0,0,.08)]">
                  {f.kind === "image" ? <ImageIcon size={13} className="shrink-0 text-sixt" /> : <FileText size={13} className="shrink-0 text-sixt" />}
                  <span className="truncate">{f.payload.name}</span>
                  <button onClick={() => setFiles((cur) => cur.filter((_, j) => j !== i))} aria-label={`Remove ${f.payload.name}`} className="rounded-full p-0.5 text-ink-3 hover:bg-ink/5 hover:text-ink"><X size={13} /></button>
                </span>
              ))}
            </div>
          )}
          {files.length < MAX_ATTACH && (
            <button onClick={() => fileRef.current?.click()} disabled={reading} className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-ink/20 px-3 py-3 text-[14px] font-medium text-ink-2 transition hover:border-sixt hover:text-ink disabled:opacity-50">
              {reading ? <Loader2 size={15} className="animate-spin" /> : <Paperclip size={15} />}
              {files.length ? "Add another file" : "Attach tickets or bookings"}
              <span className="text-ink/35">· optional</span>
            </button>
          )}
        </div>
        {err && <p className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 p-2.5 text-[13px] text-red-700"><CircleAlert size={14} /> {err}</p>}
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------- Confirm the trip we understood (with quick edits)
const addDaysTo = (date: string, n: number) => { const d = new Date(`${date}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const daysBetween = (a: string, b: string) => (a && b ? Math.max(1, Math.round((+new Date(`${b}T12:00:00Z`) - +new Date(`${a}T12:00:00Z`)) / 864e5)) : 3);

export function TripConfirm({ trip: initial, transcript, files, choices, onDone }: { trip: Trip; transcript: string; files?: AttachInfo; choices?: Choices; onDone: (t: Trip, note: string) => void }) {
  const [t, setT] = useState(initial);
  const [note, setNote] = useState("");
  const [editing, setEditing] = useState(false);
  const days = daysBetween(t.pickupDate.value, t.returnDate.value);
  const you = { label: "You changed it", kind: "said" as const };
  const [form, setForm] = useState({ place: t.pickupQuery.value, date: t.pickupDate.value, time: t.pickupTime.value, days, people: t.adults.value + t.children.value.length, ages: t.children.value.map((c) => c.age).join(", "), bags: t.bags.value });

  function save() {
    const ages = form.ages.split(/[ ,;]+/).map(Number).filter((n) => Number.isFinite(n) && n >= 0 && n < 18);
    const people = Math.max(1, Math.max(form.people, ages.length + 1));
    const ch = <K extends keyof Trip>(k: K, v: unknown, changed: boolean) => (changed ? ({ value: v, source: you } as Trip[K]) : t[k]);
    const placeChanged = !!form.place && form.place !== t.pickupQuery.value;
    setT({
      ...t,
      pickupQuery: ch("pickupQuery", form.place, placeChanged),
      returnQuery: placeChanged ? { value: form.place, source: { label: "Same place as pickup", kind: "assumed" } } : t.returnQuery,
      pickupDate: ch("pickupDate", form.date, !!form.date && form.date !== t.pickupDate.value),
      pickupTime: ch("pickupTime", form.time, form.time !== t.pickupTime.value),
      returnTime: form.time !== t.pickupTime.value ? { value: form.time, source: { label: "Same time as pickup", kind: "assumed" } } : t.returnTime,
      // a return date nobody gave stays missing until they enter it (or change the number of days)
      returnDate: form.date && (form.days !== days || (form.date !== t.pickupDate.value && !isMissing(t.returnDate))) ? ch("returnDate", addDaysTo(form.date, form.days), true) : t.returnDate,
      adults: ch("adults", people - ages.length, people !== t.adults.value + t.children.value.length || ages.length !== t.children.value.length),
      children: ch("children", ages.map((age) => ({ age })), form.ages !== t.children.value.map((c) => c.age).join(", ")),
      bags: ch("bags", form.bags, form.bags !== t.bags.value),
    });
    setEditing(false);
  }

  /** Customer typed a required value we couldn't find in the input. A pickup place also fills an unknown return place. */
  function enter(field: "pickupQuery" | "returnQuery" | "pickupDate" | "returnDate", value: string) {
    const entered = { value, source: value ? { label: "You entered it", kind: "said" as const } : { label: "Needed", kind: "missing" as const } };
    setT((cur) => ({
      ...cur,
      [field]: entered,
      ...(field === "pickupQuery" && isMissing(cur.returnQuery) && value ? { returnQuery: { value, source: { label: "Same place as pickup", kind: "assumed" as const } } } : {}),
    }));
    if (field === "pickupQuery") setForm((f) => ({ ...f, place: value }));
    if (field === "pickupDate") setForm((f) => ({ ...f, date: value }));
  }

  const missing = missingRequired(t);
  const plan = buildOfferRequest(t, choices);
  const picked = plan.rows.filter((r) => r.status === "added" || r.status === "changed");
  const kept = plan.rows.filter((r) => r.status === "preset");
  const facts = tripFacts(t);
  const toCheck = facts.filter((f) => f.check);
  return (
    <Screen footer={editing ? <Btn variant="dark" onClick={save}>Save changes</Btn> : <Btn onClick={() => onDone(t, note.trim())} disabled={missing.length > 0}>{missing.length ? `Fill in ${missing.length} missing field${missing.length > 1 ? "s" : ""}` : "Looks right"}</Btn>}>
      <Header title="Here's your trip" sub={missing.length ? `${missing.length} thing${missing.length > 1 ? "s" : ""} needed before we can look for cars.` : toCheck.length ? `We estimated ${toCheck.length} thing${toCheck.length > 1 ? "s" : ""}. Have a quick look.` : facts.some((f) => f.source.kind === "email" || f.source.emailId) ? "Everything came from your travel emails." : facts.some((f) => f.source.kind === "file") ? "Everything came from what you said and attached." : "Everything came from what you said."} step={1} />
      <div className="space-y-3 px-5">
        {!editing && missing.length > 0 && (
          <Card className="space-y-3 border border-red-200 text-[14px]">
            <p className="flex items-center gap-2 text-[13.5px] font-semibold text-red-700"><CircleAlert size={15} /> Needed to search for cars</p>
            {missing.map((m) => (
              <Field key={m.key} label={`${m.label} · ${t[m.trip].source.label}`}>
                {m.input === "date" ? (
                  <input type="date" aria-label={m.label} min={m.trip === "returnDate" && !isMissing(t.pickupDate) ? t.pickupDate.value : undefined}
                    onChange={(e) => enter(m.trip, e.target.value)} className="w-full rounded-lg bg-paper px-2 py-2 outline-none focus:ring-2 focus:ring-sixt/40" />
                ) : (
                  <input aria-label={m.label} placeholder="e.g. Munich Airport" onBlur={(e) => enter(m.trip, e.target.value.trim())}
                    onKeyDown={(e) => { if (e.key === "Enter") enter(m.trip, (e.target as HTMLInputElement).value.trim()); }}
                    className="w-full rounded-lg bg-paper px-3 py-2 outline-none focus:ring-2 focus:ring-sixt/40" />
                )}
              </Field>
            ))}
          </Card>
        )}
        {!editing ? (
          <TripSummary t={t} facts={facts} toCheck={toCheck} transcript={transcript} files={files} onEdit={() => setEditing(true)} />
        ) : (
          <Card className="space-y-3 text-[14px]">
            <Field label="Pick up at"><input value={form.place} onChange={(e) => setForm({ ...form, place: e.target.value })} className="w-full rounded-lg bg-paper px-3 py-2 outline-none focus:ring-2 focus:ring-sixt/40" /></Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Date"><input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full rounded-lg bg-paper px-2 py-2 outline-none" /></Field>
              <Field label="Time"><input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} className="w-full rounded-lg bg-paper px-2 py-2 outline-none" /></Field>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Field label="Days"><input type="number" min={1} max={30} value={form.days} onChange={(e) => setForm({ ...form, days: Math.max(1, +e.target.value) })} className="w-full rounded-lg bg-paper px-2 py-2 outline-none" /></Field>
              <Field label="People"><input type="number" min={1} max={9} value={form.people} onChange={(e) => setForm({ ...form, people: Math.max(1, +e.target.value) })} className="w-full rounded-lg bg-paper px-2 py-2 outline-none" /></Field>
              <Field label="Bags"><input type="number" min={0} max={10} value={form.bags} onChange={(e) => setForm({ ...form, bags: Math.max(0, +e.target.value) })} className="w-full rounded-lg bg-paper px-2 py-2 outline-none" /></Field>
            </div>
            <Field label="Kids' ages (for child seats)"><input value={form.ages} placeholder="e.g. 5, 9" onChange={(e) => setForm({ ...form, ages: e.target.value })} className="w-full rounded-lg bg-paper px-3 py-2 outline-none focus:ring-2 focus:ring-sixt/40" /></Field>
          </Card>
        )}
        {!editing && <NoteCard note={note} setNote={setNote} heard={!!transcript} />}
        {/* no filter came from the trip: nothing worth a card */}
        {!editing && picked.length > 0 && <SearchCard picked={picked} kept={kept} open={plan.open} />}
      </div>
    </Screen>
  );
}

/** Free text for anything the trip didn't cover; it sets up the extras (child seats, second driver, skis...). */
function NoteCard({ note, setNote, heard }: { note: string; setNote: (f: (n: string) => string) => void; heard: boolean }) {
  return (
    <Card>
      <label htmlFor="note" className="text-[14px] font-semibold">{heard ? "Anything else?" : "Anything we should know?"}</label>
      {!heard && <p className="mt-0.5 text-[12.5px] text-ink-3">Write it like a text message. We&apos;ll set up the extras.</p>}
      <textarea
        id="note"
        value={note}
        onChange={(e) => setNote(() => e.target.value)}
        rows={2}
        placeholder="e.g. child seat, extra luggage"
        className="mt-2.5 w-full resize-none rounded-xl bg-paper p-3 text-[14.5px] outline-none ring-sixt/40 focus:ring-2"
      />
      <div className="mt-2 flex flex-wrap gap-1.5">
        {["Second driver", "Roof box"].map((x) => (
          <button key={x} onClick={() => setNote((n) => (n ? `${n}, ${x.toLowerCase()}` : x))} className="rounded-full border border-ink/10 px-2.5 py-1 text-[12px] text-ink-2 hover:bg-ink/5">+ {x}</button>
        ))}
      </div>
    </Card>
  );
}

// Every fact on the trip page with where it came from. Estimates ("assumed") are the ones worth a look; a return at the
// same place as pickup is an obvious default, not something to check.
type Fact = { label: string; value: string; source: Trip["pickupQuery"]["source"]; check: boolean };
function tripFacts(t: Trip): Fact[] {
  const given = (f: { source: { kind?: string } }) => f.source.kind !== "assumed" && f.source.kind !== "missing";
  const kids = t.children.value.map((c) => `${c.age}`).join(" and ");
  const people = t.adults.value + t.children.value.length;
  const sameAsPickup = (label: string) => /same (place|branch|time) as pickup/i.test(label);
  const raw: (Omit<Fact, "check"> | false)[] = [
    !isMissing(t.pickupQuery) && { label: "Pickup place", value: t.pickupQuery.value, source: t.pickupQuery.source },
    !isMissing(t.pickupDate) && { label: "Pickup date", value: fmtDate(t.pickupDate.value), source: t.pickupDate.source },
    given(t.pickupTime) && { label: "Pickup time", value: t.pickupTime.value, source: t.pickupTime.source },
    !isMissing(t.returnQuery) && { label: "Return place", value: t.returnQuery.value, source: t.returnQuery.source },
    !isMissing(t.returnDate) && { label: "Return date", value: fmtDate(t.returnDate.value), source: t.returnDate.source },
    given(t.returnTime) && { label: "Return time", value: t.returnTime.value, source: t.returnTime.source },
    { label: "Travellers", value: `${people} ${people === 1 ? "person" : "people"}`, source: t.adults.source },
    t.children.value.length > 0 && { label: "Kids", value: `aged ${kids}`, source: t.children.source },
    { label: "Luggage", value: `${t.bags.value} bag${t.bags.value === 1 ? "" : "s"}`, source: t.bags.source },
    { label: "Going to", value: t.destination.value, source: t.destination.source },
  ];
  return raw.filter((f): f is Omit<Fact, "check"> => !!f).map((f) => ({ ...f, check: f.source.kind === "assumed" && !sameAsPickup(f.source.label) && f.label !== "Going to" }));
}

/** The trip at a glance: where and when in big type, the rest on one line, estimates to check, sources on demand. */
function TripSummary({ t, facts, toCheck, transcript, files, onEdit }: { t: Trip; facts: Fact[]; toCheck: Fact[]; transcript: string; files?: AttachInfo; onEdit: () => void }) {
  const [why, setWhy] = useState(false);
  const days = !isMissing(t.pickupDate) && !isMissing(t.returnDate) ? daysBetween(t.pickupDate.value, t.returnDate.value) : 0;
  const time = (f: Trip["pickupTime"]) => (f.source.kind === "assumed" || isMissing(f) ? "" : `, ${f.value}`);
  const sameReturn = !isMissing(t.returnQuery) && t.returnQuery.value === t.pickupQuery.value;
  const people = t.adults.value + t.children.value.length;
  const kids = t.children.value.map((c) => c.age).join(" and ");
  const dest = t.destination.source.kind === "assumed" || t.destination.source.kind === "missing" ? "" : t.destination.value;
  return (
    <Card className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[17px] font-semibold leading-tight"><MapPin size={15} className="shrink-0 text-sixt" />{isMissing(t.pickupQuery) ? <span className="text-red-700">Place needed</span> : t.pickupQuery.value}</p>
          <p className="mt-1 text-[14px] text-ink-2">
            {isMissing(t.pickupDate) ? <span className="text-red-700">date needed</span> : `${fmtDate(t.pickupDate.value)}${time(t.pickupTime)}`}
            {" → "}
            {isMissing(t.returnDate) ? <span className="text-red-700">date needed</span> : `${fmtDate(t.returnDate.value)}${time(t.returnTime)}`}
            {days > 0 && <span className="text-ink-3"> · {days} day{days > 1 ? "s" : ""}</span>}
          </p>
          {!sameReturn && !isMissing(t.returnQuery) && <p className="mt-0.5 text-[13px] text-ink-3">Return at {t.returnQuery.value}</p>}
        </div>
        <button onClick={onEdit} className="flex shrink-0 items-center gap-1 rounded-full bg-ink/5 px-2.5 py-1 text-[12px] font-semibold text-ink-2 hover:bg-ink/10"><Pencil size={11} /> Edit</button>
      </div>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13.5px] text-ink-2">
        <span className="flex items-center gap-1"><Users size={13} className="text-ink-3" /> {people} {people === 1 ? "person" : "people"}{kids && ` (${t.children.value.length === 1 ? "kid" : "kids"} aged ${kids})`}</span>
        <span className="flex items-center gap-1"><Briefcase size={13} className="text-ink-3" /> {t.bags.value} bag{t.bags.value === 1 ? "" : "s"}</span>
        {dest && dest !== t.pickupQuery.value && <span className="flex items-center gap-1"><Plane size={13} className="text-ink-3" /> {dest}</span>}
      </p>
      {toCheck.length > 0 && (
        <div className="space-y-1 rounded-xl border border-dashed border-ink/25 px-3 py-2">
          <p className="flex items-center gap-1 text-[12px] font-semibold text-ink-2"><Sparkles size={11} className="text-sixt" /> Please check</p>
          {toCheck.map((f) => (
            <p key={f.label} className="text-[12.5px] leading-snug text-ink-2"><span className="font-medium text-ink">{f.label}:</span> {f.source.label.replace(/^Estimated:\s*/i, "")}</p>
          ))}
        </div>
      )}
      <div className="border-t border-ink/5 pt-2">
        <button onClick={() => setWhy((w) => !w)} aria-expanded={why} className="flex items-center gap-1 text-[12.5px] font-medium text-ink-3 hover:text-ink">
          <ChevronDown size={13} className={`transition ${why ? "rotate-180" : ""}`} /> How we got this
        </button>
        {why && (
          <div className="fade-up mt-2 space-y-2">
            {transcript && <p className="rounded-xl bg-ink/5 px-3 py-2 text-[12.5px] italic leading-snug text-ink-2">“{transcript}”</p>}
            {!!files?.attached.length && (
              <div className="flex flex-wrap items-center gap-1.5 text-[12px] text-ink-2">
                <Paperclip size={12} />
                {files.attached.map((n) => (
                  <span key={n} className={`rounded-full px-2 py-0.5 font-medium ${files.unread.includes(n) ? "bg-red-50 text-red-700 line-through" : "bg-sixt/10 text-sixt-dark"}`}>{n}</span>
                ))}
              </div>
            )}
            <div className="divide-y divide-ink/5">
              {facts.map((f) => (
                <div key={f.label} className="flex items-start justify-between gap-3 py-1.5">
                  <span className="shrink-0 whitespace-nowrap text-[12px] text-ink-3">{f.label}</span>
                  <SourceChip source={f.source} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {/* unreadable files matter right away, not only behind the toggle */}
      {!!files?.unread.length && <p className="text-[12.5px] text-red-700">Couldn&apos;t read {files.unread.join(", ")}. A screenshot usually works.</p>}
    </Card>
  );
}

/** What we'll ask SIXT for: each filter we set from the trip with its reason; standard values and open fields on demand. */
function SearchCard({ picked, kept, open }: { picked: ReturnType<typeof buildOfferRequest>["rows"]; kept: ReturnType<typeof buildOfferRequest>["rows"]; open: string[] }) {
  const [full, setFull] = useState(false);
  return (
    <Card className="space-y-2">
      <p className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2"><Sparkles size={13} className="text-sixt" /> Car search</p>
      <ul className="space-y-1.5">
          {picked.map((r) => (
            <li key={r.key} className="fade-up text-[13px] leading-snug">
              <span className="font-semibold">{r.key === "car_group_types" ? r.value.charAt(0).toUpperCase() + r.value.slice(1) : `${r.label}: ${r.value}`}</span>
              {r.reason && <span className="text-ink-2"> · {r.reason}</span>}
            </li>
          ))}
      </ul>
      {(kept.length > 0 || open.length > 0) && (
        <div className="border-t border-ink/5 pt-2">
          <button onClick={() => setFull((v) => !v)} aria-expanded={full} className="flex items-center gap-1 text-[12.5px] font-medium text-ink-3 hover:text-ink">
            <ChevronDown size={13} className={`transition ${full ? "rotate-180" : ""}`} /> Full search
          </button>
          {full && (
            <div className="fade-up mt-1.5 space-y-1 text-[12px] leading-snug text-ink-3">
              {kept.length > 0 && <p><span className="font-medium text-ink-2">Standard:</span> {kept.map((r) => `${r.label} ${r.value.toLowerCase()}`).join(" · ")}</p>}
              {open.length > 0 && <p><span className="font-medium text-ink-2">Left open:</span> {open.join(", ")}</p>}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1.5 block text-[14px] font-medium text-ink-2">{label}</span>{children}</label>;
}

// ---------------------------------------------------------------- Booking (note → add-ons, real MCP)
const ICON_FOR_CODE: Record<string, typeof Baby> = { BS: Baby, CS: Baby, BO: Baby, AD: UserPlus, NG: Navigation };

export function BookingScreen({ trip: initialTrip, transcript = "", note = "", search, onBooked }: { trip: Trip; transcript?: string; note?: string; search?: Choices; onBooked: (b: PreparedBooking, reservationId: string, trip: Trip) => void }) {
  const [trip, setTrip] = useState(initialTrip);
  const [dismissed, setDismissed] = useState<{ upsell?: boolean; day?: boolean }>({});
  // The two offers come from the first booking and stay on screen; the customer can pick either, both or none,
  // then we re-book once with everything they picked.
  const [offers0, setOffers0] = useState<{ baseOfferId: string; baseTrip: Trip; upsell?: PreparedBooking["upsell"]; extraDay?: PreparedBooking["extraDay"] } | null>(null);
  const [picked, setPicked] = useState({ upsell: false, day: false });
  const [applied, setApplied] = useState({ upsell: false, day: false });
  const [showPrice, setShowPrice] = useState(false);
  const [appliedNote, setAppliedNote] = useState("");
  // Book unlocks only once the customer has scrolled through the whole review (car, offers, protection, extras)
  const [seenAll, setSeenAll] = useState(false);
  const onReachEnd = useCallback((atEnd: boolean) => { if (atEnd) setSeenAll(true); }, []);
  const [switching, setSwitching] = useState("");
  // The note is written on the trip page, so the booking starts as soon as this screen opens
  const [state, setState] = useState<"preparing" | "review" | "confirming" | "error">("preparing");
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

  // The spoken description doubles as the note: "our two kids, 5 and 9" sets up the child seats.
  const fullNote = [transcript, note].filter(Boolean).join("\n");

  // Once per screen: a ref, not state, so React's dev double-mount can't hold two cars at SIXT
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    prepare();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function prepare(options?: PrepareOptions, forTrip: Trip = trip, inline = false): Promise<boolean> {
    // inline: re-book in place (offers applied) — the review stays on screen, no new page, no re-scroll
    if (inline) setUpdating(true); else setState("preparing");
    setErr("");
    const r = await fetch("/api/booking/prepare", { method: "POST", body: JSON.stringify({ trip: forTrip, note: fullNote, options, search }) });
    const d = await r.json();
    setSwitching("");
    if (inline) setUpdating(false);
    if (!r.ok) {
      setErr(d.error);
      if (!inline) setState("error");
      return false;
    }
    if (!options) setOffers0({ baseOfferId: d.offer.offer_id, baseTrip: forTrip, upsell: d.upsell, extraDay: d.extraDay });
    // keep the trace growing across updates so "What the agent did" tells the whole story
    setBooking(inline && booking ? { ...d, trace: [...booking.trace, ...d.trace] } : d);
    setTrip(forTrip);
    if (!inline) { setSeenAll(false); setState("review"); }
    return true;
  }

  const pending = picked.upsell !== applied.upsell || picked.day !== applied.day;
  const changes = Number(picked.upsell !== applied.upsell) + Number(picked.day !== applied.day);

  /** Re-book once with everything the customer picked: better car and/or one more day. Protection and extras stay. */
  async function applyPicks() {
    if (!booking || !offers0) return;
    const car = picked.upsell && offers0.upsell ? offers0.upsell.offer : null;
    const day = picked.day && offers0.extraDay ? offers0.extraDay : null;
    setSwitching(
      car && day ? `Switching to the ${car.title} and adding a day…`
      : car ? `Switching to the ${car.title}…`
      : day ? `Adding a day, back on ${fmtDate(day.newReturnDate)}…`
      : "Going back to your original choice…",
    );
    const nextTrip: Trip = day ? { ...offers0.baseTrip, returnDate: { value: day.newReturnDate, source: { label: "You added a day", kind: "said" } } } : offers0.baseTrip;
    const ok = await prepare({ offerId: car ? car.offer_id : offers0.baseOfferId, packageId: booking.protection.id, addOns: booking.addOns }, nextTrip, true);
    if (ok) {
      setApplied(picked);
      setAppliedNote(car && day ? `${car.title} and an extra day added` : car ? `Switched to the ${car.title}` : day ? `Extra day added, back on ${fmtDate(day.newReturnDate)}` : "Back to your original choice");
    }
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
    onBooked(booking, d.reservationId, trip);
  }

  const footer =
    state === "preparing" ? <Btn disabled><Loader2 size={16} className="animate-spin" /> Talking to SIXT…</Btn>
    : state === "review" && pending ? (
      <div className="space-y-2">
        <Btn onClick={applyPicks} disabled={updating}>
          {updating ? <><Loader2 size={16} className="animate-spin" /> Updating with SIXT…</> : <>Update my rental · {changes} change{changes > 1 ? "s" : ""}</>}
        </Btn>
        <p className="text-center text-[12px] leading-snug text-ink-3">We&apos;ll re-check the price with SIXT before you book.</p>
      </div>
    )
    : state === "review" ? (
      <div className="space-y-2">
        {appliedNote && <p className="fade-up flex items-center justify-center gap-1.5 text-[13px] font-medium text-emerald-700"><Check size={14} strokeWidth={2.5} /> {appliedNote} · price updated</p>}
        <Btn onClick={confirm} disabled={updating || !seenAll}>
          {updating ? <><Loader2 size={16} className="animate-spin" /> Updating price…</> : seenAll ? <span className="tabular">Book · {booking!.summary.total_price}</span> : <><ChevronDown size={16} /> Scroll to review before booking</>}
        </Btn>
        <button onClick={() => setShowPrice(true)} className="flex w-full items-center justify-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink"><Receipt size={13} /> See price details</button>
        <p className="text-center text-[12px] leading-snug text-ink-3">Pay at check-in, not now. Free cancellation until 24h before. By booking you accept SIXT&apos;s rental terms.</p>
      </div>
    )
    : state === "confirming" ? <Btn disabled><Loader2 size={16} className="animate-spin" /> Booking…</Btn>
    : <Btn variant="dark" onClick={() => prepare()}>Try again</Btn>;

  return (
    <>
    <Screen footer={footer} onReachEnd={state === "review" ? onReachEnd : undefined}>
      <Header title={trip.pickupQuery.value} sub={`${fmtDate(trip.pickupDate.value)} → ${fmtDate(trip.returnDate.value)} · ${people} travellers · ${trip.bags.value} bags`} step={2} />
      <div className="space-y-3 px-5">
        {state === "preparing" && (switching ? (
          <Card className="fade-up"><p className="flex items-center gap-2 text-[14px] font-medium"><Loader2 size={15} className="animate-spin text-sixt" /> {switching}</p><p className="mt-1 text-[12.5px] text-ink-3">Updating your reservation with SIXT.</p></Card>
        ) : <Preparing />)}

        {state === "error" && (
          <Card className="fade-up ring-1 ring-red-200">
            <p className="flex items-center gap-2 text-sm font-medium text-red-700"><CircleAlert size={16} /> {err}</p>
          </Card>
        )}

        {booking && (state === "review" || state === "confirming") && (
          <Review b={booking} recommendedId={recommended?.id ?? booking.protection.id} updating={updating} error={err} onChange={applyChange}
            tips={state === "review" && (
              <>
                {offers0?.upsell && !dismissed.upsell && (
                  <SuggestionCard b={{ ...booking, upsell: offers0.upsell }} selected={picked.upsell} onToggle={() => setPicked((p) => ({ ...p, upsell: !p.upsell }))} onNo={() => setDismissed((d) => ({ ...d, upsell: true }))} />
                )}
                {offers0?.extraDay && !dismissed.day && (
                  <ExtraDayCard b={{ ...booking, extraDay: offers0.extraDay }} selected={picked.day} onToggle={() => setPicked((p) => ({ ...p, day: !p.day }))} onNo={() => setDismissed((d) => ({ ...d, day: true }))} />
                )}
              </>
            )} />
        )}
      </div>
    </Screen>
    {showPrice && booking && <PriceSheet summary={booking.summary} onClose={() => setShowPrice(false)} />}
    </>
  );
}


function ExtraDayCard({ b, selected, onToggle, onNo }: { b: PreparedBooking; selected: boolean; onToggle: () => void; onNo: () => void }) {
  const e = b.extraDay!;
  const oldReturn = new Date(`${e.newReturnDate}T12:00:00Z`);
  oldReturn.setUTCDate(oldReturn.getUTCDate() - 1);
  const day = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" });
  const num = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", timeZone: "UTC" });
  const next = new Date(`${e.newReturnDate}T12:00:00Z`);
  return (
    <Card className={`fade-up transition ${selected ? "ring-2 ring-sixt" : ""}`}>
      <div className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink/[.06] text-ink"><CalendarPlus size={15} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-tight">No rush on the way back?</p>
          <p className="mt-1 text-[13px] leading-snug text-ink-2">
            Keep the car until {fmtDate(e.newReturnDate)} and drive to the airport relaxed. {Math.round(e.extraTotal) < 0
              ? `The longer-rental rate kicks in, so ${e.days} days costs €${Math.abs(e.extraTotal).toFixed(0)} less than ${e.days - 1}, everything included.`
              : Math.round(e.extraTotal) === 0
                ? "The extra day costs nothing."
                : `That's ${e.estimated ? "about " : ""}€${e.extraTotal.toFixed(0)} for the whole extra day, everything included.`}
          </p>
        </div>
      </div>
      {/* visual: old return day crossed over to the new one, like the car tile in the suggestion card */}
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-paper p-2.5 pl-3">
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold leading-tight">{e.days} days instead of {e.days - 1}</p>
          <p className="text-[12.5px] text-ink-3">Return {fmtDate(e.newReturnDate)} · {Math.round(e.extraTotal) < 0 ? `€${Math.abs(e.extraTotal).toFixed(0)} less for the trip` : Math.round(e.extraTotal) === 0 ? "free" : `${e.estimated ? "about " : ""}€${e.extraTotal.toFixed(0)} more for the trip`}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5" aria-hidden>
          <span className="flex h-11 w-10 flex-col overflow-hidden rounded-lg bg-white text-center opacity-50 shadow-[0_1px_2px_rgba(0,0,0,.08)]">
            <span className="bg-ink/40 text-[8.5px] font-bold uppercase leading-[14px] text-white">{day(oldReturn)}</span>
            <span className="text-[16px] font-black leading-[28px] text-ink-2 line-through">{num(oldReturn)}</span>
          </span>
          <ChevronRight size={14} className="text-ink/30" />
          <span className="flex h-11 w-10 flex-col overflow-hidden rounded-lg bg-white text-center shadow-[0_2px_6px_rgba(255,95,0,.25)] ring-1 ring-sixt/40">
            <span className="bg-sixt text-[8.5px] font-bold uppercase leading-[14px] text-white">{day(next)}</span>
            <span className="text-[16px] font-black leading-[28px]">{num(next)}</span>
          </span>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <PickButton selected={selected} onClick={onToggle} label="Keep it a day longer" selectedLabel="Extra day added" />
        {!selected && <button onClick={onNo} className="min-h-11 whitespace-nowrap rounded-xl px-3 text-[14px] text-ink-2 hover:bg-ink/5">Not needed</button>}
      </div>
    </Card>
  );
}

// A personal tip from someone who knows the customer's taste. Not a banner, not a price tag up front.
function SuggestionCard({ b, selected, onToggle, onNo }: { b: PreparedBooking; selected: boolean; onToggle: () => void; onNo: () => void }) {
  const u = b.upsell!;
  return (
    <Card className={`fade-up transition ${selected ? "ring-2 ring-sixt" : ""}`}>
      <div className="flex gap-3">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink/[.06] text-ink"><History size={15} /></span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold leading-tight">We remember what you like</p>
          <p className="mt-1 text-[13px] leading-snug text-ink-2">{u.reason}</p>
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3 rounded-xl bg-paper p-2.5 pl-3">
        <div className="min-w-0 flex-1">
          <p className="text-[14.5px] font-semibold leading-tight">{u.offer.title}</p>
          <p className="text-[12.5px] text-ink-3">{u.offer.bags_count} bags · {u.offer.transmission_type[0].toUpperCase() + u.offer.transmission_type.slice(1)} · €{u.extraTotal.toFixed(0)} more for the trip</p>
        </div>
        {u.offer.image && <img onError={(e) => (e.currentTarget.style.display = "none")} src={u.offer.image} alt="" className="h-10 w-20 object-contain" />}
      </div>
      <div className="mt-3 flex items-center gap-2">
        <PickButton selected={selected} onClick={onToggle} label={`Take the ${u.offer.title.split(" ").slice(0, 2).join(" ")}`} selectedLabel={`${u.offer.title.split(" ").slice(0, 2).join(" ")} selected`} />
        {!selected && <button onClick={onNo} className="min-h-11 whitespace-nowrap rounded-xl px-3 text-[14px] text-ink-2 hover:bg-ink/5">I&apos;m happy with mine</button>}
      </div>
    </Card>
  );
}

function PickButton({ selected, onClick, label, selectedLabel }: { selected: boolean; onClick: () => void; label: string; selectedLabel: string }) {
  return selected ? (
    <button onClick={onClick} className="flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl bg-sixt/10 px-4 text-[14px] font-semibold text-sixt-dark ring-1 ring-sixt/40 hover:bg-sixt/15" aria-pressed="true">
      <Check size={14} strokeWidth={3} /> {selectedLabel} <span className="ml-1 font-normal text-ink-3">· Undo</span>
    </button>
  ) : (
    <button onClick={onClick} className="min-h-11 whitespace-nowrap rounded-xl bg-sixt px-4 text-[14px] font-semibold text-white shadow-[0_4px_14px_-4px_rgba(255,95,0,.6)] hover:bg-sixt-dark" aria-pressed="false">{label}</button>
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
        <p key={s} className={`flex items-center gap-2.5 text-[14px] transition ${i > n ? "text-ink/25" : "text-ink"}`}>
          {i < n ? <Check size={15} className="text-emerald-600" /> : i === n ? <Loader2 size={15} className="animate-spin text-sixt" /> : <span className="h-[15px] w-[15px] rounded-full border border-ink/15" />}
          {s}
        </p>
      ))}
    </Card>
  );
}

function Review({ b, recommendedId, updating, error, onChange, tips }: {
  b: PreparedBooking; recommendedId: string; updating: boolean; error: string;
  onChange: (packageId: string, addOns: AddOnChoice[]) => void; tips?: React.ReactNode;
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
        <div className="flex items-center gap-3 p-4">
          <div className="min-w-0 flex-1">
            <p className="text-[17px] font-black leading-tight">{b.offer.passengers_count} seats · {b.offer.bags_count} bags reserved</p>
            <p className="text-[13px] capitalize text-ink-2">{b.offer.transmission_type} · e.g. {b.offer.title}</p>
          </div>
          {b.offer.image && <img onError={(e) => (e.currentTarget.style.display = "none")} src={b.offer.image} alt="" className="h-16 w-28 object-contain" />}
        </div>
        <p className="flex items-center gap-1.5 border-t border-ink/5 px-4 py-2 text-[12.5px] text-ink-2"><MapPin size={12} className="text-sixt" /> You pick the exact car on the lot, at check-in.</p>
      </Card>

      {tips}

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
                      <span className="text-[14px] font-semibold">{p.name}</span>
                      <span className="shrink-0 text-[12px] text-ink-3">{p.price_label}</span>
                    </span>
                    <span className="block text-[12.5px] text-ink-2">{p.deductible_text}</span>
                    {p.id === recommendedId && <span className="mt-1 inline-block rounded-full bg-sixt px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">Recommended for your trip</span>}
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
          <h2 className="text-[16px] font-bold">Extras</h2>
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
          {!b.addOns.length && <p className="text-[13px] text-ink-3">No extras needed.</p>}
        </div>
        {editExtras && (
          <div className="mt-3 space-y-1 border-t border-ink/5 pt-3">
            <p className="mb-1 text-[12px] text-ink-3">Add more</p>
            {b.available.filter((x) => !b.addOns.some((a) => a.charge_code === x.charge_code)).map((x) => (
              <div key={x.charge_code} className="flex items-center justify-between gap-2 py-1">
                <span className="min-w-0 text-[13px]">{x.title}<span className="block text-[12px] text-ink-3">{x.price_label}</span></span>
                <button disabled={updating} onClick={() => setQty(x.charge_code, 1)} className="shrink-0 rounded-full border border-ink/15 px-2.5 py-1 text-[12px] font-semibold hover:bg-ink/5 disabled:opacity-40">+ Add</button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {error && <p className="flex items-center gap-2 rounded-xl bg-red-50 p-2.5 text-[13px] text-red-700"><CircleAlert size={14} /> {error}</p>}

      <button onClick={() => setShowTrace((s) => !s)} className="flex w-full items-center justify-center gap-1 text-[12.5px] text-ink-3">
        <ChevronRight size={12} className={`transition ${showTrace ? "rotate-90" : ""}`} /> What the agent did · {b.trace.length} SIXT calls
      </button>
      {showTrace && (
        <div className="space-y-1 rounded-2xl bg-ink p-3 font-mono text-[12px] text-white/70">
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
    <button onClick={onClick} className="min-h-9 shrink-0 rounded-full bg-ink/[.06] px-3.5 text-[13px] font-semibold text-ink hover:bg-ink/10">
      {open ? "Done" : "Edit"}
    </button>
  );
}

function Stepper({ qty, max, disabled, onChange }: { qty: number; max: number; disabled: boolean; onChange: (q: number) => void }) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <button disabled={disabled} onClick={() => onChange(qty - 1)} aria-label="Less" className="h-7 w-7 rounded-full border border-ink/15 text-[16px] leading-none hover:bg-ink/5 disabled:opacity-40">−</button>
      <span className="w-3 text-center text-[14px] font-semibold">{qty}</span>
      <button disabled={disabled || qty >= max} onClick={() => onChange(qty + 1)} aria-label="More" className="h-7 w-7 rounded-full border border-ink/15 text-[16px] leading-none hover:bg-ink/5 disabled:opacity-40">+</button>
    </div>
  );
}

function Row({ icon, title, sub, reason }: { icon: React.ReactNode; title: string; sub?: string; reason: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink/[.06] text-ink">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2"><p className="text-[14.5px] font-semibold">{title}</p>{sub && <p className="shrink-0 text-[12px] text-ink-3">{sub}</p>}</div>
        <p className="text-[13px] leading-snug text-ink-2">{reason}</p>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Confirmed
export function Confirmed({ b, reservationId, onNext }: { b: PreparedBooking; reservationId: string; onNext: () => void }) {
  const [showPrice, setShowPrice] = useState(false);
  return (
    <>
    {showPrice && <PriceSheet summary={b.summary} onClose={() => setShowPrice(false)} />}
    <Screen footer={<div className="space-y-2"><Btn variant="dark" onClick={onNext}>Done</Btn><button onClick={() => setShowPrice(true)} className="flex w-full items-center justify-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink"><Receipt size={13} /> Price details</button></div>}>
      <div className="px-5 pt-6">
        <div className="fade-up flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_8px_24px_-6px_rgba(16,185,129,.6)]"><Check size={32} strokeWidth={3} /></div>
        <h1 className="mt-5 text-[30px] font-black uppercase leading-none">You&apos;re booked</h1>
        <p className="mt-2 font-mono text-[13px] text-ink-3">Reservation {reservationId}</p>
      </div>
      <div className="mt-6 space-y-3 px-5">
        <Card className="space-y-2.5 text-[14px]">
          <Line k="Pick up" v={`${b.summary.pickup_location}, ${fmtDate(b.summary.pickup_at)}`} />
          <Line k="Return" v={`${b.summary.return_location}, ${fmtDate(b.summary.return_at)}`} />
          <Line k="Total" v={`${b.summary.total_price}, paid at check-in`} />
        </Card>
        <Card className="flex gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink/[.06] text-ink"><Clock size={15} /></span>
          <p className="text-[14px] leading-snug">Check-in opens <b>24 hours before pickup</b>. See the cars on the lot and pick yours, like choosing a seat.</p>
        </Card>
        <Card className="flex gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ink/[.06] text-ink"><Plane size={15} /></span>
          <p className="text-[14px] leading-snug">We&apos;re tracking your flight. If it&apos;s late, your car waits.</p>
        </Card>
      </div>
    </Screen>
    </>
  );
}
const Line = ({ k, v }: { k: string; v: string }) => (
  <div className="flex justify-between gap-3"><span className="text-ink-3">{k}</span><span className="text-right font-semibold">{v}</span></div>
);

// ---------------------------------------------------------------- Check-in (24h before) + lot map
export function Lot({ trip, b, mode, pinned, onTake }: { trip: Trip; b: PreparedBooking; mode: "checkin" | "arrived"; pinned?: LotCar | null; onTake: (c: LotCar) => void }) {
  const [cars, setCars] = useState<LotCar[] | null>(null);
  const [sel, setSel] = useState<LotCar | null>(null);
  const [paying, setPaying] = useState(false);

  useEffect(() => {
    fetch("/api/lot", { method: "POST", body: JSON.stringify({ trip, booked: b.offer, offers: b.offers }) })
      .then((r) => r.json())
      .then((d: { cars: LotCar[] }) => {
        setCars(d.cars);
        // One decision only: at check-in your booked car is preselected; on arrival the car you pinned is waiting.
        const waiting = (mode === "arrived" && pinned && d.cars.find((c) => c.spot === pinned.spot)) || d.cars.find((c) => c.booked) || d.cars.find((c) => c.fits) || null;
        setSel(waiting);
      });
  }, [trip, b, mode, pinned]);

  const days = Math.max(1, Math.round((+new Date(b.summary.return_at.replace(" ", "T")) - +new Date(b.summary.pickup_at.replace(" ", "T"))) / 864e5));

  const footer =
    mode === "checkin" ? (
      <Btn variant="dark" disabled={!sel} onClick={() => sel && onTake(sel)}>{sel ? <><Pin size={16} /> Pin the {sel.title}</> : "Tap an orange car"}</Btn>
    ) : (
      <Btn disabled={!sel} onClick={() => sel && setPaying(true)}>{sel ? `Take this car · ${sel.spot}` : "Tap an orange car"}</Btn>
    );

  return (
    <>
    <Screen footer={footer}>
      <Header
        title={mode === "checkin" ? "Check-in is open" : "Pick your car"}
        sub={mode === "checkin" ? `Tomorrow 11:00 at ${b.summary.pickup_location}. Your car is selected. Pin it, or tap another orange car.` : `You've landed. ${b.summary.pickup_location}, P2, level B.`}
        step={3}
      />
      {mode === "arrived" && pinned && sel?.spot === pinned.spot && (
        <div className="fade-up mx-5 mb-3 flex gap-2.5 rounded-2xl bg-emerald-50 px-3.5 py-3 text-[14px] leading-snug text-emerald-900">
          <Check size={17} strokeWidth={2.5} className="mt-0.5 shrink-0 text-emerald-600" />
          <span>Your {pinned.title} is waiting in <b>{pinned.spot}</b>. Follow the orange line, or tap another orange car to switch.</span>
        </div>
      )}
      <div>
        {!cars ? (
          <div className="relative h-[330px] overflow-hidden bg-[#141414]" aria-busy="true" aria-label="Loading the parking lot">
            <div className="grid h-full grid-cols-6 grid-rows-[1fr_70px_1fr] gap-2 p-5 opacity-60">
              {Array.from({ length: 12 }).map((_, i) => (
                <div key={i} className={`rounded-md bg-white/10 ${i >= 6 ? "row-start-3" : ""} animate-pulse`} style={{ animationDelay: `${(i % 6) * 90}ms` }} />
              ))}
            </div>
          </div>
        ) : (
          <LotMap cars={cars} selected={sel?.spot} onSelect={setSel} />
        )}
        <div className="mt-2.5 flex items-center justify-center gap-4 text-[12px] text-ink-3">
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-sixt" /> Fits your group</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[#3a3a3a]" /> Too small</span>
          <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-blue-500" /> You</span>
        </div>
      </div>

      {sel && (
        <Card className="sheet mx-4 mt-3" key={sel.spot}>
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[19px] font-black leading-tight">{sel.title}</p>
              <p className="mt-0.5 text-[14px] text-ink-2">Spot {sel.spot} · P2, level B</p>
              <div className="mt-1.5 flex gap-3 text-[12.5px] capitalize text-ink-2">
                <span className="flex items-center gap-1"><Users size={12} />{sel.passengers}</span>
                <span className="flex items-center gap-1"><Briefcase size={12} />{sel.bags}</span>
                <span className="flex items-center gap-1"><Gauge size={12} />{sel.transmission}</span>
                <span className="flex items-center gap-1"><Fuel size={12} />{sel.fuel}%</span>
              </div>
            </div>
            {sel.image && <img onError={(e) => (e.currentTarget.style.display = "none")} src={sel.image} alt="" className="h-14 w-24 object-contain" />}
          </div>
          {sel.why && (
            <p className="mt-3 flex gap-2 rounded-xl bg-sixt/5 p-2.5 text-[13px] leading-snug">
              <Sparkles size={14} className="mt-0.5 shrink-0 text-sixt" /> {sel.why}
            </p>
          )}
          <div className="mt-3 flex items-center justify-between text-[13px]">
            <span className={`font-semibold ${sel.extraPerDay ? "" : "text-emerald-700"}`}>
              {sel.extraPerDay ? `+€${sel.extraPerDay}/day · €${sel.extraPerDay * days} total` : sel.tag === "Free upgrade" ? "Free upgrade" : "Included in your booking"}
            </span>
            <span className="text-ink-3">Deposit €{sel.extraPerDay > 20 ? 800 : 500}</span>
          </div>
        </Card>
      )}
    </Screen>
    {paying && sel && <PaymentSheet b={b} car={sel} days={days} onCancel={() => setPaying(false)} onPaid={() => onTake(sel)} />}
    </>
  );
}

// ---------------------------------------------------------------- Pinned
export function Pinned({ car, onNext }: { car: LotCar; onNext: () => void }) {
  return (
    <Screen footer={<Btn variant="dark" onClick={onNext}>OK</Btn>}>
      <Header title="Pinned" sub="We'll try to keep it for you. Your final pick happens when you land." />
      <div className="px-5">
        <Card className="flex items-center gap-4">
          <svg viewBox="-30 -45 60 90" className="h-24 w-14"><CarTop body={car.body} fill="#ff5f00" glass="#2a1a10" /></svg>
          <div>
            <p className="text-[18px] font-black leading-tight">{car.title}</p>
            <p className="text-[13px] text-ink-3">Spot {car.spot} (expected)</p>
            <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2"><Plane size={12} className="text-sixt" /> We&apos;ll ping you when you land</p>
          </div>
        </Card>
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------- Wallet key + unlock
export function Key({ car, reservationId, recorded, onWalkAround, validFrom, validUntil, inWallet, onAddToWallet }: {
  car: LotCar; reservationId: string; recorded?: boolean; onWalkAround?: () => void;
  validFrom?: string; validUntil?: string; inWallet?: boolean; onAddToWallet?: () => void;
}) {
  const [unlocked, setUnlocked] = useState(!!recorded);
  const [skipped, setSkipped] = useState(false);
  const [adding, setAdding] = useState(false);
  const when = (d?: string) => (d ? `${fmtDate(d)} ${d.slice(11, 16)}` : "");
  function addToWallet() {
    setAdding(true);
    setTimeout(() => { setAdding(false); onAddToWallet?.(); }, 900);
  }
  return (
    <div className="flex h-full flex-col px-5">
      <p className="pt-1 text-[28px] font-bold">{inWallet ? "Wallet" : "Your car key"}</p>
      <div className={`mt-3 overflow-hidden rounded-[20px] bg-sixt text-white shadow-[0_20px_40px_-12px_rgba(255,95,0,.55)] transition duration-700 ${adding ? "scale-95 opacity-60" : "fade-up"}`}>
        <div className="flex items-center justify-between px-4 pt-4">
          <span className="rounded-[4px] bg-white px-1.5 py-0.5 text-[12px] font-black text-sixt">SIXT</span>
          <span className="text-[12px] font-semibold uppercase tracking-wider opacity-80">{inWallet ? "Car key · In Wallet" : "Car key"}</span>
        </div>
        <div className="flex items-end justify-between px-4 pb-4 pt-5">
          <div>
            <p className="text-[24px] font-black leading-none">{car.title}</p>
            <p className="mt-1.5 text-[14px] opacity-90">Spot {car.spot} · P2, level B</p>
          </div>
          <svg viewBox="-24 -42 48 84" className="h-20 w-11 -rotate-12 opacity-95"><CarTop body={car.body} fill="#fff" glass="#3a2418" /></svg>
        </div>
        {validFrom && validUntil && (
          <div className="flex justify-between border-t border-white/20 px-4 py-2 text-[12px]">
            <span className="opacity-75">Valid for your whole stay</span>
            <span className="font-semibold">{when(validFrom)} → {when(validUntil)}</span>
          </div>
        )}
        <div className="flex justify-between bg-black/10 px-4 py-2.5 text-[12px]">
          <span className="opacity-80">Andrei Ionescu</span>
          <span className="font-mono opacity-80">{reservationId}</span>
        </div>
      </div>
      {!inWallet ? (
        <div className="mt-3">
          <button onClick={addToWallet} disabled={adding} className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-black py-3 text-[15px] font-semibold text-white ring-1 ring-white/25 transition active:scale-[.98]">
            {adding ? <Loader2 size={17} className="animate-spin" /> : <WalletCards size={18} />} {adding ? "Adding…" : "Add to Apple Wallet"}
          </button>
          <p className="mt-1.5 text-center text-[12px] text-white/45">Lock and unlock as often as you like until you return the car. Works offline.</p>
        </div>
      ) : (
        <p className="fade-up mt-3 flex items-center justify-center gap-1.5 text-[13px] font-medium text-emerald-300"><Check size={14} /> Added to Wallet. Double-click the side button near the car.</p>
      )}
      <div className="flex flex-1 flex-col items-center justify-center gap-5 pb-10 text-center">
        <button
          onClick={() => setUnlocked((u) => !u)}
          className={`flex h-28 w-28 items-center justify-center rounded-full transition duration-500 ${unlocked ? "scale-110 bg-emerald-500" : "pulse-ring bg-white/10 hover:bg-white/15"}`}
          aria-label={unlocked ? "Lock car" : "Unlock car"}
        >
          {unlocked ? <LockOpen size={44} /> : <Lock size={44} />}
        </button>
        {unlocked ? (
          <div className="fade-up w-full">
            <p className="text-[20px] font-bold">Unlocked</p>
            {inWallet && <p className="text-[12.5px] text-white/45">Tap again to lock. Your key works until the car is back.</p>}
            {recorded || skipped ? (
              <>
                {recorded && <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[13px] font-semibold text-emerald-300"><ShieldCheck size={13} /> Car condition saved</p>}
                <p className="mt-2 text-[14px] leading-snug text-white/60">Enjoy the trip. To return, park in any SIXT spot and walk away. We&apos;ll handle the rest.</p>
              </>
            ) : (
              <div className="mt-4 rounded-2xl bg-white/[.07] p-4 text-left">
                <p className="flex items-center gap-2 text-[16px] font-bold"><Video size={17} className="text-sixt" /> Walk around your car?</p>
                <p className="mt-1 text-[13px] leading-snug text-white/60">Film a 20-second circle around it. Any dent or scratch goes on record before you drive, so it&apos;s never charged to you.</p>
                <div className="mt-3 flex gap-2">
                  <button onClick={onWalkAround} className="flex-1 rounded-xl bg-sixt py-2.5 text-[14px] font-semibold text-white">Film walk-around</button>
                  <button onClick={() => setSkipped(true)} className="rounded-xl px-3 py-2.5 text-[14px] text-white/50 hover:text-white">Skip</button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <>
            <p className="flex items-center gap-2 text-[15px] text-white/80"><Smartphone size={16} /> Hold near the door to unlock</p>
            <p className="flex items-center gap-1 text-[12px] text-white/40"><MapPin size={11} /> {car.spot} is about 40 m ahead on your left</p>
          </>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Walk-around video → condition report
const SIDES: { from: number; to: number; label: string }[] = [
  { from: 0, to: 3, label: "Front" },
  { from: 3, to: 8, label: "Driver side" },
  { from: 8, to: 12, label: "Rear" },
  { from: 12, to: 18, label: "Passenger side" },
  { from: 18, to: 99, label: "Front" },
];

export function WalkAround({ car, reservationId, onDone, onPhase }: { car: LotCar; reservationId: string; onDone: () => void; onPhase?: (recording: boolean) => void }) {
  const [phase, setPhase] = useState<"record" | "upload" | "analyze" | "report">("record");
  useEffect(() => { onPhase?.(phase === "record"); }, [phase, onPhase]);
  const [t, setT] = useState(0);
  const [progress, setProgress] = useState(0);
  const [report, setReport] = useState<ConditionReport | null>(null);
  const reportReq = useRef<Promise<ConditionReport> | null>(null);
  const dent = DEMO_DAMAGES[0];
  const showBox = t >= dent.atSecond - 0.3 && t <= dent.atSecond + 0.5; // brief flash on the dent, under a second
  const side = SIDES.find((x) => t >= x.from && t < x.to)?.label ?? "";
  const seen = new Set(SIDES.filter((x) => t >= x.from + 1).map((x) => x.label));

  function finish() {
    setPhase("upload");
    reportReq.current = fetch("/api/condition", { method: "POST", body: JSON.stringify({ reservationId, car: car.title, spot: car.spot }) }).then((r) => r.json());
    let p = 0;
    const iv = setInterval(() => {
      p += 7;
      setProgress(Math.min(100, p));
      if (p >= 100) {
        clearInterval(iv);
        setPhase("analyze");
        Promise.all([reportReq.current, new Promise((r) => setTimeout(r, 2200))]).then(([rep]) => { setReport(rep as ConditionReport); setPhase("report"); });
      }
    }, 90);
  }

  if (phase === "record")
    return (
      <div className="relative h-full overflow-hidden bg-black text-white">
        {/* video and damage box share one 9:16 frame, so the box stays on the dent however the phone crops it */}
        <div className="absolute left-1/2 top-0 h-full aspect-[9/16] -translate-x-1/2">
          <video src="/walkaround/car-walkaround.mp4" autoPlay muted playsInline onTimeUpdate={(e) => setT(e.currentTarget.currentTime)} onEnded={finish} className="absolute inset-0 h-full w-full" />
          {showBox && (
            <div className="fade-up absolute rounded-lg border-[3px] border-sixt shadow-[0_0_0_9999px_rgba(0,0,0,.25)]" style={{ left: `${dent.box.x * 100}%`, top: `${dent.box.y * 100}%`, width: `${dent.box.w * 100}%`, height: `${dent.box.h * 100}%` }}>
              <span className="absolute -top-8 left-0 whitespace-nowrap rounded-md bg-sixt px-2 py-1 text-[13px] font-bold">Dent detected</span>
            </div>
          )}
        </div>
        {/* recording chrome */}
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent px-5 pb-6 pt-2 text-[13px] font-semibold">
          <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1"><span className="h-2 w-2 animate-pulse rounded-full bg-white" /> REC 0:{String(Math.floor(t)).padStart(2, "0")}</span>
          <span className="rounded-full bg-black/50 px-2.5 py-1">{car.title} · {car.spot}</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-8 pt-10">
          <p className="text-center text-[16px] font-semibold">{showBox ? "Hold still… got it" : `Walk slowly around the car · ${side}`}</p>
          <div className="mt-3 flex justify-center gap-1.5">
            {["Front", "Driver side", "Rear", "Passenger side"].map((l) => (
              <span key={l} title={l} className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[12px] font-semibold transition ${seen.has(l) ? "bg-emerald-500 text-white" : "bg-white/15 text-white/70"}`}>
                {seen.has(l) && <Check size={11} strokeWidth={3} />}{l.replace(" side", "")}
              </span>
            ))}
          </div>
          <button onClick={finish} className="mx-auto mt-4 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white" aria-label="Stop recording">
            <span className="h-5 w-5 rounded-[5px] bg-red-600" />
          </button>
        </div>
      </div>
    );

  if (phase !== "report" || !report)
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 bg-paper px-8 text-center text-ink">
        {phase === "upload" ? (
          <>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink/[.06] text-ink"><Upload size={28} /></span>
            <p className="text-[18px] font-bold">Uploading your video</p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-sixt transition-all" style={{ width: `${progress}%` }} /></div>
            <p className="text-[13px] text-ink-3">22 seconds · {Math.round(4.4 * progress) / 100} of 4.4 MB</p>
          </>
        ) : (
          <>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink/[.06] text-ink"><ScanSearch size={28} className="animate-pulse" /></span>
            <p className="text-[18px] font-bold">Checking every panel</p>
            <div className="w-full space-y-2 text-left text-[14px]">
              {["Front", "Driver side", "Rear", "Passenger side"].map((l, i) => (
                <p key={l} className="fade-up flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,.06)]" style={{ animationDelay: `${i * 0.35}s` }}>
                  {l}
                  {l === "Passenger side" ? <span className="text-[12.5px] font-semibold text-sixt">1 dent</span> : <Check size={15} className="text-emerald-600" />}
                </p>
              ))}
            </div>
          </>
        )}
      </div>
    );

  return (
    <Screen className="bg-paper text-ink" footer={<Btn onClick={onDone}>Start driving</Btn>}>
      <Header title="Dent noted" sub={`${report.car} · spot ${report.spot} · condition saved to your rental`} />
      <div className="space-y-3 px-5">
        {report.damages.map((d) => (
          <Card key={d.id} className="overflow-hidden p-0">
            <div className="relative aspect-[4/3] overflow-hidden bg-black">
              {/* full 9:16 snapshot with the box inside it, shifted so the damage sits in the middle of the 4:3 window */}
              <div className="absolute inset-x-0 top-0 aspect-[9/16]" style={{ transform: `translateY(-${Math.max(0, (d.box.y + d.box.h / 2 - 0.75 / (16 / 9) / 2) * 100)}%)` }}>
                <img src={d.snapshot} alt={`${d.type} on ${d.location}`} className="absolute inset-0 h-full w-full" />
                <div className="absolute rounded-md border-[3px] border-sixt" style={{ left: `${d.box.x * 100}%`, top: `${d.box.y * 100}%`, width: `${d.box.w * 100}%`, height: `${d.box.h * 100}%` }} />
              </div>
              <span className="absolute left-3 top-3 rounded-md bg-sixt px-2 py-1 text-[12px] font-bold uppercase text-white">{d.type} · {d.severity}</span>
              <span className="absolute bottom-3 right-3 rounded-md bg-black/60 px-2 py-1 font-mono text-[12px] text-white">0:{String(d.atSecond).padStart(2, "0")}</span>
            </div>
            <div className="p-4">
              <p className="text-[16px] font-bold">{d.type[0].toUpperCase() + d.type.slice(1)} · {d.location}</p>
              <p className="mt-1 text-[13px] text-ink-2">Saved with a photo and the moment in your video.</p>
            </div>
          </Card>
        ))}
        <div className="flex gap-2.5 rounded-2xl bg-emerald-50 p-3.5 text-[14px] leading-snug text-emerald-900">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-emerald-600" /> {report.responsibility}
        </div>
        <Card className="space-y-2 text-[13px]">
          <div className="flex justify-between"><span className="text-ink-3">Sides covered</span><span className="font-semibold">{report.sidesCovered.length} of 4</span></div>
          <div className="flex justify-between"><span className="text-ink-3">New damage found</span><span className="font-semibold">{report.damages.length}</span></div>
          <div className="flex justify-between"><span className="text-ink-3">Report</span><span className="font-mono">{report.reportId}</span></div>
        </Card>
      </div>
    </Screen>
  );
}

// ---------------------------------------------------------------- Price details (SIXT's own breakdown)
const eur = (n: number) => `€${n.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const totalOf = (t: string) => parseFloat(String(t).replace(/[^0-9.]/g, "")) || 0;

function PriceSheet({ summary, extra, onClose }: { summary: PreparedBooking["summary"]; extra?: { label: string; amount: number }; onClose: () => void }) {
  const groups = (summary.price_breakdown ?? []).filter((g) => g.type !== "TOTAL" && g.lines.length);
  const total = totalOf(summary.total_price) + (extra?.amount ?? 0);
  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/40" onClick={onClose}>
      <div className="sheet max-h-[85%] overflow-y-auto rounded-t-[28px] bg-white px-5 pb-8 pt-3 text-ink" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15" />
        <div className="flex items-center justify-between">
          <p className="text-[18px] font-black uppercase tracking-tight">Price details</p>
          <button onClick={onClose} aria-label="Close" className="rounded-full bg-ink/5 p-1.5 hover:bg-ink/10"><X size={16} /></button>
        </div>
        <p className="mt-0.5 text-[13px] text-ink-3">{summary.pickup_location} · {fmtDate(summary.pickup_at)} → {fmtDate(summary.return_at)}</p>
        <div className="mt-4 space-y-4">
          {groups.length === 0 && <p className="text-[14px] text-ink-2">SIXT didn&apos;t send a line-by-line breakdown for this booking.</p>}
          {groups.map((g) => (
            <div key={g.type + g.title}>
              <p className="mb-1.5 text-[15px] font-semibold">{g.title}</p>
              {g.lines.map((l, i) => (
                <div key={i} className="flex justify-between gap-3 py-0.5 text-[14px]"><span className="text-ink-2">{l.description}</span><span className="shrink-0 font-medium tabular-nums">{eur(l.amount)}</span></div>
              ))}
            </div>
          ))}
          {extra && extra.amount > 0 && (
            <div>
              <p className="mb-1.5 text-[15px] font-semibold">At check-in</p>
              <div className="flex justify-between gap-3 py-0.5 text-[14px]"><span className="text-ink-2">{extra.label}</span><span className="font-medium tabular-nums">{eur(extra.amount)}</span></div>
            </div>
          )}
        </div>
        <div className="mt-4 flex items-baseline justify-between border-t border-ink/10 pt-3">
          <span className="text-[15px] font-bold">Total</span>
          <span className="text-[22px] font-black tabular-nums">{eur(total)}</span>
        </div>
        <div className="mt-3 space-y-1.5 rounded-2xl bg-paper p-3 text-[13px] text-ink-2">
          <p className="flex gap-2"><CreditCard size={14} className="mt-0.5 shrink-0" /> Charged at check-in, when you take the car. Nothing is charged when you book.</p>
          <p className="flex gap-2"><Lock size={14} className="mt-0.5 shrink-0" /> Refundable deposit held on your card at check-in, released after return.</p>
          <p className="flex gap-2"><Clock size={14} className="mt-0.5 shrink-0" /> Free cancellation until 24h before pickup.</p>
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Payment at check-in
function PaymentSheet({ b, car, days, onCancel, onPaid }: { b: PreparedBooking; car: LotCar; days: number; onCancel: () => void; onPaid: () => void }) {
  const [phase, setPhase] = useState<"confirm" | "auth" | "transfer" | "done">("confirm");
  const [shown, setShown] = useState(0);
  const [details, setDetails] = useState(false);
  const extra = car.extraPerDay * days;
  const amount = Math.round((totalOf(b.summary.total_price) + extra) * 100) / 100;
  const deposit = car.extraPerDay > 20 ? 800 : 500;

  function pay() {
    setPhase("auth");
    setTimeout(() => {
      setPhase("transfer");
      const t0 = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - t0) / 1600);
        setShown(Math.round(amount * (1 - Math.pow(1 - k, 3)) * 100) / 100);
        if (k < 1) requestAnimationFrame(tick); else setTimeout(() => setPhase("done"), 250);
      };
      requestAnimationFrame(tick);
    }, 1300);
  }

  return (
    <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/45">
      {details && <PriceSheet summary={b.summary} extra={extra ? { label: `${car.title} instead of your class, ${days} days`, amount: extra } : undefined} onClose={() => setDetails(false)} />}
      <div className="sheet rounded-t-[28px] bg-white px-5 pb-8 pt-3 text-ink">
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-ink/15" />
        {phase === "confirm" && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-[18px] font-black uppercase tracking-tight">Check in &amp; pay</p>
              <button onClick={onCancel} aria-label="Close" className="rounded-full bg-ink/5 p-1.5 hover:bg-ink/10"><X size={16} /></button>
            </div>
            <div className="mt-4 space-y-2 text-[14px]">
              <div className="flex justify-between"><span className="text-ink-2">{car.title} · spot {car.spot}</span><span className="font-medium">{days} days</span></div>
              <div className="flex justify-between"><span className="text-ink-2">Your rental</span><span className="font-medium tabular-nums">{eur(totalOf(b.summary.total_price))}</span></div>
              {extra > 0 && <div className="flex justify-between"><span className="text-ink-2">Upgrade on the lot</span><span className="font-medium tabular-nums">{eur(extra)}</span></div>}
              <div className="flex justify-between border-t border-ink/10 pt-2 text-[16px]"><span className="font-bold">Pay now</span><span className="font-black tabular-nums">{eur(amount)}</span></div>
              <div className="flex justify-between text-[13px]"><span className="text-ink-2">Deposit (held, not charged)</span><span className="tabular-nums text-ink-2">{eur(deposit)}</span></div>
            </div>
            <button onClick={() => setDetails(true)} className="mt-2 flex items-center gap-1 text-[13px] font-semibold text-ink-2 hover:text-ink"><Receipt size={13} /> See price details</button>
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-ink/10 p-3">
              <span className="flex h-9 w-14 items-center justify-center rounded-md bg-gradient-to-br from-[#1a1f71] to-[#2b3a9b] text-[12px] font-black italic text-white">VISA</span>
              <div className="flex-1"><p className="text-[14px] font-semibold">Visa •••• 4417</p><p className="text-[12px] text-ink-3">From your SIXT ID</p></div>
              <Check size={16} className="text-emerald-600" />
            </div>
            <button onClick={pay} className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-black py-4 text-[16px] font-semibold text-white active:scale-[.98]">
              <ScanFace size={18} /> Pay {eur(amount)}
            </button>
          </>
        )}
        {phase === "auth" && (
          <div className="flex flex-col items-center py-8">
            <div className="relative flex h-24 w-24 items-center justify-center">
              <span className="absolute inset-0 animate-ping rounded-3xl border-2 border-sixt/40" />
              <ScanFace size={64} strokeWidth={1.3} className="text-ink" />
            </div>
            <p className="mt-4 text-[16px] font-semibold">Confirm with Face ID</p>
          </div>
        )}
        {phase === "transfer" && (
          <div className="flex flex-col items-center py-6">
            <div className="flex w-full items-center justify-between px-2">
              <span className="flex h-12 w-20 items-center justify-center rounded-lg bg-gradient-to-br from-[#1a1f71] to-[#2b3a9b] text-[13px] font-black italic text-white shadow">VISA</span>
              <div className="relative mx-3 h-1 flex-1 overflow-hidden rounded-full bg-ink/10">
                <span className="pay-flow absolute inset-y-0 w-1/3 rounded-full bg-sixt" />
              </div>
              <span className="flex h-12 w-20 items-center justify-center rounded-lg bg-sixt text-[15px] font-black text-white shadow">SIXT</span>
            </div>
            <p className="mt-6 text-[34px] font-black tabular-nums">{eur(shown)}</p>
            <p className="text-[13px] text-ink-3">Paying SIXT from Visa •••• 4417…</p>
          </div>
        )}
        {phase === "done" && (
          <div className="flex flex-col items-center py-4 text-center">
            <span className="fade-up flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white shadow-[0_8px_24px_-6px_rgba(16,185,129,.6)]"><Check size={32} strokeWidth={3} /></span>
            <p className="mt-3 text-[22px] font-black uppercase">Paid {eur(amount)}</p>
            <p className="mt-1 text-[13px] text-ink-2">Visa •••• 4417 · {eur(deposit)} deposit on hold until you return the car</p>
            <div className="mt-5 w-full"><Btn onClick={onPaid}>Get my key</Btn></div>
          </div>
        )}
      </div>
    </div>
  );
}
