import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { saveImage } from "@/lib/card-images";
import { profileByEditToken } from "@/lib/edit-links";
import { DAY_SECONDS, takeLimit } from "@/lib/guard";
import { parsePayments } from "@/lib/payments";
import { menuToProducts, orderToProfile, productsToMenu } from "@/lib/publish";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Profile } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 12 * 1024 * 1024;
/* eslint-disable @typescript-eslint/no-explicit-any */
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

/** The private token is the only credential, so everything here is scoped to that one profile. */
export async function POST(request: Request) {
  let body: any;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_REQUEST_BYTES) return fail("Your photos are too large together.", 413);
    body = JSON.parse(raw);
  } catch {
    return fail("Please submit a valid form.");
  }

  try {
    const profile = (await profileByEditToken(str(body?.token, 64))) as Profile | null;
    if (!profile || profile.status !== "active") return fail("This edit link isn't active.", 403);
    const design = body.design && typeof body.design === "object" ? body.design : null;
    if (!design || !str(design.fullName, 100)) return fail("Please enter your full name.");

    // Check the text before uploading anything.
    const { values, errors, skipped } = orderToProfile({ ...design, plan: profile.profile_type }, profile.profile_id);
    if (Object.keys(errors).length) return fail(Object.values(errors)[0]);
    if (skipped.length) return fail(`Please check these fields: ${skipped.join(", ")}.`);

    const payments: any[] = Array.isArray(design.paymentMethods) ? design.paymentMethods : [];
    const products: any[] = Array.isArray(design.products) ? design.products : [];
    if (payments.length > 10) return fail("You can add up to 10 payment accounts.");
    if (products.length > 80) return fail("You can add up to 80 products.");
    for (const p of payments) {
      if (!["gcash", "maya", "bank"].includes(p?.key)) return fail("One of the payment methods is invalid.");
      if (!str(p.name, 100) || (!str(p.number, 80) && !p.qr)) return fail("Each payment method needs an account name and a number or QR code.");
    }

    if ((await takeLimit(`edit:${profile.id}`, 30, DAY_SECONDS)) === false) {
      return fail("You've saved many times today. Please try again tomorrow.", 429);
    }

    const db = createAdminClient();
    // An image is either newly uploaded, or a link this card already has. Anything else is dropped.
    const owned = new Set(
      [profile.profile_photo, profile.company_logo,
        ...parsePayments(profile.payment_info).map((p) => p.qr),
        ...menuToProducts(profile.menu_items).map((p) => p.image)].filter(Boolean),
    );
    const stamp = Date.now();
    let uploadError = "";
    const image = async (value: unknown, name: string) => {
      if (typeof value !== "string" || !value) return "";
      if (!value.startsWith("data:")) return owned.has(value) ? value : "";
      const saved = await saveImage(db, value, `${profile.profile_id}/${name}-${stamp}`);
      if (saved.error) uploadError = saved.error;
      return saved.url ?? "";
    };

    const photo = await image(design.profilePhoto, "photo");
    const logo = await image(design.companyLogo, "logo");
    const paymentMethods = [];
    for (let i = 0; i < payments.length; i++) {
      const p = payments[i];
      paymentMethods.push({ key: p.key, bank: str(p.bank, 100), name: str(p.name, 100), number: str(p.number, 80), qr: await image(p.qr, `payment-${i + 1}`) });
    }
    const cleanProducts = [];
    for (let i = 0; i < products.length; i++) {
      const p = products[i] ?? {};
      if (!str(p.name, 100)) continue;
      cleanProducts.push({
        name: str(p.name, 100), description: str(p.description, 240), price: str(p.price, 40), category: str(p.category, 40) || "Other",
        variants: Array.isArray(p.variants) ? p.variants.slice(0, 20).map((v: any) => ({ label: str(v?.label, 40), price: Number(v?.price) })).filter((v: any) => v.label && Number.isFinite(v.price) && v.price >= 0) : [],
        imageUrl: await image(p.image, `menu-${i + 1}`),
      });
    }
    if (uploadError) return fail(uploadError);

    const { profile_id: _id, menu_items: _menu, ...editable } = values;
    void _id; void _menu;
    const business = profile.profile_type === "business";
    const { error } = await db.from("profiles").update({
      ...editable,
      profile_photo: photo || null,
      company_logo: logo || null,
      payment_info: paymentMethods.length ? JSON.stringify(paymentMethods) : null,
      ...(business ? { menu_items: productsToMenu(cleanProducts) } : {}),
    }).eq("id", profile.id);
    if (error) throw new Error(error.message);

    revalidatePath("/admin", "layout");
    return NextResponse.json({
      ok: true, photo, logo, paymentMethods,
      products: cleanProducts.map(({ imageUrl, ...p }) => ({ ...p, image: imageUrl })),
    });
  } catch (error) {
    console.error("Card edit error:", error instanceof Error ? error.message : "unknown error");
    return fail("Could not save your changes. Please try again.", 503);
  }
}
