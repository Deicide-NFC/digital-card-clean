import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getPublicProfile } from "@/lib/profiles";
import { parsePayments } from "@/lib/payments";
import { facebookHref, messengerHref, mapsHref } from "@/lib/links";
import { ArrowLeft, Clock, MapPin, MessageCircle, ShoppingBag, Store } from "lucide-react";

export const dynamic = "force-dynamic";

type Props = { params: { profileId: string } };
type StoreItem = { name: string; price: string; category: string; variants: { label: string; price: number }[]; description: string; imageUrl: string };

function readItems(raw?: string | null): StoreItem[] {
  try {
    const parsed = JSON.parse(raw || "[]");
    if (Array.isArray(parsed)) return parsed.slice(0, 80).map((item) => ({
      name: String(item?.name || "").trim(),
      price: String(item?.price ?? "").trim(),
      category: String(item?.category || "Other").trim() || "Other",
      variants: Array.isArray(item?.variants) ? item.variants.slice(0,20).map((v:any) => ({label:String(v.label || v.size || "").trim(),price:Number(v.price)})).filter((v:any) => v.label && Number.isFinite(v.price)) : [],
      description: String(item?.description || "").trim(),
      imageUrl: String(item?.imageUrl || "").trim(),
    })).filter((item) => item.name);
  } catch {
    return (raw || "").split(/\r?\n/).map((line) => {
      const [name = "", price = "", description = ""] = line.split("|");
      return { name: name.trim(), price: price.trim(), category: "Other", variants: [], description: description.trim(), imageUrl: "" };
    }).filter((item) => item.name).slice(0, 80);
  }
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await getPublicProfile(params.profileId);
  const name = p?.business_name || p?.company || p?.full_name || "Business";
  return { title: `${name} | Store`, description: p?.bio || `Explore products and services from ${name}.`, robots: { index: false, follow: false } };
}

export default async function BusinessStorePage({ params }: Props) {
  const p = await getPublicProfile(params.profileId);
  if (!p || p.status !== "active") notFound();
  if (p.profile_type !== "business") redirect(`/c/${p.profile_id}`);

  const name = p.business_name || p.company || p.full_name;
  const items = readItems(p.menu_items);
  const payments = parsePayments(p.payment_info);
  const messenger = p.messenger ? messengerHref(p.messenger) : p.facebook ? facebookHref(p.facebook) : "";
  const map = mapsHref(p);

  return (
    <main className="min-h-screen bg-[#f7f6f2] text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
        <a href={`/c/${p.profile_id}`} className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"><ArrowLeft className="h-4 w-4" /> Digital business card</a>
        <header className="relative mt-4 overflow-hidden rounded-[2rem] bg-[#171717] text-white shadow-xl">
          {p.background_image && <div className="absolute inset-0 bg-cover bg-center opacity-20" style={{ backgroundImage: `url("${p.background_image}")` }} />}
          <div className="relative grid gap-8 p-7 sm:p-12 md:grid-cols-[1fr_auto] md:items-center">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-amber-300">Official business storefront</p>
              <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">{name}</h1>
              {p.bio && <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-relaxed text-white/75">{p.bio}</p>}
              <div className="mt-6 flex flex-wrap gap-3">
                {items.length > 0 && <a href={`/c/${p.profile_id}/order`} className="inline-flex items-center gap-2 rounded-xl bg-amber-300 px-5 py-3 font-bold text-slate-950 hover:bg-amber-200"><ShoppingBag className="h-4 w-4" /> Browse and order</a>}
                {messenger && <a href={messenger} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 font-semibold text-white hover:bg-white/10"><MessageCircle className="h-4 w-4" /> Message us</a>}
              </div>
            </div>
            {p.company_logo && <div className="flex h-32 w-32 items-center justify-center rounded-3xl bg-white p-3 md:h-40 md:w-40"><img src={p.company_logo} alt={`${name} logo`} className="max-h-full max-w-full object-contain" /></div>}
          </div>
        </header>

        {items.length > 0 ? (
          <section className="py-10 sm:py-14" id="products">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">What we offer</p><h2 className="mt-1 text-3xl font-bold">Products & services</h2></div>
              <a href={`/c/${p.profile_id}/order`} className="text-sm font-bold text-amber-800 underline underline-offset-4">View order page</a>
            </div>
            <div className="space-y-9">
              {Object.entries(items.reduce<Record<string, StoreItem[]>>((groups, item) => { (groups[item.category || "Other"] ||= []).push(item); return groups; }, {})).map(([category, categoryItems]) => <section key={category}>
                <h3 className="mb-4 border-b border-slate-200 pb-2 text-xl font-bold">{category}</h3>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {categoryItems.map((item, index) => (
                <article key={`${item.name}-${index}`} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                  {item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-52 w-full object-cover" /> : <div className="flex h-40 items-center justify-center bg-gradient-to-br from-stone-100 to-amber-50"><Store className="h-10 w-10 text-amber-700/50" /></div>}
                  <div className="p-5">
                    <h3 className="text-lg font-bold">{item.name}</h3>
                    {item.description && <p className="mt-2 min-h-10 text-sm leading-relaxed text-slate-600">{item.description}</p>}
                    {(item.variants.length > 0 || item.price) && <p className="mt-4 text-lg font-bold text-amber-800">{item.variants.length ? `₱${Math.min(...item.variants.map(v=>v.price)).toLocaleString("en-PH")} – ₱${Math.max(...item.variants.map(v=>v.price)).toLocaleString("en-PH")}` : (item.price.startsWith("₱") ? item.price : `₱${item.price}`)}</p>}
                  </div>
                </article>
              ))}
                </div>
              </section>)}
            </div>
            <div className="mt-8 text-center"><a href={`/c/${p.profile_id}/order`} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 font-bold text-white hover:bg-slate-700"><ShoppingBag className="h-4 w-4" /> Start an order</a></div>
          </section>
        ) : (
          <section className="py-12"><div className="rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center"><Store className="mx-auto h-8 w-8 text-slate-400" /><h2 className="mt-3 text-xl font-bold">Storefront coming soon</h2><p className="mt-2 text-sm text-slate-600">Contact the business using the details below.</p></div></section>
        )}

        <div className="grid gap-5 pb-12 md:grid-cols-2">
          {(p.address || p.business_hours || map) && <section className="rounded-3xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Visit us</h2>{p.address && <p className="mt-4 flex gap-3 text-sm text-slate-600"><MapPin className="h-5 w-5 shrink-0 text-amber-700" />{p.address}</p>}{p.business_hours && <p className="mt-4 flex gap-3 whitespace-pre-line text-sm text-slate-600"><Clock className="h-5 w-5 shrink-0 text-amber-700" />{p.business_hours}</p>}{map && <a href={map} target="_blank" rel="noreferrer" className="mt-4 inline-block text-sm font-bold text-amber-800 underline">Get directions</a>}</section>}
          {payments.length > 0 && <section className="rounded-3xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Payment methods</h2><p className="mt-1 text-sm text-slate-500">Use the payment details provided by this business and confirm your order directly.</p><div className="mt-4 space-y-3">{payments.map((payment, index) => <div key={`${payment.key}-${index}`} className="rounded-2xl bg-slate-50 p-4"><p className="font-bold capitalize">{payment.key === "bank" ? payment.bank || "Bank transfer" : payment.key}</p><p className="mt-1 text-sm">{payment.name}</p>{payment.number && <p className="text-sm text-slate-600">{payment.number}</p>}{payment.qr && <img src={payment.qr} alt={`${payment.key} payment QR`} className="mt-3 h-40 w-40 rounded-xl object-contain" />}</div>)}</div></section>}
        </div>

        {(p.faq1_question || p.faq2_question || p.faq3_question) && <section className="mb-12 rounded-3xl border border-slate-200 bg-white p-6"><h2 className="text-xl font-bold">Frequently asked questions</h2><div className="mt-4 space-y-3">{[{q:p.faq1_question,a:p.faq1_answer},{q:p.faq2_question,a:p.faq2_answer},{q:p.faq3_question,a:p.faq3_answer}].filter(x => x.q && x.a).map((x,i)=><details key={i} className="border-b border-slate-100 py-3"><summary className="cursor-pointer font-semibold">{x.q}</summary><p className="mt-2 whitespace-pre-line text-sm text-slate-600">{x.a}</p></details>)}</div></section>}
        <footer className="border-t border-slate-200 py-6 text-center text-xs text-slate-500"><a href={`/c/${p.profile_id}`} className="font-semibold text-slate-700">{name} · Digital profile</a><p className="mt-1">Powered by NFC Digital Card</p></footer>
      </div>
    </main>
  );
}
