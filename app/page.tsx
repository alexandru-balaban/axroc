import Link from "next/link";
import { Mic, Paperclip, FileText, History, KeyRound, Lock, Receipt, CreditCard, CalendarPlus, ShieldCheck, Sparkles, Bot, FlaskConical, ChevronRight, ChevronDown, ScanSearch } from "lucide-react";
import { Reveal } from "@/components/reveal";

// Apple-style product page: calm type, lots of air, one idea per section.
const APPLE = { fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", var(--font-geist-sans), "Helvetica Neue", Arial, sans-serif' };

function Cta({ dark = false, center = true }: { dark?: boolean; center?: boolean }) {
  return (
    <div className={`flex flex-wrap items-center gap-x-8 gap-y-3 text-[17px] ${center ? "justify-center" : ""}`}>
      <Link href="/demo" className="rounded-full bg-sixt px-6 py-3 font-medium text-white transition hover:bg-sixt-dark">Try the demo</Link>
      <a href="/pitch" className={`group inline-flex items-center gap-0.5 font-medium ${dark ? "text-[#ff8a45]" : "text-sixt-dark"}`}>
        Watch the pitch <ChevronRight size={18} className="transition group-hover:translate-x-0.5" />
      </a>
    </div>
  );
}

function Eyebrow({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return <p className={`text-[17px] font-semibold ${dark ? "text-[#ff8a45]" : "text-sixt"}`}>{children}</p>;
}

/* ------------------------------------------------------------------ small product visuals */
function TalkVisual() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[32px] bg-white p-7 shadow-[0_30px_80px_-30px_rgba(0,0,0,.25)]">
      <div className="flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-sixt text-white shadow-[0_0_0_8px_rgba(255,95,0,.12)]"><Mic size={22} /></span>
        <span className="flex h-6 items-end gap-1">{[40, 80, 55, 100, 65, 85, 45, 70, 35].map((h, i) => <i key={i} className="w-1 rounded-full bg-sixt/80" style={{ height: `${h}%` }} />)}</span>
      </div>
      <p className="mt-5 text-[19px] leading-snug text-[#1d1d1f]">“We land in Munich Friday morning. Me, my wife and our little one, she&apos;s three. Skiing in Garmisch, back Sunday.”</p>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-black/5 pt-5 text-[13px]">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1.5"><FileText size={13} className="text-sixt" /> LH1234-eticket.pdf</span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f5f5f7] px-3 py-1.5"><Paperclip size={13} className="text-sixt" /> hotel-booking.png</span>
      </div>
    </div>
  );
}

function SuggestVisual() {
  return (
    <div className="mx-auto w-full max-w-[420px] space-y-3">
      <div className="rounded-[28px] bg-white p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,.25)]">
        <p className="text-[12px] font-semibold uppercase tracking-wider text-sixt">Your size, reserved</p>
        <p className="mt-1 text-[22px] font-semibold tracking-tight text-[#1d1d1f]">5 seats · 4 bags</p>
        <p className="text-[14px] text-[#6e6e73]">Automatic · e.g. Citroën C5 Aircross</p>
      </div>
      <div className="rounded-[28px] bg-white p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,.25)]">
        <div className="flex gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sixt/10 text-sixt"><History size={17} /></span>
          <div>
            <p className="font-semibold text-[#1d1d1f]">We remember what you like</p>
            <p className="mt-1 text-[14px] leading-snug text-[#6e6e73]">You went for an SUV on 2 of your last 3 trips. The BMW iX1 feels like that, with an automatic for the mountain roads.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function LotVisual() {
  const spots = ["A1", "A2", "A3", "A4", "B1", "B2", "B3", "B4"];
  const fits = new Set(["A2", "B3", "B4"]);
  return (
    <div className="mx-auto w-full max-w-[460px] rounded-[32px] bg-[#1d1d1f] p-6 shadow-[0_30px_80px_-30px_rgba(0,0,0,.5)]">
      <div className="grid grid-cols-4 gap-3">
        {spots.map((s) => (
          <div key={s} className={`relative flex aspect-[3/4] items-end justify-center rounded-2xl border pb-2 text-[11px] font-medium ${s === "B3" ? "border-sixt bg-sixt/15 text-white" : fits.has(s) ? "border-white/25 text-white/70" : "border-white/10 text-white/25"}`}>
            <span className={`absolute left-1/2 top-[18%] h-[52%] w-[46%] -translate-x-1/2 rounded-[10px] ${s === "B3" ? "bg-white" : fits.has(s) ? "bg-white/45" : "bg-white/10"}`} />
            {s}
          </div>
        ))}
      </div>
      <p className="mt-5 text-center text-[14px] text-white/60"><span className="font-semibold text-white">BMW i4 in B3</span> · fits all four bags and the child seat</p>
    </div>
  );
}

function KeyVisual() {
  return (
    <div className="mx-auto w-full max-w-[400px]">
      <div className="overflow-hidden rounded-[26px] bg-sixt text-white shadow-[0_40px_80px_-24px_rgba(255,95,0,.55)]">
        <div className="flex items-center justify-between px-6 pt-5">
          <span className="rounded-[5px] bg-white px-2 py-0.5 text-[13px] font-black text-sixt">SIXT</span>
          <span className="text-[12px] font-semibold uppercase tracking-wider opacity-80">Car key</span>
        </div>
        <div className="px-6 pb-6 pt-8">
          <p className="text-[30px] font-semibold tracking-tight">BMW i4</p>
          <p className="mt-1 text-[15px] opacity-90">Spot B14 · valid Fri 4 – Sun 6 Dec</p>
        </div>
        <div className="flex justify-between bg-black/10 px-6 py-3 text-[13px] opacity-90"><span>Andrei Ionescu</span><span className="font-mono">9701428330</span></div>
      </div>
      <div className="mt-6 flex justify-center gap-4">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1d1d1f] text-white"><Lock size={24} /></span>
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500 text-white"><KeyRound size={24} /></span>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ page */
const CHAPTERS = [
  { id: "talk", eyebrow: "Book", title: <>Talk.<br />Don&apos;t type.</>, text: "Tell us about your trip the way you'd tell a friend. Add a ticket or a booking confirmation if you like. Airport, dates, people, bags and child seats are filled in for you, and every guess is marked so you can fix it in one tap.", visual: <TalkVisual />, bg: "bg-[#f5f5f7]" },
  { id: "suggest", eyebrow: "Suggestions", title: <>Thoughtful.<br />Never pushy.</>, text: "We reserve the size that fits your group. If you usually drive something you'd like better, or an extra day would make the trip easier, we mention it once, quietly, with the reason and the real price.", visual: <SuggestVisual />, bg: "bg-white" },
  { id: "lot", eyebrow: "Pick up", title: <>Rent the car.<br />Not the category.</>, text: "No more “or similar”. 24 hours before pickup you check in like on a flight, and on the lot you see the real cars in their real spots, filtered to the ones that fit. Pick the one you like.", visual: <LotVisual />, bg: "bg-[#f5f5f7]" },
];

const EXTRAS = [
  { icon: Receipt, title: "Every euro, up front", text: "Price details before you book. No surprises at the desk." },
  { icon: CreditCard, title: "Pay at check-in", text: "Nothing charged when you book. Free cancellation until 24h before." },
  { icon: CalendarPlus, title: "One more day?", text: "Extend with one tap, priced for the whole day, everything included." },
  { icon: ShieldCheck, title: "Protection that fits", text: "One recommendation for your roads, with the reason, not a quiz." },
];

export default function Landing() {
  return (
    <main style={APPLE} className="bg-white text-[#1d1d1f] antialiased">
      {/* nav */}
      <nav className="sticky top-0 z-50 border-b border-black/5 bg-white/75 backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-12 max-w-5xl items-center justify-between px-6 text-[13px]">
          <span className="flex items-center gap-2 font-semibold tracking-wide"><span className="rounded-[4px] bg-sixt px-1.5 py-0.5 text-[11px] font-black text-white">SIXT</span> AXROC</span>
          <div className="hidden gap-7 text-[#1d1d1f]/80 sm:flex">
            <a href="#talk" className="hover:text-[#1d1d1f]">Book</a>
            <a href="#lot" className="hover:text-[#1d1d1f]">Pick up</a>
            <a href="#walk" className="hover:text-[#1d1d1f]">Walk-around</a>
            <a href="#key" className="hover:text-[#1d1d1f]">Key</a>
            <a href="#how" className="hover:text-[#1d1d1f]">How it works</a>
          </div>
          <Link href="/demo" className="rounded-full bg-sixt px-3 py-1 text-[12px] font-medium text-white hover:bg-sixt-dark">Try it</Link>
        </div>
      </nav>

      {/* hero: copy left, the whole live phone right (fits one screen on a laptop) */}
      <section className="relative overflow-hidden bg-white">
        <div className="pointer-events-none absolute right-[-10%] top-1/2 h-[720px] w-[720px] -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,95,0,.14),rgba(255,95,0,0))]" />
        <div className="relative mx-auto grid min-h-[calc(100svh-48px)] max-w-6xl items-center gap-12 px-6 py-14 lg:grid-cols-[1.15fr_1fr] lg:py-8">
          <Reveal className="text-center lg:text-left">
            <p className="text-[19px] font-semibold text-sixt sm:text-[21px]">SIXT, reimagined</p>
            <h1 className="mt-3 text-[48px] font-semibold leading-[1.04] tracking-[-0.03em] sm:text-[76px]">Just say where<br />you&apos;re going.</h1>
            <p className="mx-auto mt-6 max-w-xl text-[19px] leading-relaxed text-[#6e6e73] sm:text-[22px] lg:mx-0">Tell us your trip. We book the right car, you pick it on the lot, and the key is already in your phone.</p>
            <div className="mt-9 [&>div]:justify-center lg:[&>div]:justify-start"><Cta center={false} /></div>
          </Reveal>
          <Reveal delay={200} className="flex flex-col items-center">
            {/* the demo page centres an 820px phone in the iframe; crop to just the phone and scale it */}
            <div className="relative overflow-hidden rounded-[40px] shadow-[0_50px_100px_-30px_rgba(0,0,0,.35)]" style={{ width: 390 * 0.74, height: 820 * 0.74 }}>
              <iframe src="/demo" title="Live product demo" className="absolute left-0 top-0 h-[920px] w-[422px] origin-top-left"
                style={{ background: "transparent", transform: "scale(0.74) translate(-16px, -50px)" }} />
            </div>
            <p className="mt-5 text-[14px] text-[#86868b]">The live demo. Go ahead, tap it.</p>
          </Reveal>
        </div>
        <a href="#statement" aria-label="Scroll down for details"
          className="group absolute bottom-5 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-[12px] font-medium text-[#86868b] transition hover:text-[#1d1d1f] lg:flex">
          Scroll for details
          <span className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white/80 shadow-sm backdrop-blur motion-safe:animate-[nudge_1.8s_ease-in-out_infinite] group-hover:border-sixt group-hover:text-sixt">
            <ChevronDown size={18} />
          </span>
        </a>
      </section>

      {/* statement */}
      <section id="statement" className="scroll-mt-12 bg-black py-28 text-center text-white sm:py-36">
        <Reveal>
          <Eyebrow dark>Today</Eyebrow>
          <h2 className="mx-auto mt-3 max-w-5xl px-6 text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-[64px]">40 decisions to rent a car.<br /><span className="text-[#86868b]">We made it one sentence.</span></h2>
        </Reveal>
        <div className="mx-auto mt-20 grid max-w-4xl gap-12 px-6 sm:grid-cols-3">
          {[["5 → 1", "screens before you have a booking"], ["“or similar”", "becomes the exact car you choose"], ["0", "counters, queues or paper contracts"]].map(([n, l], i) => (
            <Reveal key={n} delay={i * 120}>
              <p className="text-[44px] font-semibold tracking-tight text-[#ff8a45]">{n}</p>
              <p className="mt-2 text-[17px] text-[#a1a1a6]">{l}</p>
            </Reveal>
          ))}
        </div>
      </section>

      {/* chapters */}
      {CHAPTERS.map((c, i) => (
        <section key={c.id} id={c.id} className={`${c.bg} scroll-mt-12 py-24 sm:py-32`}>
          <div className={`mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
            <Reveal>
              <Eyebrow>{c.eyebrow}</Eyebrow>
              <h2 className="mt-3 text-[44px] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[64px]">{c.title}</h2>
              <p className="mt-6 max-w-lg text-[19px] leading-relaxed text-[#6e6e73]">{c.text}</p>
            </Reveal>
            <Reveal delay={150}>{c.visual}</Reveal>
          </div>
        </section>
      ))}

      {/* walk-around (dark, video) */}
      <section id="walk" className="scroll-mt-12 bg-black py-24 text-center text-white sm:py-32">
        <Reveal>
          <Eyebrow dark>Walk-around</Eyebrow>
          <h2 className="mx-auto mt-3 max-w-5xl px-6 text-[44px] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[64px]">Circle your car.<br />Every scratch on record.</h2>
          <p className="mx-auto mt-6 max-w-2xl px-6 text-[19px] leading-relaxed text-[#a1a1a6]">Film one lap around the car before you drive off. Dents that were already there are found, time-stamped and saved, so they&apos;re never charged to you.</p>
        </Reveal>
        <Reveal delay={150} className="mx-auto mt-14 max-w-4xl px-6">
          <div className="relative overflow-hidden rounded-[28px] bg-[#111]">
            <video src="/walkaround/car-walkaround.mp4" autoPlay muted loop playsInline className="aspect-video w-full object-cover" />
            <span className="absolute left-5 top-5 inline-flex items-center gap-2 rounded-full bg-black/60 px-3.5 py-1.5 text-[13px] font-medium backdrop-blur"><ScanSearch size={15} className="text-[#ff8a45]" /> Dent detected · rear bumper · already on record</span>
          </div>
        </Reveal>
      </section>

      {/* key */}
      <section id="key" className="scroll-mt-12 bg-[#f5f5f7] py-24 sm:py-32">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-6 lg:grid-cols-2">
          <Reveal className="lg:order-2">
            <Eyebrow>Key</Eyebrow>
            <h2 className="mt-3 text-[44px] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[64px]">Your key.<br />In your Wallet.</h2>
            <p className="mt-6 max-w-lg text-[19px] leading-relaxed text-[#6e6e73]">Add it to Apple Wallet and it works for the whole trip. Walk up, unlock, lock it again from your phone. To return, park in any SIXT spot and walk away.</p>
          </Reveal>
          <Reveal delay={150}><KeyVisual /></Reveal>
        </div>
      </section>

      {/* bento */}
      <section className="bg-white py-24 sm:py-32">
        <Reveal className="text-center">
          <h2 className="mx-auto max-w-3xl px-6 text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-[56px]">The small things, done right.</h2>
        </Reveal>
        <div className="mx-auto mt-14 grid max-w-5xl gap-5 px-6 sm:grid-cols-2">
          {EXTRAS.map((e, i) => (
            <Reveal key={e.title} delay={i * 80}>
              <div className="h-full rounded-[28px] bg-[#f5f5f7] p-9">
                <e.icon size={30} className="text-sixt" strokeWidth={1.8} />
                <p className="mt-6 text-[24px] font-semibold tracking-tight">{e.title}</p>
                <p className="mt-2 text-[17px] leading-relaxed text-[#6e6e73]">{e.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* how it works */}
      <section id="how" className="scroll-mt-12 bg-[#f5f5f7] py-24 sm:py-32">
        <Reveal className="text-center">
          <Eyebrow>Under the hood</Eyebrow>
          <h2 className="mx-auto mt-3 max-w-3xl px-6 text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] sm:text-[56px]">Real bookings.<br />Real SIXT.</h2>
          <p className="mx-auto mt-6 max-w-2xl px-6 text-[19px] leading-relaxed text-[#6e6e73]">Every booking in the demo is a real test reservation on SIXT&apos;s stage system, made by an agent through the SIXT MCP server. Nothing is charged.</p>
        </Reveal>
        <div className="mx-auto mt-14 grid max-w-5xl gap-5 px-6 md:grid-cols-3">
          {[
            { icon: Sparkles, t: "AI", d: "Speech and attachments become a trip. Suggestions from your past rentals. One protection pick with a reason. Why each car on the lot fits your group." },
            { icon: Bot, t: "Agent", d: "Location, offers, booking, mileage, protection, extras, driver, summary, confirm: SIXT's full 10-step flow, you only say yes." },
            { icon: FlaskConical, t: "Mocked for the demo", d: "Rental history, live lot data, SIXT ID, payment, the Wallet key and the damage check." },
          ].map((x, i) => (
            <Reveal key={x.t} delay={i * 100}>
              <div className="h-full rounded-[28px] bg-white p-8">
                <x.icon size={26} className="text-sixt" strokeWidth={1.8} />
                <p className="mt-5 text-[21px] font-semibold tracking-tight">{x.t}</p>
                <p className="mt-2 text-[16px] leading-relaxed text-[#6e6e73]">{x.d}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      {/* final CTA */}
      <section className="bg-white py-28 text-center sm:py-36">
        <Reveal>
          <h2 className="mx-auto max-w-3xl px-6 text-[48px] font-semibold leading-[1.05] tracking-[-0.025em] sm:text-[72px]">No funnel.<br /><span className="text-sixt">Just your car.</span></h2>
          <div className="mt-10"><Cta /></div>
        </Reveal>
      </section>

      <footer className="border-t border-black/5 bg-[#f5f5f7]">
        <div className="mx-auto max-w-5xl px-6 py-6 text-[12px] leading-relaxed text-[#86868b]">
          <p>Team AXROC · hackaTUM 2026 · SIXT challenge “Burn the funnel”.</p>
          <p>A concept and working demo. Bookings are test reservations on SIXT&apos;s stage system; some parts are mocked as noted above.</p>
        </div>
      </footer>
    </main>
  );
}
