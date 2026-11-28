import type { Body } from "@/lib/types";

// Top-down car drawn around (0,0), nose pointing up (-y). Size depends on body type.
const SIZE: Record<Body, { w: number; l: number }> = {
  compact: { w: 29, l: 56 },
  sedan: { w: 31, l: 66 },
  wagon: { w: 31, l: 68 },
  suv: { w: 34, l: 68 },
  van: { w: 35, l: 78 },
};

export function CarTop({ body, fill, glass = "#1f2328", stroke = "rgba(0,0,0,.25)" }: { body: Body; fill: string; glass?: string; stroke?: string }) {
  const { w, l } = SIZE[body];
  const top = -l / 2;
  const isVan = body === "van";
  const wsTop = top + l * (isVan ? 0.12 : 0.24);
  const wsBot = wsTop + l * (isVan ? 0.11 : 0.14);
  const roofH = l * (isVan ? 0.62 : body === "wagon" || body === "suv" ? 0.38 : 0.3);
  const rearTop = wsBot + roofH;
  const rearBot = rearTop + l * (isVan ? 0.04 : 0.1);
  return (
    <g>
      {/* wheels */}
      {[-1, 1].map((sx) =>
        [-0.3, 0.3].map((sy) => (
          <rect key={`${sx}${sy}`} x={sx * (w / 2) - 2.5} y={sy * l - 6} width={5} height={12} rx={2} fill="#0d0d0d" />
        )),
      )}
      {/* mirrors */}
      <ellipse cx={-w / 2 - 1.5} cy={wsTop + 2} rx={3} ry={2} fill={fill} stroke={stroke} strokeWidth={0.6} />
      <ellipse cx={w / 2 + 1.5} cy={wsTop + 2} rx={3} ry={2} fill={fill} stroke={stroke} strokeWidth={0.6} />
      {/* body */}
      <rect x={-w / 2} y={top} width={w} height={l} rx={w * (isVan ? 0.22 : 0.34)} fill={fill} stroke={stroke} strokeWidth={0.8} />
      {/* hood crease */}
      {!isVan && <line x1={0} y1={top + 4} x2={0} y2={wsTop - 3} stroke="rgba(0,0,0,.12)" strokeWidth={0.8} />}
      {/* windshield */}
      <path d={`M${-w * 0.36},${wsTop} Q0,${wsTop - 3} ${w * 0.36},${wsTop} L${w * 0.4},${wsBot} L${-w * 0.4},${wsBot} Z`} fill={glass} />
      {/* roof */}
      <rect x={-w * 0.4} y={wsBot} width={w * 0.8} height={roofH} rx={3} fill="rgba(255,255,255,.16)" />
      {/* side windows */}
      <rect x={-w * 0.46} y={wsBot + 1} width={2.2} height={roofH - 2} rx={1} fill={glass} opacity={0.85} />
      <rect x={w * 0.46 - 2.2} y={wsBot + 1} width={2.2} height={roofH - 2} rx={1} fill={glass} opacity={0.85} />
      {/* rear window */}
      <path d={`M${-w * 0.4},${rearTop} L${w * 0.4},${rearTop} L${w * 0.34},${rearBot} Q0,${rearBot + 2} ${-w * 0.34},${rearBot} Z`} fill={glass} />
      {/* lights */}
      <rect x={-w / 2 + 3} y={top + 1.2} width={6} height={2.2} rx={1} fill="#fff6d5" />
      <rect x={w / 2 - 9} y={top + 1.2} width={6} height={2.2} rx={1} fill="#fff6d5" />
      <rect x={-w / 2 + 3} y={-top - 3.2} width={6} height={2} rx={1} fill="#c8241b" />
      <rect x={w / 2 - 9} y={-top - 3.2} width={6} height={2} rx={1} fill="#c8241b" />
    </g>
  );
}
