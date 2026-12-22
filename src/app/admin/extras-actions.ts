"use server";

import { revalidatePath } from "next/cache";
import { getAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { PAY_METHODS, parsePayments, type PayEntry } from "@/lib/payments";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

export async function saveExtrasAction(id: string, fd: FormData): Promise<{ ok: boolean; message: string }> {
  if (!(await getAdminUser())) return { ok: false, message: "You are not signed in as an administrator." };
  const db = createAdminClient();
  const { data: cur } = await db.from("profiles").select("profile_id, background_image, payment_info").eq("id", id).maybeSingle();
  if (!cur) return { ok: false, message: "Profile not found. Did you run the new SQL migration?" };

  async function upload(field: string): Promise<string | undefined> {
    const file = fd.get(field);
    if (!(file instanceof File) || !file.size) return undefined;
    if (!TYPES[file.type] || file.size > 2 * 1024 * 1024) throw new Error("Images must be JPG, PNG or WebP, up to 2 MB.");
    const path = `${cur!.profile_id}/${field}-${Date.now()}.${TYPES[file.type]}`;
    const bucket = db.storage.from("profile-assets");
    const { error } = await bucket.upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type });
    if (error) throw new Error(error.message);
    return bucket.getPublicUrl(path).data.publicUrl;
  }

  try {
    const background_image = (await upload("background")) ?? (fd.get("remove_background") ? null : cur.background_image);
    const old = parsePayments(cur.payment_info);
    const entries: PayEntry[] = [];
    for (const { key } of PAY_METHODS) {
      const text = (f: string) => String(fd.get(`${key}_${f}`) ?? "").trim().slice(0, 80);
      if (!fd.get(`${key}_on`)) continue;
      const qr = (await upload(`${key}_qr`)) ?? old.find((o) => o.key === key)?.qr;
      const entry = { key, bank: text("bank"), name: text("name"), number: text("number"), qr };
      if (!entry.name || (!entry.number && !qr)) throw new Error(`${key}: add the account name, plus a number or QR.`);
      entries.push(entry);
    }
    const { error } = await db.from("profiles").update({ background_image, payment_info: JSON.stringify(entries) }).eq("id", id);
    if (error) throw new Error(error.message);
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Could not save." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}
