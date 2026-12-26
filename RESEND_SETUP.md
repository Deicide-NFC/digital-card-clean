# Resend setup for NFC Digital Card

The order API saves each order to Supabase first. It then attempts to send an admin notification through Resend. If email delivery fails, the order remains saved and the response reports the email error.

## 1. Create an API key

1. Create/sign in to your account at https://resend.com/ using `nfcdigitalid@gmail.com` if possible. Resend's test sender can deliver only to the email address associated with your Resend account.
2. Open https://resend.com/api-keys and create an API key with email sending permission.
3. Copy the key once and keep it private. Never commit it to GitHub or put it in a `NEXT_PUBLIC_` variable.

## 2. Configure Vercel

In Vercel, open the project → Settings → Environment Variables and add:

- `RESEND_API_KEY` = your Resend API key
- `ADMIN_NOTIFICATION_EMAIL` = `nfcdigitalid@gmail.com`
- `RESEND_FROM_EMAIL` = `NFC Digital Card <onboarding@resend.dev>` for initial testing (recipient must be the Resend account email)

Apply the variables to Production (and Preview if you test Preview deployments), save, then redeploy.

## 3. Important sender restriction

Resend's `onboarding@resend.dev` sender is for testing and can deliver only to the email address associated with your Resend account. Create the Resend account with `nfcdigitalid@gmail.com` to test notifications to that inbox. If your Resend account uses another email address, the test sender cannot deliver to the admin inbox. To send to other recipients or use a production sender, verify a domain you control in Resend, then change `RESEND_FROM_EMAIL` to an address on that verified domain, for example `NFC Digital Card <orders@your-verified-domain.com>`. Do not use an address on a domain you do not control.

## 4. Test safely

Submit one low-risk test order. Confirm the order appears in the Admin dashboard first, then check the Resend Logs and `nfcdigitalid@gmail.com` inbox (including Spam). The website reports email status separately; an email error does not cancel the saved order.

## Messenger ordering link

The online menu now avoids the generic mobile share sheet. It copies the order text and opens the Messenger link saved in the business profile. Set that field to the business's direct Messenger link, preferably `https://m.me/yourPageUsername` (replace with the real Page username). A Facebook profile/page URL is not a reliable substitute for a direct Messenger conversation. The customer must still paste the copied order and tap Send.
