import {
  ChevronRight,
  Clock,
  Facebook,
  Globe,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Music2,
  Phone,
  PhoneCall,
  Send,
  ShoppingBag,
  Star,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import type { Profile } from "@/lib/types";
import { profileThemeStyle } from "@/lib/theme";
import { initials, profileUrl } from "@/lib/utils";
import {
  displayWebsite,
  mailHref,
  mapsHref,
  smsHref,
  socialLinks,
  telHref,
  websiteHref,
  type SocialKey,
} from "@/lib/links";
import { BRAND_NAME, TAGLINE } from "@/lib/brand";
import { TrackedLink } from "./TrackedLink";
import { PaymentSheet } from "./PaymentSheet";
import { ShareCard } from "./ShareCard";
import { parsePayments } from "@/lib/payments";

const SOCIAL_ICONS: Record<SocialKey, LucideIcon> = {
  whatsapp: MessageCircle,
  messenger: MessageCircle,
  viber: PhoneCall,
  facebook: Facebook,
  instagram: Instagram,
  tiktok: Music2,
  linkedin: Linkedin,
};

const GRID: Record<number, string> = { 1: "grid-cols-1", 2: "grid-cols-2", 3: "grid-cols-3" };

function MessengerLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-[19px] w-[19px]" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="M12 2.1C6.25 2.1 1.6 6.36 1.6 11.62c0 2.98 1.48 5.63 3.8 7.35v3.02l3.48-1.91c.98.28 2.03.43 3.12.43 5.75 0 10.4-4.26 10.4-9.52S17.75 2.1 12 2.1Z" />
      <path fill="#fff" d="m5.9 14.95 4.45-4.73 2.3 2.13 5.45-2.95-4.45 4.73-2.3-2.13-5.45 2.95Z" />
    </svg>
  );
}

const rise = (i: number) => ({ "--i": i } as CSSProperties);

export function ProfileCard({ profile: p, preview = false }: { profile: Profile; preview?: boolean }) {
  const themeClass = p.theme === "dark" ? "pf-dark" : p.theme === "auto" ? "pf-auto" : "";
  const designClass = `pf-design-${p.design_theme || "classic"}`;

  const quick = [
    p.phone && { key: "call", label: "Call", href: telHref(p.phone), Icon: Phone, event: "phone" as const },
    p.phone && { key: "text", label: "Text", href: smsHref(p.phone), Icon: MessageSquare, event: "message" as const },
    p.email && { key: "email", label: "Email", href: mailHref(p.email), Icon: Mail, event: "email" as const },
  ].filter(Boolean) as Array<{ key: string; label: string; href: string; Icon: LucideIcon; event: "phone" | "message" | "email" }>;

  const socials = socialLinks(p);
  const payments = parsePayments(p.payment_info);
  const map = mapsHref(p);
  const hasLocation = !!(p.address || p.business_hours || map);

  return (
    <main
      className={`pf pf-bg-${p.background} ${themeClass} ${designClass} isolate min-h-[100dvh]`}
      style={profileThemeStyle(p)}
    >
      {p.background_image && !preview && (
        <div
          aria-hidden
          className="fixed inset-0 -z-10 bg-cover bg-center"
          style={{ backgroundImage: `linear-gradient(color-mix(in srgb, var(--bg) 70%, transparent), color-mix(in srgb, var(--bg) 70%, transparent)), url("${p.background_image}")` }}
        />
      )}
      <div className="mx-auto max-w-md pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        {/* Cover + avatar */}
        <header className="pf-rise relative" style={rise(0)}>
          <div className="pf-cover relative h-36 rounded-b-[28px]">
            {p.company_logo && (
              <div className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-b-[28px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.company_logo}
                  alt={p.company ? `${p.company} logo` : "Company logo"}
                  className="h-full w-full object-contain object-center"
                />
              </div>
            )}
          </div>
          <div className="absolute bottom-0 left-5 z-10 translate-y-1/2">
            {p.profile_photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.profile_photo}
                alt={p.full_name}
                width={112}
                height={112}
                className="h-28 w-28 rounded-full border-4 border-pf-bg bg-pf-surface object-cover shadow-md"
              />
            ) : (
              <div
                aria-label={p.full_name}
                className="flex h-28 w-28 items-center justify-center rounded-full border-4 border-pf-bg bg-pf-accent font-display text-4xl font-bold text-pf-on-accent shadow-md"
              >
                {initials(p.full_name)}
              </div>
            )}
          </div>
        </header>

        {/* Identity */}
        <section className="pf-rise px-5 pt-16" style={rise(1)}>
          <h1 className="font-display text-[30px] font-bold leading-[1.08] tracking-tight text-pf-text">
            {p.profile_type === "business" ? (p.business_name || p.company || p.full_name) : p.full_name}
          </h1>
          {p.profile_type === "business" ? (
            <>
              {p.company && p.company !== (p.business_name || p.company) && <p className="mt-1 text-[16px] font-semibold text-pf-text">{p.company}</p>}
              {p.full_name && p.full_name !== (p.business_name || p.company) && <p className="mt-1.5 text-[15px] text-pf-muted">Contact: {p.full_name}{p.job_title ? ` · ${p.job_title}` : ""}</p>}
            </>
          ) : (
            <>
              {p.job_title && <p className="mt-1.5 text-[17px] text-pf-muted">{p.job_title}</p>}
              {p.company && <p className="text-[17px] font-semibold text-pf-text">{p.company}</p>}
            </>
          )}
        </section>

        {/* Primary action */}
        <section className="pf-rise px-5 pt-5" style={rise(2)}>
          {p.profile_type === "business" && (
            <a
              href={preview ? "#" : `/c/${p.profile_id}/store`}
              onClick={preview ? (e) => e.preventDefault() : undefined}
              className="pf-press mb-3 flex h-14 w-full items-center justify-center gap-2.5 border border-pf-line bg-pf-surface text-[17px] font-bold text-pf-text shadow-sm"
              style={{ borderRadius: "var(--btn-r)" }}
            >
              <ShoppingBag className="h-5 w-5" aria-hidden />
              Visit Store
              <ChevronRight className="h-4 w-4" aria-hidden />
            </a>
          )}
          <a
            href={preview ? "#" : `/c/${p.profile_id}/vcard`}
            className="pf-press flex h-14 w-full items-center justify-center gap-2.5 bg-pf-accent text-[17px] font-bold text-pf-on-accent shadow-lg"
            style={{ borderRadius: "var(--btn-r)", boxShadow: "0 10px 24px -10px var(--accent)" }}
          >
            <UserPlus className="h-5 w-5" aria-hidden />
            Save contact
          </a>

          <ShareCard url={profileUrl(p.profile_id)} name={p.full_name} preview={preview} />

          {payments.length > 0 && <PaymentSheet entries={payments} />}

          {quick.length > 0 && (
            <div className={`mt-3 grid gap-3 ${GRID[quick.length]}`}>
              {quick.map(({ key, label, href, Icon, event }) => (
                <TrackedLink
                  key={key}
                  href={href}
                  profileId={p.profile_id}
                  event={event}
                  preview={preview}
                  className="pf-press flex flex-col items-center gap-2 border border-pf-line bg-pf-surface py-4 text-[15px] font-semibold text-pf-text"
                  style={{ borderRadius: "var(--tile-r)" }}
                >
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-pf-soft text-pf-fg">
                    <Icon className="h-5 w-5" aria-hidden />
                  </span>
                  {label}
                </TrackedLink>
              ))}
            </div>
          )}
        </section>

        {/* About */}
        {p.bio && (
          <section className="pf-rise px-5 pt-7" style={rise(3)} aria-label="About">
            <h2 className="font-display text-lg font-semibold text-pf-text">About</h2>
            <p className="mt-2 whitespace-pre-line text-[16px] leading-relaxed text-pf-muted">{p.bio}</p>
          </section>
        )}

        {/* Theme-aware website and social links */}
        {(p.website || socials.length > 0) && (
          <section className="pf-rise px-5 pt-7" style={rise(4)} aria-label="Links">
            <h2 className="font-display text-lg font-semibold text-pf-text">Connect</h2>
            <ul className="mt-3 grid grid-cols-2 gap-2.5">
              {p.website && (
                <li>
                  <TrackedLink
                    href={websiteHref(p.website)}
                    event="website"
                    profileId={p.profile_id}
                    preview={preview}
                    className="pf-press group flex min-h-14 min-w-0 items-center gap-2.5 border border-pf-line bg-pf-surface px-3 py-3 text-left text-[14px] font-semibold text-pf-text shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-pf-fg/40 hover:shadow-md"
                    style={{ borderRadius: "var(--btn-r)" }}
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-pf-soft text-pf-fg transition group-hover:bg-pf-accent group-hover:text-pf-on-accent">
                      <Globe className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate">Website</span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-pf-muted transition group-hover:translate-x-0.5" aria-hidden="true" />
                  </TrackedLink>
                </li>
              )}
              {socials.map((s) => {
                const Icon = SOCIAL_ICONS[s.key];
                const brandColor: Record<string, string> = {
                  facebook: "#1877F2",
                  instagram: "#E4405F",
                  tiktok: "#111111",
                  linkedin: "#0A66C2",
                  whatsapp: "#25D366",
                  messenger: "#0866FF",
                  viber: "#7360F2",
                };
                return (
                  <li key={s.key}>
                    <TrackedLink
                      href={s.href}
                      event={s.event}
                      profileId={p.profile_id}
                      preview={preview}
                      className="pf-press group flex min-h-14 min-w-0 items-center gap-2.5 border border-pf-line bg-pf-surface px-3 py-3 text-left text-[14px] font-semibold text-pf-text shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-pf-fg/40 hover:shadow-md"
                      style={{ borderRadius: "var(--btn-r)" }}
                    >
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: brandColor[s.key] || "var(--accent)" }}
                      >
                        {s.key === "messenger" ? <MessengerLogo /> : <Icon className="h-[18px] w-[18px]" aria-hidden="true" />}
                      </span>
                      <span className="min-w-0 flex-1 truncate">{s.label}</span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-pf-muted transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </TrackedLink>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* Location + hours */}
        {hasLocation && (
          <section className="pf-rise px-5 pt-7" style={rise(5)} aria-label="Location and hours">
            <div
              className="space-y-5 border border-pf-line bg-pf-surface p-5"
              style={{ borderRadius: "var(--tile-r)" }}
            >
              {(p.address || map) && (
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-pf-fg" aria-hidden />
                  <div className="min-w-0 flex-1">
                    {p.address && <p className="whitespace-pre-line text-[16px] text-pf-text">{p.address}</p>}
                    {map && (
                      <TrackedLink
                        href={map}
                        event="map"
                        profileId={p.profile_id}
                        preview={preview}
                        className="mt-2 inline-flex items-center gap-1 text-[15px] font-semibold text-pf-fg underline underline-offset-4"
                      >
                        Open in Maps
                      </TrackedLink>
                    )}
                  </div>
                </div>
              )}
              {p.business_hours && (
                <div className="flex gap-3">
                  <Clock className="mt-0.5 h-5 w-5 shrink-0 text-pf-fg" aria-hidden />
                  <p className="whitespace-pre-line text-[16px] text-pf-text">{p.business_hours}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {p.profile_type === "business" && [
          { question: p.faq1_question, answer: p.faq1_answer },
          { question: p.faq2_question, answer: p.faq2_answer },
          { question: p.faq3_question, answer: p.faq3_answer },
        ].some((item) => item.question?.trim() && item.answer?.trim()) && (
          <section className="pf-rise px-5 pt-7" style={rise(6)} aria-label="Frequently asked questions">
            <h2 className="mb-3 text-lg font-bold text-pf-text">Frequently asked questions</h2>
            <div className="space-y-2">
              {[
                { question: p.faq1_question, answer: p.faq1_answer },
                { question: p.faq2_question, answer: p.faq2_answer },
                { question: p.faq3_question, answer: p.faq3_answer },
              ].filter((item) => item.question?.trim() && item.answer?.trim()).map((item, index) => (
                <details key={index} className="border border-pf-line bg-pf-surface p-4" style={{ borderRadius: "var(--tile-r)" }}>
                  <summary className="cursor-pointer font-semibold text-pf-text">{item.question}</summary>
                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-pf-muted">{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}

        {p.profile_type === "business" && p.google_review_url?.trim() && (
          <section className="pf-rise px-5 pt-7" style={rise(6)} aria-label="Google reviews">
            <a
              href={p.google_review_url}
              target="_blank"
              rel="noopener noreferrer"
              className="pf-press flex min-h-12 w-full items-center justify-center gap-2 border border-pf-line bg-pf-surface px-4 py-3 text-center text-sm font-semibold text-pf-text transition hover:opacity-80"
              style={{ borderRadius: "var(--btn-r)" }}
            >
              <Star className="h-4 w-4 shrink-0" aria-hidden="true" />
              Review us on Google
            </a>
          </section>
        )}

        <footer className="pf-rise px-5 pt-10 text-center text-[13px] text-pf-muted" style={rise(6)}>
          <p className="font-semibold">{TAGLINE}</p>
          <p className="mt-0.5 opacity-80">{BRAND_NAME}</p>
        </footer>
      </div>
    </main>
  );
}

function LinkRow({
  href,
  event,
  profileId,
  preview,
  Icon,
  label,
  sub,
}: {
  href: string;
  event: "website" | "social" | "message";
  profileId: string;
  preview: boolean;
  Icon: LucideIcon;
  label: string;
  sub: string;
}) {
  return (
    <TrackedLink
      href={href}
      event={event}
      profileId={profileId}
      preview={preview}
      className="pf-press flex min-h-[64px] items-center gap-4 border border-pf-line bg-pf-surface px-4 py-3"
      style={{ borderRadius: "var(--btn-r)" }}
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-pf-soft text-pf-fg">
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[16px] font-semibold text-pf-text">{label}</span>
        <span className="block truncate text-[14px] text-pf-muted">{sub}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-pf-muted" aria-hidden />
    </TrackedLink>
  );
}
