import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { data } = await createAdminClient().from("profiles").select("profile_id").eq("is_sample", true).eq("status", "active").limit(1).maybeSingle();
  return NextResponse.redirect(new URL(`/c/${data?.profile_id ?? "charles01"}`, req.url));
}
