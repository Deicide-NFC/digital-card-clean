"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { QrCode } from "lucide-react";

/** "Share my card": shows this card's QR code so it works without a physical NFC card. */
export function ShareCard({ url, name, preview = false }: { url: string; name: string; preview?: boolean }) {
  const [open, setOpen] = useState(false);
  const [svg, setSvg] = useState("");
  const [copied, setCopied] = useState(false);
  const box = "border border-pf-line bg-pf-surface text-pf-text";

  useEffect(() => {
    if (!open) return;
    QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#0B1220", light: "#ffffff" } })
      .then(setSvg)
      .catch(() => setSvg(""));
  }, [open, url]);

  async function share() {
    try {
      if (navigator.share) return await navigator.share({ title: `${name}'s digital card`, url });
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      /* the visitor closed the share sheet */
    }
  }

  return (
    <div className="mt-3">
      <button type="button" aria-expanded={open} onClick={() => !preview && setOpen(!open)} className={`pf-press flex h-14 w-full items-center justify-center gap-2.5 text-[17px] font-bold ${box}`} style={{ borderRadius: "var(--btn-r)" }}>
        <QrCode className="h-5 w-5" aria-hidden /> Share my card
      </button>
      {open && (
        <div className={`mt-3 p-4 text-center ${box}`} style={{ borderRadius: "var(--tile-r)" }}>
          <div role="img" aria-label="QR code for this card" className="mx-auto aspect-square w-full max-w-[240px] overflow-hidden rounded-xl bg-white [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: svg }} />
          <p className="mt-3 text-sm text-pf-muted">Scan with a phone camera</p>
          <p className="mt-1 break-all text-sm font-semibold">{url.replace(/^https?:\/\//, "")}</p>
          <button type="button" onClick={share} className="mt-3 text-sm font-semibold text-pf-fg underline">{copied ? "Link copied" : "Share link"}</button>
        </div>
      )}
    </div>
  );
}
