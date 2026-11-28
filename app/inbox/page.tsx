"use client";
// Debug / demo view of the mocked inbox and what the vacation filter (lib/vacation-filter.ts) decided for each email.
import { useEffect, useState } from "react";
import { Plane, Home, Ticket, Mail, Check, EyeOff, Inbox as InboxIcon } from "lucide-react";
import type { ClassifiedEmail } from "@/lib/vacation-filter";

const iconFor = { plane: Plane, home: Home, ticket: Ticket, mail: Mail };
type Tab = "all" | "travel" | "ignored";

export default function InboxPage() {
  const [emails, setEmails] = useState<ClassifiedEmail[]>([]);
  const [user, setUser] = useState<{ name: string; email: string } | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/inbox").then((r) => r.json()).then((d) => {
      const sorted: ClassifiedEmail[] = [...d.emails].sort((a, b) => b.date.localeCompare(a.date));
      setEmails(sorted);
      setUser(d.user);
      setOpenId(sorted.find((e) => e.vacation.match)?.id ?? sorted[0]?.id ?? null);
    });
  }, []);

  const travel = emails.filter((e) => e.vacation.match);
  const shown = tab === "all" ? emails : tab === "travel" ? travel : emails.filter((e) => !e.vacation.match);
  const open = emails.find((e) => e.id === openId) ?? null;

  return (
    <div className="min-h-screen bg-paper text-ink">
      <header className="border-b border-ink/10 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3">
          <InboxIcon size={20} className="text-sixt" />
          <h1 className="font-semibold">Demo inbox</h1>
          {user && <span className="text-sm text-ink/50">{user.email}</span>}
          <span className="ml-auto text-sm text-ink/60">
            <b className="text-emerald-700">{travel.length}</b> of {emails.length} emails read by the trip planner
          </span>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-4 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* list */}
        <section className="min-w-0">
          <div className="mb-3 flex gap-1 rounded-lg bg-ink/5 p-1 text-sm">
            {([
              ["all", `All (${emails.length})`],
              ["travel", `Vacation (${travel.length})`],
              ["ignored", `Ignored (${emails.length - travel.length})`],
            ] as [Tab, string][]).map(([t, label]) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`flex-1 rounded-md px-3 py-1.5 ${tab === t ? "bg-white font-medium shadow-sm" : "text-ink/60 hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </div>

          <ul className="overflow-hidden rounded-xl bg-white shadow-sm">
            {shown.map((e) => {
              const I = iconFor[e.icon] ?? Mail;
              const ok = e.vacation.match;
              return (
                <li key={e.id} className="border-b border-ink/5 last:border-0">
                  <button
                    onClick={() => setOpenId(openId === e.id ? null : e.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left ${openId === e.id ? "bg-sixt/5" : "hover:bg-ink/[0.03]"} ${ok ? "" : "opacity-60"}`}
                  >
                    <I size={16} className={`mt-0.5 shrink-0 ${ok ? "text-sixt" : "text-ink/40"}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2">
                        <p className="truncate text-sm font-medium">{e.from.split("<")[0].trim()}</p>
                        <span className="ml-auto shrink-0 text-xs text-ink/40">{e.date.slice(5)}</span>
                      </div>
                      <p className="truncate text-sm text-ink/70">{e.subject}</p>
                      <Verdict e={e} />
                    </div>
                  </button>
                  {openId === e.id && <div className="border-t border-ink/5 px-4 pb-4 pt-2 lg:hidden"><Detail e={e} /></div>}
                </li>
              );
            })}
          </ul>
        </section>

        {/* reading pane (wide screens) */}
        <section className="hidden min-w-0 lg:block">
          {open && (
            <div className="rounded-xl bg-white p-5 shadow-sm lg:sticky lg:top-6"><Detail e={open} /></div>
          )}
        </section>
      </div>
    </div>
  );
}

function Detail({ e }: { e: ClassifiedEmail }) {
  return (
    <>
              <Verdict e={e} big />
              <h2 className="mt-3 text-lg font-semibold">{e.subject}</h2>
              <p className="mt-1 break-all text-sm text-ink/50">{e.from} · {e.date}</p>
              <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-relaxed">{e.body}</pre>

              <div className="mt-5 rounded-lg bg-paper p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">
                  Why the filter {e.vacation.match ? "read" : "skipped"} it · score {e.vacation.score} (needs 5)
                </p>
                <ul className="mt-2 space-y-1 text-sm">
                  {e.vacation.reasons.length ? (
                    e.vacation.reasons.map((r) => (
                      <li key={r} className="flex gap-2">
                        <span className={/^Contains|newsletter address/.test(r) ? "text-red-600" : "text-emerald-700"}>
                          {/^Contains|newsletter address/.test(r) ? "−" : "+"}
                        </span>
                        {r}
                      </li>
                    ))
                  ) : (
                    <li className="text-ink/50">No travel signals at all.</li>
                  )}
                </ul>
              </div>
    </>
  );
}

function Verdict({ e, big }: { e: ClassifiedEmail; big?: boolean }) {
  const ok = e.vacation.match;
  return (
    <span
      className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${big ? "text-xs" : "text-[11px]"} font-medium ${
        ok ? "bg-emerald-50 text-emerald-700" : "bg-ink/5 text-ink/50"
      }`}
    >
      {ok ? <Check size={11} /> : <EyeOff size={11} />}
      {ok ? "Vacation" : "Ignored"} · {e.vacation.category}
    </span>
  );
}
