# NFC Digital Business Card

One web app that serves unlimited digital business cards. Each customer gets a permanent address such as `https://yourdomain.com/c/charles01`. That address is written to an NTAG215 NFC card and printed as a QR code. Edit the profile any time and the same card and QR code show the new details.

**Stack:** Next.js 14 (App Router), TypeScript, Tailwind CSS, Supabase (Postgres, Auth, Storage). Deploys to Vercel.

## How it works

```
NFC card  ->  https://DOMAIN/c/charles01  <-  QR code
                       |
              Next.js server reads the profile from Supabase
                       |
        Active: card page      Disabled: "currently unavailable"
```

- `profiles` holds every customer. `profile_type` supports Personal ID and Business ID cards. `profile_id` is unique and is the permanent part of the URL.
- `profile_stats` holds privacy-friendly counters (views, saves, clicks). No IP addresses or device data.
- Row Level Security is on with no public policies. Browsers can never read tables directly. The server uses the service-role key, and only active profiles are ever rendered publicly.
- Admin access needs a Supabase login AND an email listed in `ADMIN_EMAILS`. The admin layout and server actions enforce access; this repository does not currently include a `middleware.ts`.

## Project structure

```
supabase/schema.sql          Tables, indexes, constraints, RLS, storage bucket
supabase/seed.sql            3 demo profiles
src/app/c/[profileId]/       Public card page + /vcard download route
src/app/order/               Public digital card designer and order checkout
src/app/api/card-orders/     Order submission and payment-reference intake
src/app/admin/(dashboard)/orders/ Admin card-order and payment review
src/app/go/[profileId]/[platform]/ Stable redirect URLs for individual social QR codes
src/app/api/track/           Counter endpoint (no personal data)
src/app/admin/               Login + dashboard (overview, customers, QR, NFC guide, settings)
src/app/admin/actions.ts     All admin writes (create, update, enable/disable, duplicate, delete)
src/components/profile/      The public card design
src/components/admin/        Dashboard UI, customer form with live preview, QR panel
src/lib/                     Validation, vCard builder, link builders, Supabase clients
```

## Local setup

1. **Create a Supabase project** at supabase.com (free tier is fine).
2. **Create the database:** SQL Editor > New query > paste `supabase/schema.sql` > Run.
3. **Optional demo data:** run `supabase/seed.sql` the same way.
4. **Create your admin account:** Authentication > Users > Add user > Create new user. Enter your email and a strong password, and tick "Auto confirm user".
5. **Block public sign-ups:** Authentication > Sign In / Providers > turn off "Allow new users to sign up". (The `ADMIN_EMAILS` list already stops strangers, this is a second lock.)
6. **Copy the keys:** Project Settings > API (or API Keys). You need the Project URL, the anon key and the service_role key.
7. **Configure the app:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `.env.local`. Set `ADMIN_EMAILS` to the email from step 4.
8. **Run it:**
   ```bash
   npm install
   npm run dev
   ```
9. Open http://localhost:3000/admin and sign in. Open http://localhost:3000/c/charles01 for the sample card (if you ran the seed).

### Environment variables

| Variable | Public? | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | yes | Supabase anon key (used only for admin sign-in) |
| `SUPABASE_SERVICE_ROLE_KEY` | **secret** | Server-only database and storage access. Never expose it. |
| `ADMIN_EMAILS` | secret | Comma-separated emails allowed into `/admin` |
| `NEXT_PUBLIC_SITE_URL` | yes | Your real domain, no trailing slash. Used for QR codes and card URLs. |
| `NEXT_PUBLIC_BRAND_NAME` | yes | Name shown in the admin and card footer |

## Supabase migrations

For a new project, run `supabase/schema.sql` first, then apply the migrations in filename order:

1. `supabase/migrations/20261010_add_premium_design_themes.sql`
2. `supabase/migrations/20261011_add_business_menu_photos_faqs.sql`
3. `supabase/migrations/20261023_add_card_orders.sql`
4. `supabase/migrations/20261222_add_payment_and_background.sql`

For an existing project, apply only migrations that have not already been run. The migration history above reflects the files included in this repository. There is no one-hour trial implementation or cleanup cron route in this version.

## Card orders and checkout

Customers can open `/order` to configure a Personal ID or Business ID, preview the digital profile, add contact/social links, choose a design theme, and submit an order for manual payment verification. The designer supports multiple GCash, Maya, and bank-account entries, including optional payment QR images. The physical NFC card appearance is not previewed or promised; the preview represents the digital profile only.

Orders are stored in `public.card_orders` and reviewed under `/admin/orders`. Payment references are not automatic proof of payment: check the actual merchant account and mark an order verified only after funds arrive. The checkout uses the configured QR Ph merchant QR image and manual verification. Submitted designs are not automatically published as public profiles; an administrator must review and create/publish the profile.

The order endpoint applies server-side field checks, per-image size validation, a total request-size limit, and a honeypot field. Production rate limiting and CAPTCHA/bot protection still need a durable provider integration (for example, an edge firewall or Redis-backed limiter) before high-volume public launch.

## Deploy to Vercel

1. Push this folder to a GitHub repository (`.env.local` is git-ignored).
2. In Vercel: Add New > Project > import the repo. Framework is detected automatically.
3. Add the environment variables required by your deployment from `.env.example`. Set `NEXT_PUBLIC_SITE_URL` to your final domain.
4. Deploy. Then add your domain under Settings > Domains and update DNS as Vercel instructs.
5. **Before you print or write any card**, make sure `NEXT_PUBLIC_SITE_URL` is your final domain. Redeploy after changing it. QR codes use this value, and NFC cards are written with it.

Any Node host works too (`npm run build && npm start`).

## Selling your first card: checklist

- [ ] Schema applied in Supabase, admin user created, sign-ups disabled
- [ ] Deployed, with your real domain and `NEXT_PUBLIC_SITE_URL` set to it
- [ ] Settings page in the admin shows all green checks
- [ ] Delete or disable the 3 demo profiles
- [ ] Create a test customer and run the NFC and QR tests below on an iPhone AND an Android phone
- [ ] Test "Save contact" on both phones
- [ ] Test disabling a card and confirm the "unavailable" message
- [ ] Decide on your domain for the long term. Cards written today carry it forever.

## Creating a customer or business card

1. Admin > **Add customer**.
2. Choose **Personal ID** or **Business ID**. Personal ID starts with the saved project-owner details (Charles Arthur Salamat, Assistant Restaurant Manager, Red Ribbon, phone, email, and Facebook) so they can be reviewed and edited before saving. Switching a new profile to Business ID clears those personal details to avoid accidentally publishing them.
3. For Business ID, enter the business/brand name and the contact person's name, then fill in contact and social links. A Profile ID is suggested from the personal name or business name. You can change it before saving. **It cannot be changed afterwards**, because it is printed on the card.
4. Choose one of the available designs: Classic, Obsidian Gold, Royal Prestige, Ivory Minimal, Emerald Luxe, Titanium, or Artisan Classic. Light / Dark / Match phone and other design controls remain available.
5. Click **Create profile**. You land on the QR page with the permanent URL, ready to print and write.
6. For a Business ID, each social or messaging platform you filled in gets its own QR code on that QR page. Download each code as PNG or SVG. The QR encodes a stable redirect such as `/go/charlesbusiness/facebook`, so changing the destination later does not require reprinting the QR.

## Writing a card (NTAG215)

1. Open the customer's QR page and tap **Copy URL**.
2. Install NFC Tools (iPhone or Android). Open Write > Add a record > URL / URI.
3. Paste the full address (`https://...`), tap Write, and hold the phone to the card.
4. **Test NFC:** lock the phone, wake it, and tap the card. The profile should open. iPhone XS and newer read tags in the background. On Android, NFC must be turned on.
5. **Test QR:** scan the printed code with the normal camera app.
6. Locking the tag is optional and permanent. Only lock after testing.

## Updating a customer

Edit them in the admin and click **Save changes**. The card is dynamic, so the NFC card and QR code keep working with the new details. Nothing needs to be rewritten.

## Disabling and deleting

- **Disable** (power icon): visitors see "This digital business card is currently unavailable." No customer data is shown. Enable it again any time.
- **Delete**: removes the profile, its stats and its images permanently.

## Save Contact (vCard)

The button downloads `/c/<id>/vcard`, a vCard 3.0 file with only the fields that exist (name, company, title, phone, email, website, address, bio, and the photo when it is small enough). iPhone opens the native Add Contact sheet. Android downloads the `.vcf` and opens it in Contacts. Android browsers vary a little, so test on your own phone.

## Analytics (privacy-conscious)

Per profile: views, last viewed, contact saves, calls, emails, messages, website, social and map clicks. Only counters are stored. A view is counted once per browser tab session. The counter endpoint is open, so a determined person could inflate numbers. Treat them as indicative.

## Built for later

The schema and code are organised so these can be added without a rewrite:

- **Customer login / self-editing:** add an `owner_id uuid references auth.users` to `profiles`, then add RLS policies and a `/account` area. The edit form can be reused.
- **Subscriptions and expiry:** add `plan` and `expires_at` columns, and treat expired like `disabled` inside `getPublicProfile`.
- **Multiple cards per customer, companies and employee cards:** add `customers` / `organizations` tables and point `profiles` at them.
- **Custom domains:** resolve the host header in middleware and look up the profile by domain.
- **Inventory, orders, payments:** new tables and admin pages. Nothing in the public card depends on them.

## Notes and limits

- Profile photos are cropped and compressed in the browser before upload (max about 640px). Logos are PNG up to 480px.
- Public cards are `noindex` by default so they are shared by tap and scan rather than found on Google.
- Dependencies were not installed or built in the environment where this code was written. Run `npm install && npm run build` once locally and fix anything your version of Node flags before deploying.


## Business ID product menu and FAQs

- The Business ID editor supports product/service entries with photos, names, descriptions, and prices, plus up to three FAQ pairs.
- The public Business ID can display its menu and FAQ content. The current profile ordering flow prepares a Messenger message; it is not yet an integrated business order-management system.
- The migration for these fields is `supabase/migrations/20261011_add_business_menu_photos_faqs.sql`.

## Current limitations and next development work

Customer accounts, customer-facing order tracking, downloadable order summaries, full business order management, product categories/variants/availability, appointments, inquiries, promotions, and testimonials are planned enhancements and are not yet implemented in this repository.


## Order email notifications and business storefront

- After a card order is successfully inserted into `public.card_orders`, the server sends an admin notification through FormSubmit to `nfcdigitalid@gmail.com`. This implementation restores the admin notification only; it does not yet send customer confirmation emails. Email failure does not undo the saved order; the API response includes `emailSent` and an `emailWarning` field.
- FormSubmit requires the recipient to activate/confirm the form endpoint. On the first live test after this integration is deployed, check `nfcdigitalid@gmail.com` (including Spam) for a FormSubmit activation message and click its activation link. If it is already activated, a new test order should generate the notification.
- The notification is sent server-to-server through FormSubmit's AJAX endpoint. The customer order remains stored in Supabase even if FormSubmit is unavailable or rejects the submission.
- Business storefronts now have a separate public route at `/c/<profile_id>/store`. The business profile links to this storefront; it displays the existing profile identity, product/service list, available payment information, contact, location, hours and FAQs. The existing `/order` route remains the order handoff and still prepares a Messenger/Facebook message.
- This is the first storefront foundation, not the complete business-commerce system. Adaptive business-specific themes, owner dashboards, native checkout, order tracking, inventory/variants, promotions, booking and inquiry management still require separate development and data-model work.


## Free cards, one-click publish and edit links

**Setup (once, before deploying this version)**

1. In Supabase > SQL Editor, run `supabase/migrations/20261230_free_cards_publish_edit.sql`.
2. In Vercel > Settings > Environment Variables, add `FREE_CARD_CODE` (at least 6 characters; letters, numbers, dashes) and optionally `FREE_CARDS_PER_DAY` (default 20).
3. Redeploy. Check that `NEXT_PUBLIC_SITE_URL` is your real address, because card and edit links use it.

**Using it**

- Send friends `https://your-site/free/<FREE_CARD_CODE>`. No prices or payment fields are shown. To cut off a forwarded link, change the code (or clear it) and redeploy.
- Admin > Orders: **Approve and publish** (free) or, after marking payment Verified, **Publish card** (paid). Then **Copy message** and paste it into Messenger.
- Every card page has **Share my card** with its QR code.
- The edit link lets the owner change their card; changes are live immediately. Anyone holding the link can edit, including payment numbers, so use **Replace edit link** if it leaks. Existing customers can get one from their QR page in the admin.

**Spam limits (per 24 hours):** 3 free cards per network address, 20 free cards in total, 10 paid orders per network address, 30 saves per card. People on the same Wi-Fi share a limit.
