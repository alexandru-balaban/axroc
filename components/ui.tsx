"use client";
import { useEffect, type ReactNode } from "react";
import { Mail } from "lucide-react";
import type { Source } from "@/lib/types";

export function Phone({ children, onSkip, skipLabel }: { children: ReactNode; onSkip?: () => void; skipLabel?: string }) {
  // Embedded in the landing page hero: let the dark hero show through.
  useEffect(() => {
    if (window.self !== window.top) document.body.style.background = "transparent";
  }, []);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-3 py-6">
      <div className="relative w-[390px] h-[820px] rounded-[48px] bg-ink p-3 shadow-2xl ring-1 ring-white/15">
        <div className="relative h-full w-full overflow-hidden rounded-[38px] bg-paper">
          <div className="absolute left-1/2 top-2 z-20 h-7 w-28 -translate-x-1/2 rounded-full bg-ink" />
          <div className="flex h-full flex-col overflow-y-auto pt-12">{children}</div>
        </div>
      </div>
      {onSkip && (
        <button onClick={onSkip} className="rounded-full bg-white/70 px-4 py-1.5 text-xs text-ink/70 hover:bg-white">
          Demo: {skipLabel} →
        </button>
      )}
    </div>
  );
}

export function Header({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="px-5 pb-3">
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded bg-sixt px-1.5 py-0.5 text-xs font-black tracking-tight text-white">SIXT</span>
      </div>
      <h1 className="text-[26px] font-black uppercase leading-[1.05] tracking-tight">{title}</h1>
      {sub && <p className="mt-1 text-sm text-ink/60">{sub}</p>}
    </div>
  );
}

export function Btn({ children, onClick, variant = "primary", disabled }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "dark" | "ghost"; disabled?: boolean }) {
  const cls =
    variant === "primary"
      ? "bg-sixt text-white hover:bg-sixt-dark"
      : variant === "dark"
        ? "bg-ink text-white hover:bg-black"
        : "bg-white text-ink border border-ink/10 hover:bg-ink/5";
  return (
    <button onClick={onClick} disabled={disabled} className={`w-full rounded-xl px-4 py-3.5 text-[15px] font-semibold transition disabled:opacity-50 ${cls}`}>
      {children}
    </button>
  );
}

export function SourceChip({ source }: { source: Source }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-ink/5 px-2 py-0.5 text-[11px] text-ink/60">
      <Mail size={11} /> {source.label}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

export const fmtDate = (d: string) =>
  new Date(d.replace(" ", "T")).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
