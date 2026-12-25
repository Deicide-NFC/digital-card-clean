"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export async function setSampleCardAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return;
  const db = createAdminClient();
  const set = await db.from("profiles").update({ is_sample: true }).eq("id", id);
  if (set.error) throw new Error(set.error.message);
  await db.from("profiles").update({ is_sample: false }).neq("id", id);
  revalidatePath("/admin/settings");
}
