"use client";
import { CarTop } from "./car";
import type { LotCar } from "@/lib/types";

// Top-down view of one parking level, in the same visual language as the welcome hero:
// full-bleed dark asphalt, two rows of six bays, a lane, your selection lit in orange with a route from you.
const SPOTS_TOP = ["B11", "B12", "B13", "B14", "B15", "B16"];
const SPOTS_BOT = ["B17", "B18", "B19", "B20", "B21", "B22"];
const W = 370, SW = W / 6, TOP_Y = 34, SH = 112, LANE_Y = TOP_Y + SH, LANE_H = 70, BOT_Y = LANE_Y + LANE_H, H = BOT_Y + SH + 30;
const ORANGE = "#ff5f00";
const laneMid = LANE_Y + LANE_H / 2;

function spotPos(spot: string) {
  const ti = SPOTS_TOP.indexOf(spot);
  if (ti >= 0) return { x: ti * SW, y: TOP_Y, top: true };
  const bi = SPOTS_BOT.indexOf(spot);
  return { x: bi * SW, y: BOT_Y, top: false };
}

export function LotMap({ cars, selected, onSelect }: { cars: LotCar[]; selected?: string; onSelect: (c: LotCar) => void }) {
  const sel = cars.find((c) => c.spot === selected);
  const route = sel
    ? (() => {
        const p = spotPos(sel.spot);
        const cx = p.x + SW / 2;
        return `M16,${laneMid} L${cx},${laneMid} L${cx},${p.top ? LANE_Y + 2 : BOT_Y - 2}`;
      })()
    : "";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="Map of the parking level. Orange cars fit your group.">
      <defs>
        <radialGradient id="lot-spot" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={ORANGE} stopOpacity=".32" />
          <stop offset="100%" stopColor={ORANGE} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width={W} height={H} fill="#141414" />
      {/* lane */}
      <rect x={0} y={LANE_Y} width={W} height={LANE_H} fill="#1b1b1b" />
      <line x1={0} y1={laneMid} x2={W} y2={laneMid} stroke="rgba(255,255,255,.12)" strokeWidth={1.5} strokeDasharray="10 10" />
      {/* bays */}
      {Array.from({ length: 7 }).map((_, i) => (
        <g key={i} stroke="rgba(255,255,255,.14)" strokeWidth={1.4}>
          <line x1={i * SW} y1={TOP_Y} x2={i * SW} y2={LANE_Y} />
          <line x1={i * SW} y1={BOT_Y} x2={i * SW} y2={BOT_Y + SH} />
        </g>
      ))}
      {[...SPOTS_TOP, ...SPOTS_BOT].map((s) => {
        const p = spotPos(s);
        return (
          <text key={s} x={p.x + SW / 2} y={p.top ? p.y - 12 : p.y + SH + 20} textAnchor="middle" fontSize={10} fontWeight={600} letterSpacing=".04em" fill={s === selected ? "#ffb27f" : "rgba(255,255,255,.38)"}>{s}</text>
        );
      })}

      {/* spotlight under the selected car */}
      {sel && (() => { const p = spotPos(sel.spot); return <circle cx={p.x + SW / 2} cy={p.y + SH / 2} r={64} fill="url(#lot-spot)" />; })()}

      {/* route from you to the selected car */}
      {sel && <path d={route} fill="none" stroke={ORANGE} strokeWidth={3} strokeLinecap="round" strokeDasharray="2 7" className="route" />}

      {/* cars */}
      {cars.map((c, i) => {
        const p = spotPos(c.spot);
        const isSel = c.spot === selected;
        const fill = c.fits ? ORANGE : i % 2 ? "#383838" : "#2f2f2f";
        return (
          <g
            key={c.spot}
            transform={`translate(${p.x + SW / 2},${p.y + SH / 2}) rotate(${p.top ? 180 : 0}) scale(1.08)`}
            onClick={() => c.fits && onSelect(c)}
            style={{ cursor: c.fits ? "pointer" : "default", opacity: c.fits || isSel ? 1 : 0.9 }}
            className={c.fits ? "car-fit" : ""}
            role={c.fits ? "button" : undefined}
            aria-label={c.fits ? `${c.title} in ${c.spot}` : undefined}
          >
            {/* larger invisible tap target */}
            <rect x={-SW / 2 / 1.08} y={-SH / 2 / 1.08} width={SW / 1.08} height={SH / 1.08} fill="transparent" />
            <CarTop body={c.body} fill={fill} glass={c.fits ? "#2a1a10" : "#1c1c1c"} stroke={isSel ? "#fff" : c.fits ? "rgba(0,0,0,.35)" : "rgba(0,0,0,.45)"} />
          </g>
        );
      })}

      {/* tags on fitting cars that cost extra / are free / are yours */}
      {cars.filter((c) => c.fits && (c.booked || (c.tag && c.tag !== "Included"))).map((c) => {
        const p = spotPos(c.spot);
        const label = c.booked ? "YOURS" : c.tag === "Free upgrade" ? "FREE ↑" : c.tag!.replace("/day", "");
        const bx = p.x + SW / 2, by = p.top ? p.y + SH - 9 : p.y + 9;
        const bg = c.booked ? "#ffffff" : c.tag === "Free upgrade" ? "#10b981" : "#0d0d0d";
        return (
          <g key={`b${c.spot}`} pointerEvents="none">
            <rect x={bx - 22} y={by - 8} width={44} height={16} rx={8} fill={bg} stroke="rgba(255,255,255,.25)" strokeWidth={0.6} />
            <text x={bx} y={by + 3.5} textAnchor="middle" fontSize={9} fontWeight={800} fill={c.booked ? "#191919" : "#fff"}>{label}</text>
          </g>
        );
      })}

      {/* you */}
      <circle cx={16} cy={laneMid} r={11} fill="#3b82f6" opacity=".25" className="you-pulse" />
      <circle cx={16} cy={laneMid} r={6} fill="#3b82f6" stroke="#fff" strokeWidth={2} />
      <text x={W - 10} y={laneMid + 3} textAnchor="end" fontSize={9} fontWeight={600} fill="rgba(255,255,255,.35)">EXIT →</text>
    </svg>
  );
}
