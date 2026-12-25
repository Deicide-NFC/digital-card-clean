"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { PAY_METHODS, type PayEntry } from "@/lib/payments";

export function PaymentSheet({ entries }: { entries: PayEntry[] }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [copied, setCopied] = useState("");
  const e = entries[tab] ?? entries[0];
  const label = (entry: (typeof entries)[number]) => {
    const base = PAY_METHODS.find((m) => m.key === entry.key)?.label ?? entry.key;
    return entry.bank ? `${base} · ${entry.bank}` : entry.name ? `${base} · ${entry.name}` : base;
  };
  const box = "border border-pf-line bg-pf-surface text-pf-text";

  return (
    <div className="mt-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={`pf-press flex h-14 w-full items-center justify-center gap-2.5 text-[17px] font-bold ${box}`} style={{ borderRadius: "var(--btn-r)" }}>
        <Wallet className="h-5 w-5" aria-hidden /> Send payment
      </button>
      {open && (
        <div className={`mt-3 p-4 text-center ${box}`} style={{ borderRadius: "var(--tile-r)" }}>
          <div className="flex flex-wrap gap-2">
            {entries.map((x, i) => (
              <button key={`${x.key}-${i}`} type="button" aria-pressed={i === tab} onClick={() => { setTab(i); setCopied(""); }} className={`min-w-[calc(50%-0.25rem)] flex-1 rounded-xl py-2 text-sm font-semibold ${i === tab ? "bg-pf-accent text-pf-on-accent" : "bg-pf-soft text-pf-fg"}`}>
                {label(x)}
              </button>
            ))}
          </div>
          {e.qr && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={e.qr} alt={`${label(e)} QR code`} className="mx-auto mt-4 w-full max-w-[260px] rounded-xl bg-white p-2" />
          )}
          {e.bank && <p className="mt-3 text-sm text-pf-muted">{e.bank}</p>}
          <p className="mt-2 font-semibold">{e.name}</p>
          <p className="text-xl font-bold tabular-nums">{e.number}</p>
          {e.number && (
            <button type="button" onClick={() => navigator.clipboard.writeText(e.number).then(() => setCopied(`${e.key}-${tab}`), () => setCopied(""))} className="mt-2 text-sm font-semibold text-pf-fg underline">
              {copied === `${e.key}-${tab}` ? "Copied" : "Copy number"}
            </button>
          )}
          <p className="mt-3 text-xs text-pf-muted">Check the account name before sending.</p>
        </div>
      )}
    </div>
  );
}
