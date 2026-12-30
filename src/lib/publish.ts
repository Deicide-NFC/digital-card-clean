import { createAdminClient } from "./supabase/admin";
import { parseProfileForm, type ProfileInput } from "./validation";
import { slugify } from "./utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
type Db = ReturnType<typeof createAdminClient>;

const TEXT_LIMITS: Record<string, number> = {
  business_name: 120, full_name: 100, job_title: 100, company: 100, bio: 500, business_hours: 500, address: 300,
  faq1_question: 180, faq1_answer: 600, faq2_question: 180, faq2_answer: 600, faq3_question: 180, faq3_answer: 600,
};

const FIELD_MAP: Record<string, string> = {
  plan: "profile_type", businessName: "business_name", fullName: "full_name", title: "job_title", company: "company",
  bio: "bio", phone: "phone", email: "email", website: "website", facebook: "facebook", instagram: "instagram",
  tiktok: "tiktok", linkedin: "linkedin", messenger: "messenger", whatsapp: "whatsapp", viber: "viber",
  address: "address", mapsUrl: "maps_url", googleReviewUrl: "google_review_url", businessHours: "business_hours",
  faq1Question: "faq1_question", faq1Answer: "faq1_answer", faq2Question: "faq2_question",
  faq2Answer: "faq2_answer", faq3Question: "faq3_question", faq3Answer: "faq3_answer", theme: "theme",
  designTheme: "design_theme", primaryColor: "primary_color", background: "background", buttonStyle: "button_style",
};

/**
 * Turns a submitted order into profile columns. Anything the card can't accept
 * is left out and listed in `skipped` so the admin can follow up.
 */
export function orderToProfile(design: Record<string, any>, profileId: string) {
  const fd = new FormData();
  fd.set("profile_id", profileId);
  for (const [from, to] of Object.entries(FIELD_MAP)) {
    let v = typeof design[from] === "string" ? design[from].trim() : "";
    if (TEXT_LIMITS[to]) v = v.slice(0, TEXT_LIMITS[to]);
    fd.set(to, v);
  }
  if (design.plan === "business" && !fd.get("business_name")) fd.set("business_name", String(design.company || "").slice(0, 100));

  const skipped: string[] = [];
  let parsed = parseProfileForm(fd);
  for (const key of Object.keys(parsed.errors)) {
    if (["profile_id", "full_name", "business_name"].includes(key)) continue;
    fd.set(key, "");
    skipped.push(key.replace(/_/g, " "));
  }
  parsed = parseProfileForm(fd);
  return { values: parsed.values as ProfileInput, errors: parsed.errors, skipped };
}

export function productsToMenu(products: unknown): string | null {
  if (!Array.isArray(products)) return null;
  const items = products
    .filter((p: any) => p && typeof p.name === "string" && p.name.trim())
    .map((p: any) => {
      const variants = Array.isArray(p.variants) ? p.variants : [];
      const number = Number(String(p.price ?? "").replace(/[₱,\s]/g, ""));
      return {
        name: p.name,
        description: String(p.description || "").slice(0, 240),
        category: p.category || "Other",
        price: variants.length ? Math.min(...variants.map((v: any) => Number(v.price))) : String(p.price ?? "").trim() && Number.isFinite(number) ? number : p.price || "",
        variants,
        imageUrl: p.imageUrl || "",
      };
    });
  return items.length ? JSON.stringify(items) : null;
}

export async function freeProfileId(db: Db, name: string) {
  let base = slugify(name).slice(0, 20);
  if (base.length < 3) base = `card${base}`;
  for (let i = 1; i < 500; i++) {
    const id = i === 1 ? base : `${base}${i}`;
    const { data, error } = await db.from("profiles").select("id").ilike("profile_id", id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return id;
  }
  return `${base}-${Date.now().toString(36)}`.slice(0, 30);
}

/** The reverse of productsToMenu, for the owner's edit page. Also reads the old "name|price|text" lines. */
export function menuToProducts(raw?: string | null) {
  let list: any[] = [];
  try {
    const parsed = JSON.parse(raw || "[]");
    if (Array.isArray(parsed)) list = parsed;
  } catch {
    list = (raw || "").split(/\r?\n/).map((line) => {
      const [name = "", price = "", description = ""] = line.split("|");
      return { name: name.trim(), price: price.trim(), description: description.trim() };
    }).filter((p) => p.name);
  }
  return list.map((p) => ({
    name: String(p?.name ?? ""),
    description: String(p?.description ?? ""),
    price: String(p?.price ?? ""),
    image: String(p?.imageUrl ?? ""),
    category: p?.category ? String(p.category) : undefined,
    variants: Array.isArray(p?.variants) ? p.variants : [],
  }));
}
