import type { Metadata } from "next";
import CardOrderBuilder, { type EditInitial } from "@/app/order/CardOrderBuilder";
import { profileByEditToken } from "@/lib/edit-links";
import { parsePayments } from "@/lib/payments";
import { menuToProducts } from "@/lib/publish";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";
// no-referrer: the private token in the address must not leak to sites the preview loads or links to.
export const metadata: Metadata = { title: "Edit your card", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function EditCardPage({ params }: { params: { token: string } }) {
  const p = (await profileByEditToken(params.token)) as Profile | null;
  if (!p || p.status !== "active") {
    return (
      <main className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-2xl font-bold">This edit link isn&apos;t active.</h1>
        <p className="mt-3 text-slate-600">Please ask the person who made your card for a new one.</p>
      </main>
    );
  }
  const v = (x?: string | null) => x ?? "";
  const initial: EditInitial = {
    plan: p.profile_type,
    photo: v(p.profile_photo),
    logo: v(p.company_logo),
    products: menuToProducts(p.menu_items),
    paymentMethods: parsePayments(p.payment_info),
    design: {
      fullName: p.full_name, jobTitle: v(p.job_title), company: v(p.company), businessName: v(p.business_name),
      bio: v(p.bio), phone: v(p.phone), email: v(p.email), website: v(p.website), facebook: v(p.facebook),
      instagram: v(p.instagram), tiktok: v(p.tiktok), linkedin: v(p.linkedin), messenger: v(p.messenger),
      whatsapp: v(p.whatsapp), viber: v(p.viber), address: v(p.address), mapsUrl: v(p.maps_url),
      googleReviewUrl: v(p.google_review_url), businessHours: v(p.business_hours),
      faq1Question: v(p.faq1_question), faq1Answer: v(p.faq1_answer), faq2Question: v(p.faq2_question),
      faq2Answer: v(p.faq2_answer), faq3Question: v(p.faq3_question), faq3Answer: v(p.faq3_answer),
      theme: p.theme, designTheme: p.design_theme, primaryColor: p.primary_color, background: p.background,
      buttonStyle: p.button_style,
    },
  };
  return <CardOrderBuilder editToken={params.token} initial={initial} />;
}
