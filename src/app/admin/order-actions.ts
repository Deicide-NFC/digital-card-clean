"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureEditToken } from "@/lib/edit-links";
import { freeProfileId, orderToProfile, productsToMenu } from "@/lib/publish";

const PAYMENT_STATUSES = ["pending", "verified", "rejected", "free"] as const;
const ORDER_STATUSES = ["pending", "in_production", "completed", "cancelled"] as const;

export async function updateCardOrderAction(formData: FormData): Promise<void> {
  if (!(await getAdminUser())) throw new Error("You are not signed in as an administrator.");

  const id = formData.get("id");
  const paymentStatus = formData.get("payment_status");
  const orderStatus = formData.get("order_status");

  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)) {
    throw new Error("Invalid order ID.");
  }
  if (typeof paymentStatus !== "string" || !PAYMENT_STATUSES.includes(paymentStatus as typeof PAYMENT_STATUSES[number])) {
    throw new Error("Invalid payment status.");
  }
  if (typeof orderStatus !== "string" || !ORDER_STATUSES.includes(orderStatus as typeof ORDER_STATUSES[number])) {
    throw new Error("Invalid order status.");
  }

  const db = createAdminClient();
  const { error } = await db.from("card_orders").update({
    payment_status: paymentStatus,
    order_status: orderStatus,
  }).eq("id", id);

  if (error) throw new Error(`Could not update order: ${error.message}`);
  revalidatePath("/admin/orders");
  revalidatePath("/admin");
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f-]{27}$/i;

/** One click: turn a submitted design into a live card. */
export async function publishOrderAction(formData: FormData): Promise<void> {
  if (!(await getAdminUser())) throw new Error("You are not signed in as an administrator.");
  const id = formData.get("id");
  if (typeof id !== "string" || !UUID_RE.test(id)) throw new Error("Invalid order ID.");
  const back = (query: string) => redirect(`/admin/orders?view=all&${query}#order-${id}`);

  const db = createAdminClient();
  const { data: order, error } = await db.from("card_orders").select("*").eq("id", id).maybeSingle();
  if (error || !order) throw new Error("Could not load the order.");
  if (order.profile_uuid) back("done=1");
  // Paid orders must be checked against the real account first.
  if (!order.is_free && order.payment_status !== "verified") back("problem=unpaid");
  if (order.order_status === "cancelled") back("problem=cancelled");
  if (!("profile_uuid" in order)) back("problem=migration");

  const design = (order.design ?? {}) as Record<string, unknown>;
  const name = String((order.plan === "business" && (design.businessName || design.company)) || design.fullName || "");
  const profileId = await freeProfileId(db, name);
  const { values, errors, skipped } = orderToProfile({ ...design, plan: order.plan }, profileId);
  if (Object.keys(errors).length) back(`problem=${encodeURIComponent(Object.values(errors)[0])}`);

  const payments = Array.isArray(design.paymentMethods) && design.paymentMethods.length ? JSON.stringify(design.paymentMethods) : null;
  const { data: profile, error: insertError } = await db.from("profiles").insert({
    ...values,
    menu_items: order.plan === "business" ? productsToMenu(design.products) : null,
    profile_photo: design.profilePhoto || null,
    company_logo: design.companyLogo || null,
    payment_info: payments,
    status: "active",
  }).select("id").single();
  if (insertError || !profile) back(`problem=${encodeURIComponent(insertError?.message ?? "Could not create the card.")}`);

  // Claim the order; if a double-click got there first, remove the extra card.
  const { data: claimed } = await db.from("card_orders")
    .update({ profile_uuid: profile!.id, order_status: order.is_free ? "completed" : "in_production" })
    .eq("id", id).is("profile_uuid", null).select("id");
  if (!claimed?.length) {
    await db.from("profiles").delete().eq("id", profile!.id);
    back("done=1");
  }
  await ensureEditToken(profile!.id);

  revalidatePath("/admin", "layout");
  back(skipped.length ? `skipped=${encodeURIComponent(skipped.join(", "))}` : "done=1");
}

/** Create the owner's private edit link, or replace it so the old one stops working. */
export async function editLinkAction(formData: FormData): Promise<void> {
  if (!(await getAdminUser())) throw new Error("You are not signed in as an administrator.");
  const id = formData.get("profile_uuid");
  if (typeof id !== "string" || !UUID_RE.test(id)) throw new Error("Invalid profile ID.");
  await ensureEditToken(id, formData.get("reset") === "1");
  revalidatePath("/admin", "layout");
}
