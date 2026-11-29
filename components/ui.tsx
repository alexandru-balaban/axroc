"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { Mail, Mic, Sparkles, Signal, Wifi, BatteryFull, Paperclip, ChevronLeft } from "lucide-react";
import type { Source } from "@/lib/types";

export function Phone({ children, dark, onSkip, skipLabel, onBack, below }: { children: ReactNode; dark?: boolean; onSkip?: () => void; skipLabel?: string; onBack?: () => void; below?: ReactNode }) {
  // Embedded in the landing page hero: let the dark hero show through.
  useEffect(() => {
    if (window.self !== window.top) document.body.style.background = "transparent";
  }, []);
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 py-6">
      <div className="relative h-[820px] w-[390px] rounded-[52px] bg-[#0b0b0b] p-[11px] shadow-2xl ring-1 ring-white/15">
        <div className={`relative flex h-full w-full flex-col overflow-hidden rounded-[42px] ${dark ? "bg-ink text-white" : "bg-paper text-ink"}`}>
          {/* status bar */}
          <div className="relative z-20 flex h-12 shrink-0 items-center justify-between px-7 pt-1 text-[13px] font-semibold">
            <span>9:41</span>
            <span className="absolute left-1/2 top-2.5 h-[30px] w-[108px] -translate-x-1/2 rounded-full bg-black" />
            <span className="flex items-center gap-1.5"><Signal size={14} /><Wifi size={14} /><BatteryFull size={18} /></span>
          </div>
          {onBack && (
            <div className="relative z-20 flex h-8 shrink-0 items-center px-3">
              <button onClick={onBack} className={`flex items-center gap-0.5 rounded-full py-1 pl-1 pr-2.5 text-[15px] font-medium transition ${dark ? "text-white/80 hover:bg-white/10 hover:text-white" : "text-ink-2 hover:bg-ink/5 hover:text-ink"}`}>
                <ChevronLeft size={20} /> Back
              </button>
            </div>
          )}
          <div className="relative min-h-0 flex-1">{children}</div>
          <div className={`pointer-events-none absolute bottom-2 left-1/2 h-[5px] w-32 -translate-x-1/2 rounded-full ${dark ? "bg-white/70" : "bg-ink/80"}`} />
        </div>
      </div>
      {(onSkip || below) && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {onSkip && (
            <button onClick={onSkip} className="rounded-full bg-white/80 px-4 py-1.5 text-xs font-medium text-ink/70 shadow-sm hover:bg-white">
              Demo: {skipLabel} →
            </button>
          )}
          {below}
        </div>
      )}
    </div>
  );
}

/** Screen layout: scrollable content + a footer pinned above the home indicator.
 *  onReachEnd fires with true once the content has been scrolled to the bottom (or fits without scrolling). */
export function Screen({ children, footer, className = "", onReachEnd }: { children: ReactNode; footer?: ReactNode; className?: string; onReachEnd?: (atEnd: boolean) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !onReachEnd) return;
    const check = () => onReachEnd(el.scrollTop + el.clientHeight >= el.scrollHeight - 24);
    check();
    el.addEventListener("scroll", check, { passive: true });
    const ro = new ResizeObserver(check);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => { el.removeEventListener("scroll", check); ro.disconnect(); };
  }, [onReachEnd]);
  return (
    <div className={`flex h-full flex-col ${className}`}>
      <div ref={ref} className="no-scrollbar min-h-0 flex-1 overflow-y-auto pb-4"><div>{children}</div></div>
      {footer && <div className="shrink-0 px-5 pb-7 pt-2">{footer}</div>}
    </div>
  );
}

export function Header({ title, sub, step }: { title: string; sub?: string; step?: number }) {
  return (
    <div className="px-5 pb-5 pt-1">
      <div className="mb-4 flex h-7 items-center justify-between">
        <span className="rounded-[4px] bg-sixt px-1.5 py-0.5 text-[12px] font-black tracking-tight text-white">SIXT</span>
        {step && (
          <span className="flex items-center gap-2" aria-label={`Step ${step} of 3`}>
            <span className="flex gap-1" aria-hidden>
              {[1, 2, 3].map((n) => <span key={n} className={`h-1.5 rounded-full transition-all ${n <= step ? "w-5 bg-ink" : "w-1.5 bg-ink/15"}`} />)}
            </span>
          </span>
        )}
      </div>
      <h1 className="text-balance text-[28px] font-black uppercase leading-[1.02] tracking-tight">{title}</h1>
      {sub && <p className="mt-2 text-pretty text-[14px] leading-snug text-ink-2">{sub}</p>}
    </div>
  );
}

export function Btn({ children, onClick, variant = "primary", disabled }: { children: ReactNode; onClick?: () => void; variant?: "primary" | "dark" | "ghost" | "light"; disabled?: boolean }) {
  const cls = {
    primary: "bg-sixt text-white hover:bg-sixt-dark shadow-[0_6px_20px_-6px_rgba(255,95,0,.6)]",
    dark: "bg-ink text-white hover:bg-black",
    ghost: "bg-transparent text-ink/70 hover:bg-ink/5",
    light: "bg-white text-ink hover:bg-white/90",
  }[variant];
  return (
    <button onClick={onClick} disabled={disabled} className={`flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl px-4 text-[16px] font-semibold transition duration-150 active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none ${cls}`}>
      {children}
    </button>
  );
}

export function SourceChip({ source }: { source: Source }) {
  if (source.kind === "missing")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[12px] font-medium text-red-700">
        {source.label}
      </span>
    );
  if (source.kind === "assumed")
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-ink/30 px-2 py-0.5 text-[12px] font-medium text-ink-2">
        <Sparkles size={10} /> {source.label}
      </span>
    );
  const Icon = source.kind === "said" ? Mic : source.kind === "file" ? Paperclip : Mail;
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-ink/[.05] px-2 py-0.5 text-[12px] font-medium text-ink-2">
      <Icon size={10} /> {source.label}
    </span>
  );
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[20px] bg-surface p-4 shadow-[0_1px_2px_rgba(25,25,25,.05),0_4px_14px_-6px_rgba(25,25,25,.08)] ${className}`}>{children}</div>;
}

export const fmtDate = (d: string) =>
  new Date(d.replace(" ", "T")).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

export function GoogleG({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
