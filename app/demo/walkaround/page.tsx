"use client";
// Walk-around side by side: the scripted demo (left) and the same screens analysed live by the vision model (right).
import { useState } from "react";
import { Play } from "lucide-react";
import { Phone } from "@/components/ui";
import { WalkAround } from "@/components/screens";
import { LiveWalkAround, type LiveStats } from "@/components/walkaround-live";
import type { LotCar } from "@/lib/types";

const CAR: LotCar = { spot: "B4", title: "BMW i4", color: "#1a1a1a", passengers: 5, bags: 4, transmission: "automatic", fits: true, sameClass: false, extraPerDay: 0, fuel: 0.9, body: "sedan" };
const RESERVATION = "DEMO-WALK";

export default function WalkAroundCompare() {
  const [run, setRun] = useState({ id: 0, autoStart: false });
  const [scriptedDark, setScriptedDark] = useState(true);
  const [liveDark, setLiveDark] = useState(true);
  const [stats, setStats] = useState<LiveStats | null>(null);
  const restart = (autoStart: boolean) => { setStats(null); setRun((r) => ({ id: r.id + 1, autoStart })); };

  return (
    <main className="flex min-h-screen flex-col items-center px-4 pt-8">
      <div className="flex flex-wrap items-center justify-center gap-3 text-center">
        <h1 className="text-[22px] font-black uppercase tracking-tight">Walk-around · scripted vs. live</h1>
        <button onClick={() => restart(true)} className="flex items-center gap-1.5 rounded-full bg-sixt px-4 py-2 text-[14px] font-semibold text-white hover:brightness-110"><Play size={14} fill="currentColor" /> Film both at once</button>
      </div>
      <div className="flex flex-wrap items-start justify-center gap-x-10">
        <section className="flex flex-col items-center">
          <Caption title="Scripted" sub="Side label, dent box and report are fixed to the demo clip (lib/condition.ts)" />
          <Phone dark={scriptedDark} onSkip={() => restart(false)} skipLabel="restart">
            <WalkAround key={`s${run.id}`} car={CAR} reservationId={RESERVATION} autoStart={run.autoStart} onPhase={setScriptedDark} onDone={() => restart(false)} onSkip={() => restart(false)} />
          </Phone>
        </section>
        <section className="flex flex-col items-center">
          <Caption title="Live" sub={`Each frame checked by ${stats?.model || "vertex_ai/gemini-4-hydrogen"} on the SIXT LLM gateway`} />
          <Phone dark={liveDark} onSkip={() => restart(false)} skipLabel="restart">
            <LiveWalkAround key={`l${run.id}`} car={CAR} reservationId={RESERVATION} autoStart={run.autoStart} onPhase={setLiveDark} onStats={setStats} onDone={() => restart(false)} onSkip={() => restart(false)} />
          </Phone>
          <LiveStatsLine s={stats} />
        </section>
      </div>
    </main>
  );
}

function Caption({ title, sub }: { title: string; sub: string }) {
  return (
    <div className="mt-6 max-w-[390px] text-center">
      <p className="text-[15px] font-bold">{title}</p>
      <p className="text-[12.5px] text-ink-3">{sub}</p>
    </div>
  );
}

function LiveStatsLine({ s }: { s: LiveStats | null }) {
  if (!s || !s.sent) return <p className="mb-8 h-10 text-[12.5px] text-ink-3">Frames, latency and findings show here while it runs.</p>;
  return (
    <div className="mb-8 max-w-[390px] text-center font-mono text-[12px] text-ink-2">
      <p>{s.done}/{s.sent} frames answered{s.skipped ? ` · ${s.skipped} skipped (busy)` : ""}{s.failed ? ` · ${s.failed} failed` : ""}</p>
      <p>avg {(s.avgMs / 1000).toFixed(1)}s · last {(s.lastMs / 1000).toFixed(1)}s · {s.flagged} damage flags{s.mergeMs ? ` · report ${(s.mergeMs / 1000).toFixed(1)}s` : ""}</p>
      {s.error && <p className="text-sixt">{s.error}</p>}
    </div>
  );
}
