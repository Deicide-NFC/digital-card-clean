"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { saveExtrasAction } from "@/app/admin/extras-actions";
import { BANKS, PAY_METHODS, parsePayments } from "@/lib/payments";
import type { Profile } from "@/lib/types";

/** Shrink in the browser. QR codes stay PNG so they remain sharp. */
async function shrink(file: File, max: number, type: string) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise<Blob>((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("encode"))), type, 0.82));
  return new File([blob], "image", { type });
}

export async function shrinkExtras(fd: FormData) {
  for (const [name, value] of Array.from(fd.entries())) {
    if (!(value instanceof File) || !value.size) continue;
    const bg = name === "background";
    fd.set(name, await shrink(value, bg ? 1600 : 800, bg ? "image/jpeg" : "image/png"));
  }
}

export function ExtrasFields({ profile }: { profile?: Profile }) {
  const saved = parsePayments(profile?.payment_info);
  const input = "w-full rounded-xl border border-line px-3 py-2.5 text-sm";
  return (
    <>
      <label className="block text-sm font-semibold">
        Background image {profile?.background_image ? "(one is set)" : ""}
        <input type="file" name="background" accept="image/*" className="mt-1 block text-sm" />
      </label>
      {profile?.background_image && <label className="block text-sm"><input type="checkbox" name="remove_background" /> Remove background</label>}
      <datalist id="bank-names">{BANKS.map((b) => <option key={b} value={b} />)}</datalist>
      {PAY_METHODS.map(({ key, label }) => {
        const e = saved.find((x) => x.key === key);
        return (
          <fieldset key={key} className="space-y-2 border-t border-line pt-3">
            <label className="block text-sm font-semibold"><input type="checkbox" name={`${key}_on`} defaultChecked={!!e} /> Show {label}</label>
            {key.startsWith("bank") && <input name={`${key}_bank`} list="bank-names" placeholder="Bank name, e.g. MariBank or Metrobank" defaultValue={e?.bank} className={input} />}
            <input name={`${key}_name`} placeholder="Account name" defaultValue={e?.name} className={input} />
            <input name={`${key}_number`} placeholder="Account or mobile number" defaultValue={e?.number} className={input} />
            <label className="block text-sm">QR image {e?.qr ? "(one is set)" : ""}<input type="file" name={`${key}_qr`} accept="image/*" className="mt-1 block text-sm" /></label>
          </fieldset>
        );
      })}
    </>
  );
}

export function ExtrasPanel({ profile }: { profile: Profile }) {
  const router = useRouter();
  const [busy, start] = useTransition();
  const [msg, setMsg] = useState("");

  function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const fd = new FormData(ev.currentTarget);
    setMsg("");
    start(async () => {
      try {
        await shrinkExtras(fd);
        const res = await saveExtrasAction(profile.id, fd);
        setMsg(res.message);
        if (res.ok) router.refresh();
      } catch {
        setMsg("Upload failed. Try smaller images, or fewer at a time.");
      }
    });
  }

  return (
    <form onSubmit={submit} className="my-6 space-y-4 rounded-2xl border border-line bg-white p-5">
      <h2 className="font-display text-lg font-semibold">Background and payments</h2>
      <ExtrasFields profile={profile} />
      <button disabled={busy} className="rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Save background and payments"}</button>
      <p role="status" className="text-sm">{msg}</p>
    </form>
  );
}
