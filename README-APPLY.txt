NFC Digital Card – customer designer foundation update

This patch adds multiple customer-configurable payment accounts to the digital card order builder, saves payment QR images with the order assets, and displays submitted payment methods in the admin order review.

It also adds a total request-size limit and honeypot check to the public card-order endpoint, removes the obsolete trial-cleanup cron schedule, and corrects setup documentation to match the migrations actually present in this repository.

Important:
- The preview is for the digital profile only. It does not depict or promise a physical NFC card design.
- Orders are still manually reviewed and manually published by an administrator.
- Durable rate limiting/CAPTCHA, guest/member accounts, tracking pages, email notifications, and integrated Business ID order management remain future work.
- Apply the Supabase migrations listed in README.md only if they have not already been applied.
- Test in a preview branch before deploying to Production.
