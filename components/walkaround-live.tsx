"use client";
// Walk-around, live version: same screens as WalkAround in screens.tsx, but nothing is scripted.
// While the clip plays, about one frame per second is sent to /api/condition/frame (vision model on the SIXT LLM gateway).
// The side label, the side chips and the damage boxes come from those answers; /api/condition/live merges them into the report.
import { useEffect, useRef, useState } from "react";
import { Check, Loader2, ScanSearch } from "lucide-react";
import { WalkAroundIntro, ConditionReportView } from "./screens";
import { SIDE_LABEL, SIDE_ORDER, type Candidate, type ConditionReport, type FrameDamage, type FrameResult, type Side } from "@/lib/condition";
import type { LotCar } from "@/lib/types";

const SAMPLE_EVERY = 0.7; // seconds of video between frames sent. The model catches a given dent in roughly every second frame, so more frames = fewer misses.
const MAX_IN_FLIGHT = 6; // browsers open ~6 connections per host; beyond that a frame is skipped rather than queued, so results stay current
const MIN_CONFIDENCE = 0.5;
const FRAME_W = 432, FRAME_H = 768; // the clip is 9:16

type LiveFrame = FrameResult & { t: number; image: string };
type Flash = { image: string; t: number; d: FrameDamage };
export type LiveStats = { sent: number; done: number; failed: number; skipped: number; avgMs: number; lastMs: number; flagged: number; model: string; mergeMs?: number; error?: string };

export function LiveWalkAround({ car, reservationId, onDone, onSkip, onPhase, onStats, autoStart }: {
  car: LotCar; reservationId: string; onDone: () => void; onSkip: () => void; onPhase?: (dark: boolean) => void; onStats?: (s: LiveStats) => void; autoStart?: boolean;
}) {
  const [phase, setPhase] = useState<"intro" | "record" | "finish" | "analyze" | "report">(autoStart ? "record" : "intro");
  useEffect(() => { onPhase?.(phase === "intro" || phase === "record"); }, [phase, onPhase]);
  const [t, setT] = useState(0);
  const [frames, setFrames] = useState<LiveFrame[]>([]);
  const [sent, setSent] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [flash, setFlash] = useState<Flash | null>(null);
  const [report, setReport] = useState<(ConditionReport & { model?: string; mergeMs?: number }) | null>(null);

  const framesRef = useRef<LiveFrame[]>([]);
  const pending = useRef<Promise<void>[]>([]);
  const inFlight = useRef(0);
  const nextAt = useRef(0.3);
  const canvas = useRef<HTMLCanvasElement | null>(null);
  const flashed = useRef(new Set<string>());
  const flashTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const finished = useRef(false);
  const duration = useRef(0);

  useEffect(() => () => clearTimeout(flashTimer.current), []);

  // Stats for the comparison page, outside the phone
  useEffect(() => {
    const ok = frames.filter((f) => !f.error);
    onStats?.({
      sent, done: frames.length, failed: frames.length - ok.length, skipped,
      avgMs: ok.length ? Math.round(ok.reduce((s, f) => s + f.ms, 0) / ok.length) : 0,
      lastMs: ok.at(-1)?.ms ?? 0,
      flagged: frames.reduce((n, f) => n + f.damages.filter((d) => d.confidence >= MIN_CONFIDENCE).length, 0),
      model: frames.find((f) => f.model)?.model ?? report?.model ?? "",
      mergeMs: report?.mergeMs,
      error: frames.find((f) => f.error)?.error,
    });
  }, [frames, sent, skipped, report, onStats]);

  function capture(v: HTMLVideoElement) {
    if (inFlight.current >= MAX_IN_FLIGHT) return setSkipped((n) => n + 1);
    const c = (canvas.current ??= document.createElement("canvas"));
    c.width = FRAME_W; c.height = FRAME_H;
    c.getContext("2d")!.drawImage(v, 0, 0, FRAME_W, FRAME_H);
    const image = c.toDataURL("image/jpeg", 0.72);
    const at = v.currentTime;
    inFlight.current++;
    setSent((n) => n + 1);
    const p = fetch("/api/condition/frame", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ image }) })
      .then((r) => r.json() as Promise<FrameResult>)
      .catch((e): FrameResult => ({ side: "none", damages: [], ms: 0, model: "", error: String(e) }))
      .then((res) => {
        inFlight.current--;
        const f: LiveFrame = { ...res, damages: res.damages ?? [], t: at, image };
        framesRef.current = [...framesRef.current, f].sort((a, b) => a.t - b.t);
        setFrames(framesRef.current);
        // Show each new damage once, on the frame it was found in (the answer arrives a few seconds after that frame)
        const d = f.damages.filter((x) => x.confidence >= MIN_CONFIDENCE).sort((a, b) => b.confidence - a.confidence)[0];
        const key = d && `${d.type}|${d.part.toLowerCase()}`;
        if (d && !flashed.current.has(key) && !finished.current) {
          flashed.current.add(key);
          setFlash({ image, t: at, d });
          clearTimeout(flashTimer.current);
          flashTimer.current = setTimeout(() => setFlash(null), 1800);
        }
      });
    pending.current.push(p);
  }

  async function finish() {
    if (finished.current) return;
    finished.current = true;
    setFlash(null);
    setPhase("finish");
    await Promise.all(pending.current);
    setPhase("analyze");
    const all = framesRef.current;
    const sidesCovered = SIDE_ORDER.filter((s) => all.some((f) => f.side === s));
    const candidates: Candidate[] = all.flatMap((f) => f.damages.filter((d) => d.confidence >= MIN_CONFIDENCE).map((d) => ({ ...d, t: f.t, side: f.side, image: f.image })));
    const [rep] = await Promise.all([
      fetch("/api/condition/live", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reservationId, car: car.title, spot: car.spot, durationSec: duration.current, sidesCovered, candidates }) })
        .then((r) => r.json() as Promise<ConditionReport>)
        .catch((): ConditionReport => ({ reportId: "—", reservationId, car: car.title, spot: car.spot, recordedAt: new Date().toISOString(), durationSec: duration.current, sidesCovered: sidesCovered.map((s) => SIDE_LABEL[s]), damages: [], responsibility: "The report couldn't be saved. Please try again." })),
      new Promise((r) => setTimeout(r, 1400)),
    ]);
    setReport(rep);
    setTimeout(() => setPhase("report"), 1600); // let the panel list show its result first
  }

  if (phase === "intro") return <WalkAroundIntro car={car} onStart={() => setPhase("record")} onSkip={onSkip} />;

  const seen = new Set(frames.map((f) => f.side));
  const latest = [...frames].reverse().find((f) => f.side !== "none");

  if (phase === "record")
    return (
      <div className="relative h-full overflow-hidden bg-black text-white">
        <div className="absolute left-1/2 top-0 h-full aspect-[9/16] -translate-x-1/2">
          <video
            src="/walkaround/car-walkaround.mp4" autoPlay muted playsInline className="absolute inset-0 h-full w-full"
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              setT(v.currentTime);
              duration.current = v.currentTime;
              if (v.currentTime >= nextAt.current && !v.paused) { nextAt.current = v.currentTime + SAMPLE_EVERY; capture(v); }
            }}
            onEnded={finish}
          />
          {/* the frame the damage was found in, held briefly with the model's box on it */}
          {flash && (
            <div className="fade-up absolute inset-0">
              <img src={flash.image} alt="" className="absolute inset-0 h-full w-full" />
              <div className="absolute rounded-lg border-[3px] border-sixt shadow-[0_0_0_9999px_rgba(0,0,0,.25)]" style={{ left: `${flash.d.box.x * 100}%`, top: `${flash.d.box.y * 100}%`, width: `${flash.d.box.w * 100}%`, height: `${flash.d.box.h * 100}%` }}>
                <span className="absolute -top-8 left-0 whitespace-nowrap rounded-md bg-sixt px-2 py-1 text-[13px] font-bold">{flash.d.type[0].toUpperCase() + flash.d.type.slice(1)} detected</span>
              </div>
              <span className="absolute bottom-44 right-4 rounded-md bg-black/60 px-2 py-1 font-mono text-[12px]">0:{String(Math.floor(flash.t)).padStart(2, "0")}</span>
            </div>
          )}
        </div>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/60 to-transparent px-5 pb-6 pt-2 text-[13px] font-semibold">
          <span className="flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1"><span className="h-2 w-2 animate-pulse rounded-full bg-white" /> REC 0:{String(Math.floor(t)).padStart(2, "0")}</span>
          <span className="rounded-full bg-black/50 px-2.5 py-1">{car.title} · {car.spot}</span>
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-8 pt-10">
          <p className="text-center text-[16px] font-semibold">{flash ? "Hold still… got it" : latest ? `Walk slowly around the car · ${SIDE_LABEL[latest.side as Side]}` : "Walk slowly around the car"}</p>
          <div className="mt-3 flex justify-center gap-1.5">
            {SIDE_ORDER.map((s) => (
              <span key={s} title={SIDE_LABEL[s]} className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-1 text-[12px] font-semibold transition ${seen.has(s) ? "bg-emerald-500 text-white" : "bg-white/15 text-white/70"}`}>
                {seen.has(s) && <Check size={11} strokeWidth={3} />}{SIDE_LABEL[s].replace(" side", "")}
              </span>
            ))}
          </div>
          <button onClick={finish} className="mx-auto mt-4 flex h-14 w-14 items-center justify-center rounded-full border-4 border-white" aria-label="Stop recording">
            <span className="h-5 w-5 rounded-[5px] bg-red-600" />
          </button>
        </div>
      </div>
    );

  if (phase !== "report" || !report) {
    const perSide = (s: Side) => report?.damages.filter((d) => d.side === s) ?? [];
    return (
      <div className="flex h-full flex-col items-center justify-center gap-5 bg-paper px-8 text-center text-ink">
        {phase === "finish" ? (
          <>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink/[.06] text-ink"><ScanSearch size={28} /></span>
            <p className="text-[18px] font-bold">Checking the last frames</p>
            <div className="h-2 w-full overflow-hidden rounded-full bg-ink/10"><div className="h-full rounded-full bg-sixt transition-all" style={{ width: `${sent ? (frames.length / sent) * 100 : 100}%` }} /></div>
            <p className="text-[13px] text-ink-3">{frames.length} of {sent} frames checked</p>
          </>
        ) : (
          <>
            <span className="flex h-16 w-16 items-center justify-center rounded-full bg-ink/[.06] text-ink"><ScanSearch size={28} className="animate-pulse" /></span>
            <p className="text-[18px] font-bold">Checking every panel</p>
            <div className="w-full space-y-2 text-left text-[14px]">
              {SIDE_ORDER.map((s, i) => {
                const found = perSide(s);
                return (
                  <p key={s} className="fade-up flex items-center justify-between rounded-xl bg-white px-3 py-2 shadow-[0_1px_3px_rgba(0,0,0,.06)]" style={{ animationDelay: `${i * 0.35}s` }}>
                    {SIDE_LABEL[s]}
                    {!seen.has(s) ? <span className="text-[12.5px] text-ink-3">Not filmed</span>
                      : !report ? <Loader2 size={15} className="animate-spin text-ink-3" />
                      : found.length ? <span className="text-[12.5px] font-semibold text-sixt">{found.length} {found.length === 1 ? found[0].type : "damages"}</span>
                      : <Check size={15} className="text-emerald-600" />}
                  </p>
                );
              })}
            </div>
          </>
        )}
      </div>
    );
  }

  return <ConditionReportView report={report} onDone={onDone} />;
}
