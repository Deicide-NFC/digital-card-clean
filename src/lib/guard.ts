import { createHash, timingSafeEqual } from "node:crypto";
import { createAdminClient } from "./supabase/admin";

/** The secret part of the free-card link. Unset or shorter than 6 characters = free cards are off. */
export function isFreeCode(code: string) {
  const expected = process.env.FREE_CARD_CODE?.trim() ?? "";
  if (expected.length < 6) return false;
  const hash = (v: string) => createHash("sha256").update(v).digest();
  return timingSafeEqual(hash(code), hash(expected));
}

/** A one-way fingerprint of the visitor's address, so no raw IP is stored. */
export function visitorKey(headers: Headers) {
  const ip = headers.get("x-real-ip") || headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  return createHash("sha256").update(`${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""}:${ip}`).digest("hex").slice(0, 24);
}

export const DAY_SECONDS = 86_400;

/** True when the action is allowed. `null` means the limiter itself is unavailable. */
export async function takeLimit(bucket: string, max: number, seconds: number): Promise<boolean | null> {
  const { data, error } = await createAdminClient().rpc("take_rate_limit", {
    p_bucket: bucket,
    p_max: max,
    p_seconds: seconds,
  });
  if (error) {
    console.error("Rate limit check failed:", error.message);
    return null;
  }
  return data === true;
}
