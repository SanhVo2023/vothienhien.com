# Enquiries and notification recovery

The public form at `/vi/lien-he` (Vietnamese) or `/en/contact` (English) saves a private enquiry in this site's D1 database. A saved reference confirms receipt, not an appointment, legal engagement, or email delivery.

## Visitor journey

1. Enter a short summary and contact details; choose a matter type and preferred language.
2. Complete Turnstile. The server checks the token, expected action and hostname.
3. The server rate-limits requests and saves the enquiry plus notification intent in one record.
4. Keep the `<id>` reference. A retry with the same request ID/content returns the same receipt. Failed submissions retain entered values and require a fresh verification.

JSON is bounded to 32 KiB. The underlying collection API cannot be used for anonymous intake. Bounded request attribution is saved separately from the submitted fields, so changing browser headers on a retry does not create a second record. Enquiries and settings are administrator-only; editorial accounts cannot read client information.

## Administrator setup

Open **Configuration → Enquiry settings**. Set the public widget key and approved staff destination. Preview hostnames must be exact hostnames and are ignored in production. Enable only after a successful preview test.

The matching `TURNSTILE_SECRET_KEY` belongs in Worker secrets. Keep `TURNSTILE_ACTION=contact` in real environments. Production rejects public dummy secrets. Local tests alone use Cloudflare's dummy key, an empty expected action, and the documented test hostname.

Provision the application's D1, notification Queue and dead-letter Queue, plus the Email Service binding. Set `EMAIL_FROM` to an address on an onboarded sender domain. These values are deliberately incomplete in source; configuration does not provision resources or prove delivery.

## Notification recovery

A once-per-minute Cron sends due record IDs to the Queue. The consumer claims a D1 lease, sends a reference and authenticated CMS link, and records provider acceptance. Client names, addresses, telephone numbers and messages are omitted from the notification.

Temporary errors back off, up to five attempts; expired leases can recover. Permanent errors show **Failed — review required**. Correct the destination/sender, check **Retry notification** on the failed enquiry, and save. The retry captures the current approved destination. Ordinary CMS edits cannot overwrite a concurrently completed delivery.

Provider acceptance is not inbox delivery. Delivery is at least once: a crash after provider acceptance but before saving the result can cause another email. The enquiry itself remains deduplicated.

## Migration and checks

The additive migration creates settings and adds nullable delivery columns/indexes in an atomic D1 batch. Existing/manual enquiries remain `not_requested`; they do not send automatically. Restore a verified backup with the matching application for rollback.

- `npm run test:contacts`: existing field validation.
- `npm run test:intake`: isolated D1 migration, permissions, duplicate and notification failure/recovery checks; simulated email only.
- `npm run test:cloudflare`: fresh D1/R2/application fixture.
- `npm run test:worker -- http://localhost:8883 <fixture-directory>`: built Worker baseline.
- `npm run test:intake:worker -- http://localhost:8883`: actual local Cron/Queue and public Turnstile test service; leave sender empty so no email is sent.

Use short local persistence paths on Windows. Stop processes using a rehearsal before rebuilding its output. Do not run these fixture scripts against production.

References: [Turnstile validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/), [Email Sending binding](https://developers.cloudflare.com/email-service/api/send-emails/workers-api/).
