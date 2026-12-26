import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProfile } from "@/lib/profiles";
import { OrderPageClient } from "@/components/profile/OrderPageClient";

export const dynamic = "force-dynamic";
type Props = { params: { profileId: string } };
type Variant = { label: string; price: number };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const profile = await getPublicProfile(params.profileId);
  return { title: profile ? `Order from ${profile.business_name || profile.company || profile.full_name}` : "Order", robots: { index: false, follow: false } };
}

export default async function BusinessOrderPage({ params }: Props) {
  const profile = await getPublicProfile(params.profileId);
  if (!profile || profile.status !== "active") notFound();
  if (profile.profile_type !== "business") redirect(`/c/${profile.profile_id}`);
  let rawItems: any[] = [];
  try { const parsed = JSON.parse(profile.menu_items || "[]"); if (Array.isArray(parsed)) rawItems = parsed; }
  catch { rawItems = (profile.menu_items || "").split(/\r?\n/).map((line) => { const [name="", price="", description=""] = line.split("|"); return { name, price, description }; }); }
  const menuItems = rawItems.slice(0, 80).map((item, index) => {
    const name = String(item.name || "").trim();
    const variants: Variant[] = Array.isArray(item.variants) ? item.variants.slice(0, 20).map((v: any) => ({ label: String(v.label || v.size || "").trim(), price: Number(v.price) })).filter((v: Variant) => v.label && Number.isFinite(v.price) && v.price >= 0) : [];
    const price = Number(String(item.price ?? "").replace(/[₱,\s]/g, ""));
    if (!name || (!variants.length && (!Number.isFinite(price) || price < 0))) return null;
    return { id: `${index}-${name}`, name, price: variants.length ? variants[0].price : price, variants, category: String(item.category || "Other").trim() || "Other", description: String(item.description || "").trim(), imageUrl: String(item.imageUrl || "") };
  }).filter((item): item is { id: string; name: string; price: number; variants: Variant[]; category: string; description: string; imageUrl: string } => !!item);
  return <OrderPageClient profile={profile} menuItems={menuItems} />;
}
