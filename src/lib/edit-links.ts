import { randomBytes } from "node:crypto";
import { createAdminClient } from "./supabase/admin";
import { siteUrl } from "./utils";

export const EDIT_TOKEN_RE = /^[A-Za-z0-9_-]{32}$/;

export const editUrl = (token: string) => `${siteUrl()}/edit/${token}`;

/** Returns the profile's private edit token, creating one if needed. `reset` kills the old link. */
export async function ensureEditToken(profileUuid: string, reset = false): Promise<string> {
  const db = createAdminClient();
  const read = () => db.from("profile_edit_links").select("token").eq("profile_uuid", profileUuid).maybeSingle();
  if (!reset) {
    const { data } = await read();
    if (data) return data.token as string;
  }
  const token = randomBytes(24).toString("base64url");
  const { error } = await db
    .from("profile_edit_links")
    .upsert({ profile_uuid: profileUuid, token }, { onConflict: "profile_uuid", ignoreDuplicates: !reset });
  if (error) throw new Error(`Could not create the edit link: ${error.message}`);
  const { data } = await read();
  if (!data) throw new Error("Could not create the edit link.");
  return data.token as string;
}

export async function profileByEditToken(token: string) {
  if (!EDIT_TOKEN_RE.test(token)) return null;
  const db = createAdminClient();
  const { data: link } = await db.from("profile_edit_links").select("profile_uuid").eq("token", token).maybeSingle();
  if (!link) return null;
  const { data } = await db.from("profiles").select("*").eq("id", link.profile_uuid).maybeSingle();
  return data;
}
