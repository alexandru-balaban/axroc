"use client";
import { CarTop } from "./car";
import type { LotCar } from "@/lib/types";

// Top-down view of one parking level: 6 spots on top, a driving lane, 6 spots below.
const SPOTS_TOP = ["B11", "B12", "B13", "B14", "B15", "B16"];
const SPOTS_BOT = ["B17", "B18", "B19", "B20", "B21", "B22"];
const X0 = 28, SW = 55, TOP_Y = 26, SH = 98, LANE_Y = TOP_Y + SH, LANE_H = 86, BOT_Y = LANE_Y + LANE_H;
const W = X0 + SW * 6 + 8, H = BOT_Y + SH + 22;
const ORANGE = "#ff5f00";

function spotPos(spot: string) {
  const ti = SPOTS_TOP.indexOf(spot);
  if (ti >= 0) return { x: X0 + ti * SW, y: TOP_Y, top: true };
  const bi = SPOTS_BOT.indexOf(spot);
  return { x: X0 + bi * SW, y: BOT_Y, top: false };
}

export function LotMap({ cars, selected, onSelect }: { cars: LotCar[]; selected?: string; onSelect: (c: LotCar) => void }) {
  const sel = cars.find((c) => c.spot === selected);
  const laneMid = LANE_Y + LANE_H / 2;
  const route = sel
    ? (() => {
        const p = spotPos(sel.spot);
        const cx = p.x + SW / 2;
        return `M14,${laneMid} L${cx},${laneMid} L${cx},${p.top ? LANE_Y + 4 : BOT_Y - 4}`;
      })()
    : "";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full select-none" role="img" aria-label="Map of the parking level">
      <defs>
        <pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="rgba(255,255,255,.05)" strokeWidth="3" />
        </pattern>
      </defs>
      <rect x={0} y={0} width={W} height={H} rx={18} fill="#262626" />
      <rect x={0} y={0} width={W} height={H} rx={18} fill="url(#hatch)" />
      {/* lane */}
      <rect x={X0 - 4} y={LANE_Y} width={SW * 6 + 8} height={LANE_H} fill="#303030" />
      <line x1={X0} y1={laneMid} x2={X0 + SW * 6} y2={laneMid} stroke="rgba(255,255,255,.25)" strokeWidth={1.5} strokeDasharray="8 8" />
      {[0.3, 0.7].map((f) => (
        <path key={f} d={`M${X0 + SW * 6 * f - 6},${laneMid - 14} l12,0 l-4,-4 M${X0 + SW * 6 * f + 6},${laneMid - 14} l-4,4`} stroke="rgba(255,255,255,.2)" strokeWidth={1.5} fill="none" />
      ))}

      {/* spot lines + labels */}
      {[...SPOTS_TOP, ...SPOTS_BOT].map((s) => {
        const p = spotPos(s);
        return (
          <g key={s}>
            <line x1={p.x} y1={p.y} x2={p.x} y2={p.y + SH} stroke="rgba(255,255,255,.35)" strokeWidth={1.2} />
            <line x1={p.x + SW} y1={p.y} x2={p.x + SW} y2={p.y + SH} stroke="rgba(255,255,255,.35)" strokeWidth={1.2} />
            <line x1={p.x} y1={p.top ? p.y : p.y + SH} x2={p.x + SW} y2={p.top ? p.y : p.y + SH} stroke="rgba(255,255,255,.35)" strokeWidth={1.2} />
            <text x={p.x + SW / 2} y={p.top ? p.y - 8 : p.y + SH + 15} textAnchor="middle" fontSize={9} fill="rgba(255,255,255,.45)" fontWeight={600}>{s}</text>
          </g>
        );
      })}

      {/* route from you to the selected car */}
      {sel && <path d={route} fill="none" stroke={ORANGE} strokeWidth={3} strokeDasharray="2 6" strokeLinecap="round" className="route" />}

      {/* cars */}
      {cars.map((c) => {
        const p = spotPos(c.spot);
        const cx = p.x + SW / 2, cy = p.y + SH / 2;
        const isSel = c.spot === selected;
        const fill = c.fits ? ORANGE : "#5a5a5a";
        return (
          <g
            key={c.spot}
            transform={`translate(${cx},${cy}) rotate(${p.top ? 180 : 0})`}
            onClick={() => c.fits && onSelect(c)}
            style={{ cursor: c.fits ? "pointer" : "default" }}
            className={c.fits ? "car-fit" : ""}
          >
            {isSel && <rect x={-SW / 2 + 3} y={-SH / 2 + 3} width={SW - 6} height={SH - 6} rx={10} fill="rgba(255,95,0,.18)" stroke={ORANGE} strokeWidth={2} />}
            <CarTop body={c.body} fill={fill} glass={c.fits ? "#2a1a10" : "#2b2b2b"} stroke={isSel ? "#fff" : "rgba(0,0,0,.35)"} />
          </g>
        );
      })}

      {/* price badges for fitting cars */}
      {cars.filter((c) => c.fits && c.tag && c.tag !== "Included").map((c) => {
        const p = spotPos(c.spot);
        const free = c.tag === "Free upgrade";
        const label = free ? "FREE ↑" : c.tag!.replace("/day", "");
        const bx = p.x + SW / 2, by = p.top ? p.y + SH - 10 : p.y + 10;
        return (
          <g key={`b${c.spot}`} pointerEvents="none">
            <rect x={bx - 19} y={by - 7} width={38} height={14} rx={7} fill={free ? "#10b981" : "#191919"} stroke="rgba(255,255,255,.3)" strokeWidth={0.6} />
            <text x={bx} y={by + 3} textAnchor="middle" fontSize={8} fontWeight={700} fill="#fff">{label}</text>
          </g>
        );
      })}

      {/* you are here */}
      <g transform={`translate(14,${laneMid})`}>
        <circle r={9} fill="#3b82f6" opacity={0.25} className="you-pulse" />
        <circle r={5} fill="#3b82f6" stroke="#fff" strokeWidth={2} />
      </g>
      <text x={8} y={laneMid + 22} fontSize={8} fill="rgba(255,255,255,.55)">You</text>
      <text x={W - 10} y={laneMid + 3} textAnchor="end" fontSize={8} fill="rgba(255,255,255,.4)">EXIT →</text>
    </svg>
  );
}
