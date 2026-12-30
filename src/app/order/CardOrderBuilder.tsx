"use client";

import { useMemo, useState } from "react";
import type { ChangeEvent, FormEvent, ReactNode } from "react";
import { BACKGROUND_OPTIONS, BUTTON_OPTIONS, COLOR_PRESETS, DESIGN_THEME_OPTIONS, THEME_OPTIONS } from "@/lib/theme";
import { ProfileCard } from "@/components/profile/ProfileCard";
import type { Profile } from "@/lib/types";
import type { PayEntry } from "@/lib/payments";

type Plan = "personal" | "business";
export type Design = {
  fullName: string; jobTitle: string; company: string; businessName: string; bio: string;
  phone: string; email: string; website: string; facebook: string; instagram: string;
  tiktok: string; linkedin: string; messenger: string; whatsapp: string; viber: string;
  address: string; mapsUrl: string; googleReviewUrl: string; businessHours: string;
  faq1Question: string; faq1Answer: string; faq2Question: string; faq2Answer: string;
  faq3Question: string; faq3Answer: string; theme: string; designTheme: string;
  primaryColor: string; background: string; buttonStyle: string;
};
export type BuilderProduct = { name: string; description: string; price: string; image: string; category?: string; variants?: { label: string; price: number }[] };
export type EditInitial = { plan: Plan; design: Design; photo: string; logo: string; products: BuilderProduct[]; paymentMethods: PayEntry[] };
type Props = { freeCode?: string; editToken?: string; initial?: EditInitial };
const prices: Record<Plan, number> = { personal: 99, business: 149 };
const emptyDesign: Design = {
  fullName: "", jobTitle: "", company: "", businessName: "", bio: "", phone: "", email: "",
  website: "", facebook: "", instagram: "", tiktok: "", linkedin: "", messenger: "", whatsapp: "",
  viber: "", address: "", mapsUrl: "", googleReviewUrl: "", businessHours: "", faq1Question: "",
  faq1Answer: "", faq2Question: "", faq2Answer: "", faq3Question: "", faq3Answer: "",
  theme: "light", designTheme: "obsidian-gold", primaryColor: "#c9a646", background: "gradient",
  buttonStyle: "rounded",
};
const input = "w-full rounded-xl border border-line bg-white px-3.5 py-3 text-base sm:text-sm text-ink placeholder:text-slate-400 focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20";
const label = "mb-1.5 block text-sm font-semibold text-ink";
function hints(type: string, title: string) {
  const t = title.toLowerCase();
  if (type === "email" || t.includes("email")) return { inputMode: "email" as const, autoComplete: "email", autoCapitalize: "none" };
  if (type === "tel" || /phone|whatsapp|viber/.test(t)) return { inputMode: "tel" as const, autoComplete: "tel" };
  if (type === "url" || /url|link|website/.test(t)) return { inputMode: "url" as const, autoCapitalize: "none", spellCheck: false };
  if (t.startsWith("full name")) return { autoComplete: "name", autoCapitalize: "words" };
  return {};
}
function Field({ title, value, onChange, placeholder = "", type = "text" }: { title: string; value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <label className="block"><span className={label}>{title}</span><input className={input} type={type} {...hints(type, title)} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} /></label>;
}
function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-6"><h2 className="font-display text-lg font-semibold text-ink">{title}</h2>{description && <p className="mt-1 text-sm text-slate-500">{description}</p>}<div className="mt-5 grid gap-4 sm:grid-cols-2">{children}</div></section>;
}
function ImageUpload({ title, image, onImage, square = false }: { title: string; image: string; onImage: (value: string) => void; square?: boolean }) {
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) { alert("Please choose a JPG, PNG, or WebP image."); e.target.value = ""; return; }
    if (file.size > 5 * 1024 * 1024) { alert("Please choose an image smaller than 5 MB."); e.target.value = ""; return; }
    const reader = new FileReader();
    reader.onload = () => {
      const source = String(reader.result || "");
      const img = new Image();
      img.onload = () => {
        const maxSide = 1000;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) { alert("Could not process this image. Please try another image."); return; }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        let out = canvas.toDataURL("image/webp", 0.78);
        // iPhone/Safari can't write WebP and silently returns a much larger PNG.
        if (!out.startsWith("data:image/webp")) out = file.type === "image/png" && out.length < 900_000 ? out : canvas.toDataURL("image/jpeg", 0.8);
        onImage(out);
      };
      img.onerror = () => alert("Could not read this image. Please try another image.");
      img.src = source;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };
  return <div><span className={label}>{title}</span><div className="flex items-center gap-4"><div className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden border border-dashed border-line bg-mist ${square ? "rounded-xl" : "rounded-full"}`}>{image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <span className="px-2 text-center text-xs text-slate-400">No image</span>}</div><div className="space-y-2"><label className="inline-block cursor-pointer rounded-lg border border-line bg-white px-3 py-2 text-sm font-semibold hover:bg-mist">{image ? "Replace image" : "Upload image"}<input className="hidden" type="file" accept="image/jpeg,image/png,image/webp" onChange={change} /></label>{image && <button type="button" className="ml-2 rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50" onClick={() => onImage("")}>Remove</button>}<p className="text-xs text-slate-500">JPG, PNG, or WebP; max 5 MB.</p></div></div></div>;
}

export default function CardOrderBuilder({ freeCode, editToken, initial }: Props = {}) {
  // "order" = paid checkout, "free" = invite link, "edit" = owner updating a published card.
  const mode = editToken ? "edit" : freeCode ? "free" : "order";
  const paid = mode === "order";
  const [done, setDone] = useState(false);
  const [plan, setPlan] = useState<Plan>(initial?.plan ?? "personal");
  const [d, setD] = useState<Design>(initial?.design ?? emptyDesign);
  const [photo, setPhoto] = useState(initial?.photo ?? "");
  const [logo, setLogo] = useState(initial?.logo ?? "");
  const [products, setProducts] = useState<BuilderProduct[]>(initial?.products ?? []);
  const [paymentMethods, setPaymentMethods] = useState<PayEntry[]>(initial?.paymentMethods ?? []);
  const [paymentReference, setPaymentReference] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");
  const [showPreview, setShowPreview] = useState(false);
  const update = (key: keyof Design, value: string) => setD(old => ({ ...old, [key]: value }));
  const profile = useMemo(() => ({
    id: "preview", profile_id: "preview", profile_type: plan, business_name: d.businessName || d.company || null,
    full_name: d.fullName || "Your name", job_title: d.jobTitle || null, company: d.company || null, bio: d.bio || null,
    profile_photo: photo || null, company_logo: logo || null, phone: d.phone || null, email: d.email || null,
    website: d.website || null, facebook: d.facebook || null, instagram: d.instagram || null, tiktok: d.tiktok || null,
    linkedin: d.linkedin || null, messenger: d.messenger || null, whatsapp: d.whatsapp || null, viber: d.viber || null,
    address: d.address || null, maps_url: d.mapsUrl || null, google_review_url: d.googleReviewUrl || null,
    business_hours: d.businessHours || null,
    menu_items: JSON.stringify(products.filter(p => p.name.trim()).map(p => ({name:p.name,description:p.description,price:p.price,imageUrl:p.image}))),
    faq1_question:d.faq1Question||null, faq1_answer:d.faq1Answer||null, faq2_question:d.faq2Question||null,
    faq2_answer:d.faq2Answer||null, faq3_question:d.faq3Question||null, faq3_answer:d.faq3Answer||null,
    theme: d.theme, design_theme:d.designTheme, primary_color:d.primaryColor, background:d.background,
    button_style:d.buttonStyle, payment_info: JSON.stringify(paymentMethods), status:"active", created_at:"", updated_at:"",
  } as unknown as Profile), [plan,d,photo,logo,products,paymentMethods]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setMessage("");
    if (!d.fullName.trim()) { setMessage("Please enter your full name."); return; }
    if (mode !== "edit" && !customerEmail.includes("@")) { setMessage("Please enter your email."); return; }
    if (paid && !paymentReference.trim()) { setMessage("Please enter your payment reference."); return; }
    if (plan === "business" && !(d.businessName.trim() || d.company.trim())) { setMessage("Please enter your business or company name."); return; }
    setSubmitting(true);
    const companyWebsite = String(new FormData(e.currentTarget).get("companyWebsite") ?? "");
    try {
      const res = await fetch(mode === "edit" ? "/api/edit-card" : "/api/card-orders", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({
        plan, customerEmail, paymentReference, companyWebsite, freeCode, token: editToken,
        design: { fullName:d.fullName, title:d.jobTitle, company: mode === "edit" ? d.company : d.company || d.businessName, businessName:d.businessName,
          phone:d.phone, email:d.email, website:d.website, facebook:d.facebook, instagram:d.instagram, tiktok:d.tiktok,
          linkedin:d.linkedin, messenger:d.messenger, whatsapp:d.whatsapp, viber:d.viber, bio:d.bio, address:d.address,
          mapsUrl:d.mapsUrl, googleReviewUrl:d.googleReviewUrl, businessHours:d.businessHours,
          faq1Question:d.faq1Question, faq1Answer:d.faq1Answer, faq2Question:d.faq2Question, faq2Answer:d.faq2Answer,
          faq3Question:d.faq3Question, faq3Answer:d.faq3Answer, designTheme:d.designTheme, theme:d.theme,
          buttonStyle:d.buttonStyle, background:d.background, primaryColor:d.primaryColor,
          profilePhoto:photo, companyLogo:logo, products, paymentMethods
        }
      })});
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error || (res.status === 413 ? "Your photos are too large together. Please remove some or use smaller ones." : "Something went wrong. Please try again."));
      if (mode === "edit") {
        // Swap freshly uploaded images for their saved links so saving again doesn't re-upload them.
        setPhoto(data.photo); setLogo(data.logo); setProducts(data.products); setPaymentMethods(data.paymentMethods);
        setMessage("Saved. Your card is already updated.");
        return;
      }
      if (mode === "free") {
        setDone(true);
        setMessage(`Sent! Your card is waiting for approval. You'll get your link once it's ready. Reference: ${data.orderNumber}`);
        return;
      }

      const emailStatus = data.emailSent
        ? " Admin email notification sent."
        : ` WARNING: Your order is saved, but the admin email notification was not confirmed. ${data.emailError || data.emailWarning || "Please check the Resend configuration."}`;
      setMessage(`Order submitted: ${data.orderNumber}. Your payment is pending manual verification.${emailStatus}`);
    } catch (err) { setMessage(err instanceof Error ? err.message : "Could not submit order."); }
    finally { setSubmitting(false); }
  };
  const textField = (title: string, key: keyof Design, placeholder = "", type = "text") => <Field title={title} value={d[key]} onChange={v => update(key,v)} placeholder={placeholder} type={type} />;
  return <main className="min-h-screen bg-mist text-ink"><header className="border-b border-line bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6"><div className="font-display text-lg font-bold tracking-wide">NFC DIGITAL CARD</div><span className="text-xs font-semibold uppercase tracking-widest text-slate-500">{paid ? "Order builder" : mode === "free" ? "Card maker" : "My card"}</span></div></header>
  <div className="mx-auto max-w-7xl px-4 pt-6 pb-28 sm:px-6 lg:py-8"><div className="mb-7"><p className="text-xs font-bold uppercase tracking-[.2em] text-brand">Made for you</p><h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{mode === "edit" ? "Edit your card" : "Design your card"}</h1><p className="mt-2 max-w-2xl text-sm text-slate-600">{paid ? "Customize your details, photos, links, payment methods, and theme. The preview shows your digital profile only; physical NFC cards use the current standard stock color." : "Add your details, photos, links, and pick a theme. The preview shows how your card will look."}</p></div>
  <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,.85fr)]"><form onSubmit={submit} className="space-y-5">
    <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true"><label>Leave this field empty<input name="companyWebsite" type="text" tabIndex={-1} autoComplete="off" /></label></div>
    {mode !== "edit" && <Section title="1. Choose your plan" description="Choose the card type that fits you."><div className="sm:col-span-2 grid grid-cols-2 gap-3">{(["personal","business"] as Plan[]).map(p => <button key={p} type="button" onClick={()=>setPlan(p)} className={`rounded-2xl border p-4 text-left transition ${plan===p?"border-brand bg-brand-soft ring-2 ring-brand/15":"border-line hover:bg-mist"}`}><span className="block font-semibold capitalize">{p} ID</span>{paid && <span className="mt-1 block text-2xl font-extrabold">₱{prices[p]}</span>}<span className="mt-1 block text-xs text-slate-500">{p==="personal"?"For personal contact details":"For business identity and information"}</span></button>)}</div></Section>}
    <Section title="2. Profile images" description="Add a profile photo and an optional company or personal brand logo."><ImageUpload title="Profile photo" image={photo} onImage={setPhoto}/><ImageUpload title="Company / personal logo (optional)" image={logo} onImage={setLogo} square/></Section>
    <Section title="3. Card details" description="These details appear on your digital card.">{textField("Full name *","fullName","Your full name")}{textField("Job title","jobTitle","e.g. Dentist")}{textField("Company","company","Company name")}{plan==="business" && textField("Business name *","businessName","Business name")}<div className="sm:col-span-2"><label className="block"><span className={label}>Short bio</span><textarea className={input} rows={3} maxLength={500} value={d.bio} onChange={e=>update("bio",e.target.value)} placeholder="A short introduction"/></label></div>{textField("Phone","phone","+63...","tel")}{textField("Email on card","email","name@example.com","email")}{textField("Website","website","https://...")}</Section>
    <Section title="4. Social and contact buttons" description="Only links you fill in will appear on the preview.">{textField("Facebook URL","facebook","https://facebook.com/...")}{textField("Instagram URL","instagram","https://instagram.com/...")}{textField("Messenger link","messenger","https://m.me/...")}{textField("TikTok URL","tiktok","https://tiktok.com/@...")}{textField("LinkedIn URL","linkedin","https://linkedin.com/in/...")}{textField("WhatsApp number or link","whatsapp","+63... or https://wa.me/...")}{textField("Viber number or link","viber","+63... or Viber link")}</Section>
    <Section title="5. Payment methods on your digital card" description="Add multiple GCash, Maya, and bank accounts. Only the methods you add will appear on your published digital profile.">
      {paymentMethods.map((method, index) => <div key={index} className="sm:col-span-2 rounded-xl border border-line p-4 space-y-3">
        <div className="flex items-center justify-between gap-3"><strong className="text-sm">Payment account {index + 1}</strong><button type="button" onClick={() => setPaymentMethods(old => old.filter((_, i) => i !== index))} className="text-sm font-semibold text-red-600">Remove</button></div>
        <label className="block"><span className={label}>Payment provider</span><select className={input} value={method.key} onChange={e => setPaymentMethods(old => old.map((x,i) => i === index ? {...x,key:e.target.value,bank:e.target.value === "bank" ? (x.bank || "") : ""} : x))}><option value="gcash">GCash</option><option value="maya">Maya</option><option value="bank">Bank account</option></select></label>
        {method.key === "bank" && <Field title="Bank name" value={method.bank || ""} onChange={v => setPaymentMethods(old => old.map((x,i) => i === index ? {...x,bank:v} : x))} placeholder="e.g. BPI, BDO, Metrobank"/>}
        <Field title="Account holder name" value={method.name} onChange={v => setPaymentMethods(old => old.map((x,i) => i === index ? {...x,name:v} : x))} placeholder="Name registered to the account"/>
        <Field title="Account number / mobile number" value={method.number} onChange={v => setPaymentMethods(old => old.map((x,i) => i === index ? {...x,number:v} : x))} placeholder="Account or mobile number"/>
        <div><ImageUpload title="Payment QR (optional)" image={method.qr || ""} onImage={v => setPaymentMethods(old => old.map((x,i) => i === index ? {...x,qr:v} : x))} square/></div>
      </div>)}
      <div className="sm:col-span-2"><button type="button" disabled={paymentMethods.length >= 10} onClick={() => setPaymentMethods(old => [...old,{key:"gcash",name:"",number:"",qr:""}])} className="w-full rounded-xl border border-dashed border-line px-4 py-3 text-sm font-bold text-brand disabled:opacity-50">+ Add payment account ({paymentMethods.length}/10)</button><p className="mt-2 text-xs text-slate-500">Up to 10 accounts. Add a name and either an account number or a QR code for each entry. You can add more than one account for the same provider.</p></div>
    </Section>
    <Section title="6. Themes and appearance" description="Browse the digital profile styles. Selecting a theme updates the live profile preview; no physical card mockup is shown."><div className="sm:col-span-2"><span className={label}>Digital theme gallery</span><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{DESIGN_THEME_OPTIONS.map(o=>{const palettes:Record<string,{bg:string;surface:string;accent:string;muted:string}>={classic:{bg:"#f1f5f9",surface:"#ffffff",accent:"#2347f0",muted:"#94a3b8"},"obsidian-gold":{bg:"#101010",surface:"#202020",accent:"#c9a646",muted:"#777777"},"royal-prestige":{bg:"#171329",surface:"#28213f",accent:"#b99aff",muted:"#8d84a6"},"ivory-minimal":{bg:"#f5f0e7",surface:"#fffdf8",accent:"#9a7950",muted:"#b7aa98"},"emerald-luxe":{bg:"#102a25",surface:"#1b4036",accent:"#45b58b",muted:"#71998b"},titanium:{bg:"#202832",surface:"#303d4b",accent:"#a9b7c8",muted:"#8493a2"},"artisan-classic":{bg:"#f2e8dc",surface:"#fff8ef",accent:"#8d4e2e",muted:"#b49a82"},"sakura-pink":{bg:"#fdf0f3",surface:"#fffafb",accent:"#b83264",muted:"#85596a"},"ocean-breeze":{bg:"#eef7fb",surface:"#ffffff",accent:"#0b6e99",muted:"#4a6b7c"},"sunset-glow":{bg:"#2a1220",surface:"#3b1c2b",accent:"#ff9466",muted:"#e3b7aa"},"midnight-neon":{bg:"#070b14",surface:"#111827",accent:"#22d3ee",muted:"#93a9c4"},"matcha":{bg:"#f1f4e8",surface:"#fbfcf5",accent:"#55742f",muted:"#5e6b4c"},"lavender-soft":{bg:"#f4f1fc",surface:"#ffffff",accent:"#6d4fc4",muted:"#665b85"},"mocha":{bg:"#201713",surface:"#2e221c",accent:"#d3a276",muted:"#c9ae9b"},"monochrome":{bg:"#ffffff",surface:"#f5f5f5",accent:"#111111",muted:"#595959"}};const c=palettes[o.value]||palettes.classic;return <button type="button" key={o.value} aria-pressed={d.designTheme===o.value} onClick={()=>update("designTheme",o.value)} className={`rounded-xl border p-2 text-left transition ${d.designTheme===o.value?"border-brand ring-2 ring-brand/20":"border-line hover:border-brand/50"}`}><div className="rounded-lg p-3" style={{backgroundColor:c.bg}}><div className="flex items-center gap-2"><span className="h-7 w-7 rounded-full" style={{backgroundColor:c.accent}}/><div className="min-w-0 flex-1"><div className="h-1.5 w-3/4 rounded-full" style={{backgroundColor:c.surface}}/><div className="mt-1 h-1 w-1/2 rounded-full" style={{backgroundColor:c.muted}}/></div></div><div className="mt-3 rounded-lg p-2" style={{backgroundColor:c.surface}}><div className="h-1.5 w-2/3 rounded-full" style={{backgroundColor:c.accent}}/><div className="mt-2 h-1 w-full rounded-full" style={{backgroundColor:c.muted}}/><div className="mt-1 h-1 w-4/5 rounded-full" style={{backgroundColor:c.muted}}/></div><div className="mt-2 h-5 rounded-md" style={{backgroundColor:c.accent}}/></div><span className="mt-2 block text-sm font-semibold">{o.label}</span><span className="text-xs text-slate-500">{d.designTheme===o.value?"Selected · live preview":"Tap to preview"}</span></button>})}</div></div><div className="sm:col-span-2"><span className={label}>Accent color</span><div className="flex flex-wrap gap-2">{COLOR_PRESETS.map(c=><button type="button" aria-label={`Set accent ${c}`} key={c} onClick={()=>update("primaryColor",c)} className={`h-9 w-9 rounded-full border-2 ${d.primaryColor===c?"border-ink ring-2 ring-brand/20":"border-white"}`} style={{backgroundColor:c}}/>)}<input aria-label="Custom accent color" type="color" value={d.primaryColor} onChange={e=>update("primaryColor",e.target.value)} className="h-9 w-12 cursor-pointer rounded border border-line"/></div></div><div><span className={label}>Card mode</span><div className="flex flex-wrap gap-2">{THEME_OPTIONS.map(o=><button key={o.value} type="button" onClick={()=>update("theme",o.value)} className={`rounded-lg border px-3 py-2 text-sm ${d.theme===o.value?"border-brand bg-brand-soft":"border-line"}`}>{o.label}</button>)}</div></div><div><span className={label}>Background style</span><div className="flex flex-wrap gap-2">{BACKGROUND_OPTIONS.map(o=><button key={o.value} type="button" onClick={()=>update("background",o.value)} className={`rounded-lg border px-3 py-2 text-sm ${d.background===o.value?"border-brand bg-brand-soft":"border-line"}`}>{o.label}</button>)}</div></div><div className="sm:col-span-2"><span className={label}>Button shape</span><div className="flex flex-wrap gap-2">{BUTTON_OPTIONS.map(o=><button key={o.value} type="button" onClick={()=>update("buttonStyle",o.value)} className={`rounded-lg border px-3 py-2 text-sm ${d.buttonStyle===o.value?"border-brand bg-brand-soft":"border-line"}`}>{o.label}</button>)}</div></div></Section>
    {plan==="business" && <><Section title="7. Business information" description="Optional information shown on a business card.">{textField("Address","address","Business address")}{textField("Map link","mapsUrl","https://maps.google.com/...")}{textField("Google review link","googleReviewUrl","https://...")}<div className="sm:col-span-2"><label className="block"><span className={label}>Business hours</span><textarea className={input} rows={3} value={d.businessHours} onChange={e=>update("businessHours",e.target.value)} placeholder="Mon–Sat, 9 AM–6 PM"/></label></div></Section>
    <Section title="8. Menu / products" description="Add products or services to show in the business preview.">{products.map((p,i)=><div key={i} className="sm:col-span-2 grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-2"><Field title={`Item ${i+1} name`} value={p.name} onChange={v=>setProducts(old=>old.map((x,j)=>i===j?{...x,name:v}:x))} placeholder="Product or service"/><Field title="Price" value={p.price} onChange={v=>setProducts(old=>old.map((x,j)=>i===j?{...x,price:v}:x))} placeholder="₱ price"/><label className="sm:col-span-2 block"><span className={label}>Description</span><textarea className={input} rows={2} value={p.description} onChange={e=>setProducts(old=>old.map((x,j)=>i===j?{...x,description:e.target.value}:x))}/></label><div className="sm:col-span-2"><ImageUpload title="Item photo" image={p.image} onImage={v=>setProducts(old=>old.map((x,j)=>i===j?{...x,image:v}:x))} square/></div><button type="button" className="text-left text-sm font-semibold text-red-600" onClick={()=>setProducts(old=>old.filter((_,j)=>j!==i))}>Remove item</button></div>)}<button type="button" disabled={products.length>=20} onClick={()=>setProducts(old=>[...old,{name:"",description:"",price:"",image:""}])} className="sm:col-span-2 rounded-xl border border-dashed border-line px-4 py-3 text-sm font-bold text-brand disabled:opacity-50">+ Add product or service ({products.length}/20)</button></Section>
    <Section title="9. Frequently asked questions" description="Add up to three questions and answers.">{[1,2,3].map(n=><div key={n} className="sm:col-span-2 grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-2"><Field title={`FAQ ${n} question`} value={d[`faq${n}Question` as keyof Design]} onChange={v=>update(`faq${n}Question` as keyof Design,v)} placeholder="Question"/><Field title="Answer" value={d[`faq${n}Answer` as keyof Design]} onChange={v=>update(`faq${n}Answer` as keyof Design,v)} placeholder="Answer"/></div>)}</Section></>}
    {paid && <><Section title={`${plan==="business"?"10":"7"}. Order payment`} description={`Amount due: ₱${prices[plan]}. Confirm the recipient name in your bank or e-wallet app before paying.`}><div className="sm:col-span-2 rounded-xl border border-line bg-mist p-4 text-sm text-slate-600">{process.env.NEXT_PUBLIC_QRPH_IMAGE_URL ? <img src={process.env.NEXT_PUBLIC_QRPH_IMAGE_URL} alt="QR payment code" className="mx-auto max-h-64 max-w-full rounded-xl bg-white object-contain"/> : <p>Payment QR is not configured yet. The site administrator must set NEXT_PUBLIC_QRPH_IMAGE_URL in Vercel.</p>}<p className="mt-3 text-center">Scan using your supported bank or e-wallet app. Confirm recipient and amount before paying.</p></div><Field title="Payment reference number *" value={paymentReference} onChange={setPaymentReference} placeholder="Enter your payment reference"/><Field title="Your email for order updates *" value={customerEmail} onChange={setCustomerEmail} placeholder="name@example.com" type="email"/></Section></>}
    {mode === "free" && <Section title={plan === "business" ? "10. Your email" : "7. Your email"} description="So we can send you your card."><Field title="Your email *" value={customerEmail} onChange={setCustomerEmail} placeholder="name@example.com" type="email"/></Section>}
    <div id="send" className="scroll-mt-4" />
    {message && <p role="status" className="rounded-xl border border-line bg-white p-4 text-sm">{message}</p>}
    <button disabled={submitting || done} type="submit" className="w-full rounded-xl bg-brand px-5 py-4 font-bold text-white hover:bg-brand-dark disabled:opacity-50">{submitting ? "Sending…" : done ? "Sent" : mode === "edit" ? "Save changes" : mode === "free" ? "Send my card" : `Submit order · ₱${prices[plan]}`}</button>
    {paid && <p className="text-xs leading-relaxed text-slate-500">Submitting this form does not automatically confirm payment. Your order remains pending until the administrator verifies the payment reference.</p>}
  </form>
  <aside className={`space-y-4 lg:sticky lg:top-5 lg:block ${showPreview ? "fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-mist p-4 pb-28 lg:static lg:overflow-visible lg:p-0" : "hidden"}`}><section className="rounded-2xl border border-line bg-white p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg font-semibold">Live preview</h2><span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold capitalize">{plan} ID</span></div><div className="mx-auto max-w-sm"><ProfileCard profile={profile} preview /></div>{paid && <><div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm"><span className="text-slate-500">Card price</span><strong>₱{prices[plan].toFixed(2)}</strong></div><div className="mt-2 flex items-center justify-between text-sm"><span className="text-slate-500">Payment status</span><span className="font-semibold">Pending verification</span></div></>}</section><p className="text-xs leading-relaxed text-slate-500">{paid ? "Uploaded images are optimized before submission and attached to your order for administrator review. Payment is still verified manually." : "Photos are resized on your phone before they are uploaded."}</p></aside>
      <div className="fixed inset-x-0 bottom-0 z-[60] flex gap-3 border-t border-line bg-white/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur lg:hidden">
        <button type="button" aria-pressed={showPreview} onClick={() => setShowPreview(v => !v)} className="min-h-12 flex-1 rounded-xl border border-line text-sm font-bold text-ink">{showPreview ? "Back to editing" : "Preview card"}</button>
        <a href={paid ? "#pay" : "#send"} onClick={() => setShowPreview(false)} className="flex min-h-12 flex-1 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">{paid ? `Go to payment · ₱${prices[plan]}` : mode === "free" ? "Go to send" : "Go to save"}</a>
      </div></div></div></main>;
}
