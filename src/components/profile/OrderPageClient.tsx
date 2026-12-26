"use client";

import { useMemo, useState } from "react";
import { ArrowLeft, MessageCircle, Minus, Plus, ShoppingBag } from "lucide-react";
import type { Profile } from "@/lib/types";
import { messengerHref } from "@/lib/links";

type Variant = { label: string; price: number };
type MenuItem = { id: string; name: string; price: number; variants: Variant[]; category: string; description: string; imageUrl: string };
type Props = { profile: Profile; menuItems: MenuItem[] };
const money = (value: number) => new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP", maximumFractionDigits: 2 }).format(value);

export function OrderPageClient({ profile, menuItems }: Props) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [name, setName] = useState(""); const [phone, setPhone] = useState("");
  const [fulfillment, setFulfillment] = useState("Pickup"); const [address, setAddress] = useState("");
  const [notes, setNotes] = useState(""); const [neededDate, setNeededDate] = useState("");
  const [neededTime, setNeededTime] = useState(""); const [message, setMessage] = useState("");
  const grouped = useMemo(() => menuItems.reduce<Record<string, MenuItem[]>>((acc, item) => { (acc[item.category] ||= []).push(item); return acc; }, {}), [menuItems]);
  const chosen = menuItems.filter(item => (quantities[item.id] || 0) > 0);
  const getVariant = (item: MenuItem) => item.variants.find(v => v.label === selectedVariants[item.id]) || item.variants[0] || null;
  const linePrice = (item: MenuItem) => getVariant(item)?.price ?? item.price;
  const total = chosen.reduce((sum, item) => sum + linePrice(item) * quantities[item.id], 0);
  const contactLink = profile.messenger?.trim() ? messengerHref(profile.messenger.trim()) : "";

  function buildOrder() {
    return [`Hello ${profile.business_name || profile.company || profile.full_name}! I'd like to place an order:`, "", ...chosen.map(item => `${quantities[item.id]} × ${item.name}${getVariant(item) ? ` (${getVariant(item)!.label})` : ""} — ${money(linePrice(item) * quantities[item.id])}`), "", `Estimated total: ${money(total)}`, `Customer: ${name.trim()}`, `Phone: ${phone.trim()}`, `Needed date: ${neededDate || "Not specified"}`, `Needed time: ${neededTime || "Not specified"}`, `Fulfillment: ${fulfillment}`, ...(fulfillment === "Delivery" && address.trim() ? [`Delivery address: ${address.trim()}`] : []), ...(notes.trim() ? [`Notes: ${notes.trim()}`] : []), "", "Please confirm availability, delivery fee, and final total. Thank you!"].join("\n");
  }

  async function sendOrder() {
    setMessage("");
    if (!chosen.length) { setMessage("Please select at least one menu item."); return; }
    if (!name.trim() || !phone.trim()) { setMessage("Please enter your name and phone number."); return; }
    if (fulfillment === "Delivery" && !address.trim()) { setMessage("Please enter your delivery address."); return; }
    if (!profile.messenger?.trim()) {
      setMessage("The business needs to add its Messenger username or direct Messenger link in its profile settings.");
      return;
    }

    const orderText = buildOrder();
    let copied = false;
    // Open a tab synchronously from the button click so mobile browsers are less
    // likely to block the later redirect after clipboard work finishes.
    const messengerTab = window.open("about:blank", "_blank");

    // Try the async clipboard API first, then use the older selection-based fallback.
    try {
      await navigator.clipboard.writeText(orderText);
      copied = true;
    } catch {
      try {
        const textarea = document.createElement("textarea");
        textarea.value = orderText;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    // Do not use navigator.share(): on mobile it opens the generic share/contacts
    // sheet rather than the business's Messenger conversation.
    if (messengerTab) {
      messengerTab.location.href = contactLink;
    } else {
      window.location.href = contactLink;
    }
    setMessage(copied
      ? "Your order was copied. In the business Messenger chat, press and hold the message box, tap Paste, then tap Send."
      : "Messenger is opening. Please copy your order details from the order summary and paste them into the business chat before sending.");
  }

  return <main className="min-h-[100dvh] bg-slate-50 px-4 py-6 text-slate-900 sm:py-10"><div className="mx-auto max-w-3xl">
    <a href={`/c/${profile.profile_id}/store`} className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-950"><ArrowLeft className="h-4 w-4"/> Back to storefront</a>
    <header className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-200"><div className="bg-slate-900 px-6 py-7 text-white"><div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10"><ShoppingBag className="h-6 w-6"/></div><p className="text-xs font-bold uppercase tracking-[0.18em] text-white/65">Online menu</p><h1 className="mt-1 text-3xl font-bold">{profile.business_name || profile.company || profile.full_name}</h1><p className="mt-2 text-sm text-white/75">Choose products, categories and sizes before sending your order.</p></div>
      <div className="space-y-8 p-4 sm:p-6">{Object.entries(grouped).map(([category, items]) => <section key={category}><h2 className="mb-3 border-b border-slate-100 pb-2 text-xl font-bold">{category}</h2><div className="space-y-3">{items.map(item => { const qty = quantities[item.id] || 0; const variant = getVariant(item); return <article key={item.id} className="grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 rounded-2xl border border-slate-200 p-3 sm:grid-cols-[6rem_minmax(0,1fr)_auto] sm:items-center sm:p-4">{item.imageUrl ? <img src={item.imageUrl} alt={item.name} className="h-[4.5rem] w-[4.5rem] rounded-xl object-cover sm:h-24 sm:w-24"/> : <div className="h-[4.5rem] w-[4.5rem] rounded-xl bg-slate-100 sm:h-24 sm:w-24"/>}<div className="min-w-0"><h3 className="font-bold">{item.name}</h3>{item.description && <p className="mt-1 text-sm text-slate-500">{item.description}</p>}{item.variants.length > 0 ? <><label className="mt-2 block text-xs font-semibold text-slate-500">Choose size / option</label><select value={variant?.label || ""} onChange={e=>setSelectedVariants(old=>({...old,[item.id]:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm sm:max-w-56">{item.variants.map(v=><option key={v.label} value={v.label}>{v.label} — {money(v.price)}</option>)}</select></> : <p className="mt-2 font-semibold">{money(item.price)}</p>}<p className="mt-1 text-sm font-bold text-amber-800">{money(linePrice(item))}</p></div><div className="col-span-2 flex items-center justify-end gap-3 sm:col-span-1"><button type="button" aria-label={`Remove one ${item.name}`} onClick={()=>setQuantities(old=>({...old,[item.id]:Math.max(0,(old[item.id]||0)-1)}))} disabled={!qty} className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 disabled:opacity-40"><Minus className="h-4 w-4"/></button><span className="w-5 text-center text-sm font-bold tabular-nums">{qty}</span><button type="button" aria-label={`Add one ${item.name}`} onClick={()=>setQuantities(old=>({...old,[item.id]:(old[item.id]||0)+1}))} className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-white"><Plus className="h-4 w-4"/></button></div></article>;})}</div></section>)}</div>
    </header>
    <section className="mt-5 rounded-3xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6"><div className="flex items-center justify-between border-b border-slate-100 pb-4"><h2 className="text-xl font-bold">Your order</h2><span className="text-sm text-slate-500">{chosen.reduce((n,item)=>n+quantities[item.id],0)} item(s)</span></div>{chosen.length ? <div className="space-y-2 py-4">{chosen.map(item=><div key={item.id} className="flex justify-between gap-4 text-sm"><span>{quantities[item.id]} × {item.name}{getVariant(item) ? ` (${getVariant(item)!.label})` : ""}</span><span className="font-semibold">{money(linePrice(item)*quantities[item.id])}</span></div>)}<div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-bold"><span>Estimated total</span><span>{money(total)}</span></div></div> : <p className="py-4 text-sm text-slate-500">Choose products above to get started.</p>}
      <form className="mt-2 space-y-4" onSubmit={e=>{e.preventDefault();void sendOrder();}}><div><label className="mb-1.5 block text-sm font-semibold">Your name *</label><input required value={name} onChange={e=>setName(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3" placeholder="Full name"/></div><div><label className="mb-1.5 block text-sm font-semibold">Phone number *</label><input required type="tel" value={phone} onChange={e=>setPhone(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3" placeholder="09xx xxx xxxx"/></div><div className="grid gap-4 sm:grid-cols-2"><div><label className="mb-1.5 block text-sm font-semibold">Needed date</label><input type="date" value={neededDate} onChange={e=>setNeededDate(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3"/></div><div><label className="mb-1.5 block text-sm font-semibold">Preferred time</label><input type="time" value={neededTime} onChange={e=>setNeededTime(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3"/></div></div><div><label className="mb-1.5 block text-sm font-semibold">Pickup or delivery?</label><select value={fulfillment} onChange={e=>setFulfillment(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3"><option>Pickup</option><option>Delivery</option></select></div>{fulfillment==="Delivery"&&<div><label className="mb-1.5 block text-sm font-semibold">Delivery address *</label><textarea required rows={2} value={address} onChange={e=>setAddress(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3"/></div>}<div><label className="mb-1.5 block text-sm font-semibold">Notes (optional)</label><textarea rows={2} value={notes} onChange={e=>setNotes(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3.5 py-3"/></div>{message&&<p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{message}</p>}<button type="submit" disabled={!menuItems.length} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 font-bold text-white disabled:opacity-50"><MessageCircle className="h-5 w-5"/> Copy order &amp; open Messenger</button></form>
    </section><p className="px-4 pb-6 pt-6 text-center text-xs text-slate-500">Messenger does not allow websites to send a message automatically. Paste the copied order into the business chat and tap Send. The business confirms availability and final price by replying.</p>
  </div></main>;
}
