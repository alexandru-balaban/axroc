import Link from "next/link";
import { Mail, Mic, TrendingUp, MessageSquareText, CalendarCheck, MapPin, KeyRound, Play, MousePointerClick, FileX, Shuffle, Store, Sparkles, Bot, ShieldCheck } from "lucide-react";

const STEPS = [
  { icon: Mic, title: "Tell us your trip", text: "“Three days in Italy, skiing, four of us, kids are 5 and 9.” One sentence out loud. The AI fills in airport, dates, people, bags and child seats, and marks what it assumed." },
  { icon: TrendingUp, title: "Offers that fit you", text: "Based on your past SIXT rentals, one upgrade 10–15% up, and “make it 4 days for +€X”. Real SIXT prices, one tap, no list." },
  { icon: CalendarCheck, title: "24h check-in", text: "Like choosing a plane seat: see the cars expected on the lot and pin your favourite." },
  { icon: MapPin, title: "Pick the car you see", text: "On the lot you see the real cars in their real spots, filtered to what fits your group. No “or similar” surprise at the counter." },
  { icon: KeyRound, title: "Key in your wallet", text: "Tap “Take this car”. The key lands in your phone wallet. Walk up, it unlocks. No counter, no paperwork." },
];

const PAINS = [
  { icon: FileX, stat: "40+", label: "decisions before a booking exists on sixt.com today: 5 screens, about 20 form fields, 17 add-on toggles." },
  { icon: Shuffle, stat: "“or similar”", label: "You book a category, not a car. What's actually waiting is a surprise you find out at the counter." },
  { icon: Store, stat: "1 counter", label: "Queue, ID check, contract, deposit, the upsell again, then go look for the car." },
];

const IDEAS = [
  { icon: Mic, title: "Talk, don't fill in forms", text: "One spoken sentence replaces five screens. The AI fills the rest from what you said, or from your travel emails if you prefer." },
  { icon: MapPin, title: "Rent the car, not the category", text: "Booking reserves a size that fits your group. You choose the exact car when you can actually see it." },
  { icon: KeyRound, title: "Zero-step handover", text: "Identity, contract and payment happen before you arrive. Picking the car is the checkout." },
  { icon: Bot, title: "AI-native, not a chatbot", text: "An agent runs SIXT's full 10-step booking over the SIXT MCP server. The customer only says yes." },
];

function Buttons({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex flex-wrap gap-3">
      <Link href="/demo" className="inline-flex items-center gap-2 rounded-xl bg-sixt px-6 py-3.5 font-semibold text-white transition hover:bg-sixt-dark">
        <MousePointerClick size={18} /> Try demo
      </Link>
      <a href="/pitch" className={`inline-flex items-center gap-2 rounded-xl px-6 py-3.5 font-semibold transition ${dark ? "bg-white text-ink hover:bg-white/90" : "bg-ink text-white hover:bg-black"}`}>
        <Play size={18} /> Watch pitch
      </a>
    </div>
  );
}

export default function Landing() {
  return (
    <main className="bg-paper">
      {/* Hero: the product itself */}
      <section className="bg-ink text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-14 lg:grid-cols-[1.1fr_1fr] lg:py-20">
          <div>
            <div className="flex items-center gap-3">
              <span className="rounded bg-sixt px-2 py-1 text-sm font-black">SIXT</span>
              <span className="text-sm text-white/50">hackaTUM 2026 · Burn the funnel</span>
            </div>
            <h1 className="mt-8 text-5xl font-black uppercase leading-[0.95] tracking-tight sm:text-6xl">
              Just say where you&apos;re going.
              <span className="block text-sixt">Rent the car you see.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-white/70">
              No forms, no “or similar”, no counter. Describe your trip in one sentence, we book the right size, and on the lot you pick your exact car. The key is already in your phone.
            </p>
            <div className="mt-8"><Buttons dark /></div>
            <p className="mt-4 text-sm text-white/40">The phone is live. Try it right here.</p>
          </div>
          <div className="flex justify-center">
            <div className="h-[736px] w-[338px] overflow-hidden">
              <iframe
                src="/demo"
                title="Live product demo"
                className="h-[920px] w-[422px] origin-top-left scale-[0.8] rounded-[40px]"
                style={{ background: "transparent" }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Problem */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-sm font-semibold uppercase tracking-wide text-sixt">The problem</p>
        <h2 className="mt-2 max-w-2xl text-4xl font-black uppercase leading-tight tracking-tight">Renting a car is still a funnel, and it ends at a counter.</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {PAINS.map((p) => (
            <div key={p.stat} className="rounded-2xl bg-white p-6 shadow-sm">
              <p.icon size={22} className="text-sixt" />
              <p className="mt-4 text-3xl font-black">{p.stat}</p>
              <p className="mt-2 text-ink/70">{p.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <p className="text-sm font-semibold uppercase tracking-wide text-sixt">How it works</p>
          <h2 className="mt-2 text-4xl font-black uppercase leading-tight tracking-tight">Five moments. Zero forms.</h2>
          <ol className="mt-10 grid gap-4 md:grid-cols-5">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl bg-paper p-5">
                <div className="flex items-center justify-between">
                  <s.icon size={22} className="text-sixt" />
                  <span className="text-sm font-black text-ink/20">0{i + 1}</span>
                </div>
                <p className="mt-4 font-bold">{s.title}</p>
                <p className="mt-2 text-sm text-ink/70">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Main ideas */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <p className="text-sm font-semibold uppercase tracking-wide text-sixt">The main ideas</p>
        <h2 className="mt-2 text-4xl font-black uppercase leading-tight tracking-tight">What changes</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {IDEAS.map((d) => (
            <div key={d.title} className="flex gap-4 rounded-2xl bg-white p-6 shadow-sm">
              <d.icon size={24} className="shrink-0 text-sixt" />
              <div>
                <p className="text-lg font-bold">{d.title}</p>
                <p className="mt-1 text-ink/70">{d.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Under the hood */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-6 py-20 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wide text-sixt">Under the hood</p>
            <h2 className="mt-2 text-4xl font-black uppercase leading-tight tracking-tight">Real bookings on SIXT</h2>
            <p className="mt-4 text-ink/70">
              Every booking in the demo is a real test reservation on SIXT&apos;s stage system, made by an agent through the SIXT MCP server. Pay on arrival, nothing is charged.
            </p>
          </div>
          <div className="grid gap-3 text-sm">
            <div className="flex gap-3 rounded-xl bg-paper p-4"><Sparkles size={18} className="shrink-0 text-sixt" /><p><b>AI:</b> speech → trip, upgrade picked from your past rentals, extra-day offer, extras and one protection pick with a reason, why each car fits your group.</p></div>
            <div className="flex gap-3 rounded-xl bg-paper p-4"><Bot size={18} className="shrink-0 text-sixt" /><p><b>Agent:</b> location → offers → booking → mileage → protection → extras → driver → summary → confirm.</p></div>
            <div className="flex gap-3 rounded-xl bg-paper p-4"><ShieldCheck size={18} className="shrink-0 text-sixt" /><p><b>Mocked for the demo:</b> rental history, Gmail inbox, live lot data, SIXT ID and the phone key.</p></div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-ink text-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-6 py-16 md:flex-row md:items-center md:justify-between">
          <h2 className="text-3xl font-black uppercase leading-tight tracking-tight">No funnel. Just your car.</h2>
          <Buttons dark />
        </div>
      </section>
    </main>
  );
}
