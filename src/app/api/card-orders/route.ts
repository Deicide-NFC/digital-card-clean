import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { saveImage } from "@/lib/card-images";
import { DAY_SECONDS, isFreeCode, takeLimit, visitorKey } from "@/lib/guard";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REQUEST_BYTES = 12 * 1024 * 1024;

const MAX_TEXT = 500;

function text(value: unknown, max = MAX_TEXT): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function color(value: unknown, fallback: string): string {
  const valueText = typeof value === "string" ? value.trim() : "";
  return /^#[0-9a-fA-F]{6}$/.test(valueText) ? valueText : fallback;
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_REQUEST_BYTES) {
    return NextResponse.json({ error: "Your submission is too large. Please reduce image sizes and try again." }, { status: 413 });
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > MAX_REQUEST_BYTES) {
      return NextResponse.json({ error: "Your submission is too large. Please reduce image sizes and try again." }, { status: 413 });
    }
    body = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Please submit a valid order form." }, { status: 400 });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid order details." }, { status: 400 });
  }
  const data = body as Record<string, unknown>;
  // Honeypot field: real customers never see or fill this input.
  if (text(data.companyWebsite, 200)) {
    return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
  }
  const plan = data.plan === "business" ? "business" : data.plan === "personal" ? "personal" : null;
  const freeCode = text(data.freeCode, 200);
  const isFree = !!freeCode;
  if (isFree && !isFreeCode(freeCode)) {
    return NextResponse.json({ error: "This link is no longer active. Please ask for a new one." }, { status: 403 });
  }
  const expectedPrice = plan === "personal" ? 99 : plan === "business" ? 149 : null;
  const price = isFree ? 0 : expectedPrice;
  const customerEmail = text(data.customerEmail, 254);
  const paymentReference = isFree ? "FREE" : text(data.paymentReference, 120);
  const design = data.design && typeof data.design === "object" ? data.design as Record<string, unknown> : null;
  const fullName = text(design?.fullName, 100);
  const company = text(design?.company, 120);

  if (!plan || !expectedPrice || !customerEmail.includes("@") || !paymentReference || !fullName) {
    return NextResponse.json({ error: "Please complete the required fields." }, { status: 400 });
  }
  if (plan === "business" && !company) {
    return NextResponse.json({ error: "Business / company name is required for a Business ID." }, { status: 400 });
  }

  const orderNumber = `NFC-${Date.now().toString(36).toUpperCase()}`;
  try {
    const supabase = createAdminClient();

    // Spam protection. Paid orders still go through if the limiter isn't installed; free ones don't.
    const visitor = visitorKey(request.headers);
    const perPerson = await takeLimit(`${isFree ? "free" : "paid"}:${visitor}`, isFree ? 3 : 10, DAY_SECONDS);
    if (perPerson === false) {
      return NextResponse.json({ error: "You've reached today's limit. Please try again tomorrow." }, { status: 429 });
    }
    if (isFree) {
      const dailyMax = Number(process.env.FREE_CARDS_PER_DAY) || 20;
      const total = perPerson === null ? null : await takeLimit("free:all", dailyMax, DAY_SECONDS);
      if (total === null) {
        return NextResponse.json({ error: "Free cards aren't set up yet. Please tell the person who sent you this link." }, { status: 503 });
      }
      if (!total) {
        return NextResponse.json({ error: "Today's free cards are all taken. Please try again tomorrow." }, { status: 429 });
      }
    }
    const profilePhoto = await saveImage(supabase, design?.profilePhoto, `order-assets/${orderNumber}/profile-photo`);
    if (profilePhoto.error) return NextResponse.json({ error: profilePhoto.error }, { status: 400 });
    const companyLogo = await saveImage(supabase, design?.companyLogo, `order-assets/${orderNumber}/company-logo`);
    if (companyLogo.error) return NextResponse.json({ error: companyLogo.error }, { status: 400 });

    const paymentInput = Array.isArray(design?.paymentMethods) ? design.paymentMethods : [];
    if (paymentInput.length > 10) {
      return NextResponse.json({ error: "You can add up to 10 payment accounts." }, { status: 400 });
    }
    const rawPayments = paymentInput;
    const paymentMethods: Array<Record<string, string>> = [];
    for (let i = 0; i < rawPayments.length; i++) {
      const item = rawPayments[i];
      if (!item || typeof item !== "object") continue;
      const payment = item as Record<string, unknown>;
      const key = text(payment.key, 12);
      const name = text(payment.name, 100);
      const number = text(payment.number, 80);
      const bank = text(payment.bank, 100);
      const qrInput = typeof payment.qr === "string" ? payment.qr : "";
      if (!["gcash", "maya", "bank"].includes(key)) {
        return NextResponse.json({ error: "One of the payment methods is invalid." }, { status: 400 });
      }
      if (!name || (!number && !qrInput)) {
        return NextResponse.json({ error: "Each payment method needs an account name and an account number or QR code." }, { status: 400 });
      }
      const qr = await saveImage(supabase, qrInput, `order-assets/${orderNumber}/payment-${i + 1}`);
      if (qr.error) return NextResponse.json({ error: qr.error }, { status: 400 });
      paymentMethods.push({ key, bank, name, number, qr: qr.url ?? "" });
    }

    const rawProducts = Array.isArray(design?.products) ? design.products.slice(0, 80) : [];
    const products: Array<Record<string, unknown>> = [];
    for (let i = 0; i < rawProducts.length; i++) {
      const item = rawProducts[i];
      if (!item || typeof item !== "object") continue;
      const product = item as Record<string, unknown>;
      const name = text(product.name, 100);
      if (!name) continue;
      const image = await saveImage(supabase, product.image, `order-assets/${orderNumber}/product-${i + 1}`);
      if (image.error) return NextResponse.json({ error: image.error }, { status: 400 });
      products.push({
        name,
        description: text(product.description, 500),
        price: text(product.price, 40),
        category: text(product.category, 40) || "Other",
        variants: Array.isArray(product.variants) ? product.variants.slice(0, 20).map((v: any) => ({ label: text(v?.label, 40), price: Number(v?.price) })).filter((v: any) => v.label && Number.isFinite(v.price) && v.price >= 0) : [],
        imageUrl: image.url ?? "",
      });
    }

    const cleanDesign = {
      plan,
      fullName,
      title: text(design?.title, 100),
      company,
      businessName: text(design?.businessName, 120),
      bio: text(design?.bio, 1000),
      phone: text(design?.phone, 40),
      email: text(design?.email, 254),
      website: text(design?.website, 500),
      facebook: text(design?.facebook, 500),
      instagram: text(design?.instagram, 500),
      tiktok: text(design?.tiktok, 500),
      linkedin: text(design?.linkedin, 500),
      messenger: text(design?.messenger, 500),
      whatsapp: text(design?.whatsapp, 500),
      viber: text(design?.viber, 100),
      address: text(design?.address, 500),
      mapsUrl: text(design?.mapsUrl, 500),
      googleReviewUrl: text(design?.googleReviewUrl, 500),
      businessHours: text(design?.businessHours, 1000),
      faq1Question: text(design?.faq1Question, 300),
      faq1Answer: text(design?.faq1Answer, 1000),
      faq2Question: text(design?.faq2Question, 300),
      faq2Answer: text(design?.faq2Answer, 1000),
      faq3Question: text(design?.faq3Question, 300),
      faq3Answer: text(design?.faq3Answer, 1000),
      designTheme: text(design?.designTheme, 60),
      theme: text(design?.theme, 40),
      buttonStyle: text(design?.buttonStyle, 40),
      background: text(design?.background, 40),
      primaryColor: color(design?.primaryColor, "#b99a56"),
      profilePhoto: profilePhoto.url ?? "",
      companyLogo: companyLogo.url ?? "",
      paymentMethods,
      products,
    };

    const { error } = await supabase.from("card_orders").insert({
      order_number: orderNumber,
      plan,
      price_php: price,
      ...(isFree ? { is_free: true } : {}),
      customer_email: customerEmail,
      payment_reference: paymentReference,
      design: cleanDesign,
      payment_status: isFree ? "free" : "pending",
      order_status: "pending",
    });
    if (error) {
      console.error("Card order insert failed:", error.message);
      return NextResponse.json({ error: "Order storage is not configured yet. Please contact the administrator." }, { status: 503 });
    }

    // Send the admin notification from the server after the order is safely stored.
    // Email failures never undo or invalidate the saved order.
    let emailSent = false;
    let emailError = "";
    const resendApiKey = process.env.RESEND_API_KEY;
    const emailTo = process.env.ADMIN_NOTIFICATION_EMAIL || "nfcdigitalid@gmail.com";
    const emailFrom = process.env.RESEND_FROM_EMAIL || "NFC Digital Card <onboarding@resend.dev>";

    if (!resendApiKey) {
      emailError = "RESEND_API_KEY is not configured in Vercel.";
      console.error("Order notification email skipped:", emailError);
    } else {
      const escapeHtml = (value: string) => {
        const entities: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '\"': "&quot;", "'": "&#39;" };
        return value.replace(/[&<>\"']/g, (char) => entities[char] || char);
      };
      const details = [
        ["Order number", orderNumber],
        ["Plan", `${plan.toUpperCase()} ID`],
        ["Price", isFree ? "FREE (your invite link)" : `₱${expectedPrice}`],
        ["Customer name", fullName],
        ["Customer email", customerEmail],
        ["Payment reference", paymentReference],
        ["Company / business", company || "—"],
        ["Phone", text(design?.phone, 40) || "—"],
        ["Card email", text(design?.email, 254) || "—"],
        ["Website", text(design?.website, 500) || "—"],
        ["Facebook", text(design?.facebook, 500) || "—"],
        ["Instagram", text(design?.instagram, 500) || "—"],
        ["TikTok", text(design?.tiktok, 500) || "—"],
        ["Messenger", text(design?.messenger, 500) || "—"],
        ["Design theme", text(design?.designTheme, 60) || "—"],
        ["Submitted at", new Date().toISOString()],
      ];
      const html = `<div style=\"font-family:Arial,sans-serif;color:#222\"><h2>New NFC Digital Card order</h2><p>A new order has been saved and is ${isFree ? "waiting for your approval" : "awaiting manual payment verification"}.</p><table cellpadding=\"8\" cellspacing=\"0\" style=\"border-collapse:collapse;width:100%\">${details.map(([label, value]) => `<tr><th align=\"left\" style=\"background:#f3f3f3;border:1px solid #ddd\">${escapeHtml(label)}</th><td style=\"border:1px solid #ddd\">${escapeHtml(value)}</td></tr>`).join("")}</table><p>Review this order in your NFC Digital Card admin dashboard.</p></div>`;
      const plainText = ["New NFC Digital Card order", `A new order has been saved and is ${isFree ? "waiting for your approval" : "awaiting manual payment verification"}.`, ...details.map(([label, value]) => `${label}: ${value}`), "Review this order in your NFC Digital Card admin dashboard."].join("\n");

      try {
        const response = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${resendApiKey}`,
            "Content-Type": "application/json",
            "Idempotency-Key": `nfc-card-order-${orderNumber}`,
          },
          body: JSON.stringify({
            from: emailFrom,
            to: [emailTo],
            reply_to: customerEmail,
            subject: `New ${isFree ? "FREE " : ""}${plan === "personal" ? "Personal ID" : "Business ID"}${isFree ? " card request" : ` (₱${expectedPrice}) order`} – ${fullName}`,
            html,
            text: plainText,
          }),
          signal: AbortSignal.timeout(12000),
        });
        const result = await response.json().catch(() => null);
        emailSent = response.ok && !!result?.id;
        if (!emailSent) {
          emailError = typeof result?.message === "string" ? result.message : `Resend returned HTTP ${response.status}`;
          console.error("Order notification email was not confirmed:", emailError);
        }
      } catch (emailFailure) {
        emailError = emailFailure instanceof Error ? emailFailure.message : "Resend notification failed";
        console.error("Order notification email failed:", emailError);
      }
    }

    // Invited friends don't need to see admin email diagnostics.
    if (isFree) return NextResponse.json({ ok: true, orderNumber }, { status: 201 });

    return NextResponse.json({
      ok: true,
      orderNumber,
      emailSent,
      emailError: emailSent ? undefined : emailError,
      emailWarning: emailSent ? undefined : "Your order was saved, but the admin email notification was not confirmed.",
    }, { status: 201 });
  } catch (error) {
    console.error("Card order API error:", error instanceof Error ? error.message : "unknown error");
    return NextResponse.json({ error: "Order storage is not configured yet. Please contact the administrator." }, { status: 503 });
  }
}
