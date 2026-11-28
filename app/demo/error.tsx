"use client";

// Shown instead of the blank "This page couldn't load" if anything in the demo crashes.
export default function DemoError({ error, retry }: { error: unknown; retry: () => void }) {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
      <span className="rounded bg-sixt px-2 py-1 text-sm font-black text-white">SIXT</span>
      <h1 className="text-2xl font-black uppercase">Something went wrong</h1>
      <p className="max-w-sm text-sm text-ink/60">{message || "The demo hit an unexpected error."}</p>
      <div className="flex gap-2">
        <button onClick={retry} className="rounded-xl bg-sixt px-5 py-3 font-semibold text-white">Try again</button>
        <a href="/demo" className="rounded-xl bg-ink px-5 py-3 font-semibold text-white">Restart demo</a>
      </div>
    </div>
  );
}
