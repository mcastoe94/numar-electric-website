# Numar Electric

Marketing site for [Numar Electric](https://www.numarelectric.com), a licensed electrical contractor in Scottsdale, Arizona (ROC #366059, CR-11). The public brand name is Numar Electric. Numar Electric Corporation is the legal name and is used only for license and schema `legalName`.

## Development

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run lint
npm run build
```

## Environment variables

Set these in the host (Vercel project settings). Do not commit them. `NEXT_PUBLIC_*` values are baked into the client bundle at build time, so change them and redeploy.

### Quote email

| Variable | Required | Purpose |
| --- | --- | --- |
| `SMTP_USER` | No | Gmail address used to send quote requests. Skipped, with a server warning, when unset |
| `SMTP_PASS` | No | Gmail app password. Spaces are stripped |
| `CONTACT_TO_EMAIL` | No | Inbox that receives leads. Defaults to `info@numarelectric.com` |

Email is sent only when both SMTP values are set. The visitor still gets a success response when the CRM webhook accepts the lead.

### Lead webhook

| Variable | Required | Purpose |
| --- | --- | --- |
| `LEAD_WEBHOOK_URL` | No | When set, each accepted lead is POSTed as JSON before email is attempted. Unset means no request is made |
| `LEAD_WEBHOOK_SECRET` | No | Sent as the `X-Webhook-Secret` header when set |

The webhook runs first, with an 8 second timeout. Email runs afterward only if SMTP is configured. The visitor sees success when either delivery works. They see an error only when both fail, or when neither webhook nor SMTP is configured. Failures are logged on the server. Use `https`. The body is:

```json
{
  "source": "numar-electric-website",
  "name": "Ada Homeowner",
  "phone": "(480) 555-0100",
  "email": "ada@example.com",
  "service": "EV Charger Installation",
  "details": "Level 2 charger in the garage.",
  "submittedAt": "2026-12-09T12:00:00.000Z",
  "attribution": {
    "landingPage": "https://www.numarelectric.com/ev-charger-installation?gclid=abc",
    "referrer": "https://www.google.com/",
    "submittedPage": "https://www.numarelectric.com/ev-charger-installation?gclid=abc",
    "utm_source": "google",
    "utm_medium": "cpc",
    "utm_campaign": "ev-chargers",
    "utm_term": "",
    "utm_content": "",
    "gclid": "abc",
    "gbraid": "",
    "wbraid": "",
    "capturedAt": "2026-12-09T12:00:00.000Z"
  }
}
```

Empty attribution fields are omitted. The same fields are included in the notification email.

### Analytics

GA4 gtag loads on every page. The measurement id defaults to `G-ZVTHKNT7NJ`. Set `NEXT_PUBLIC_GA_MEASUREMENT_ID` to replace it, then redeploy.

Google Ads does not have a conversion tag yet. `lib/analytics.ts` keeps an empty placeholder for the conversion id (`AW-XXXXXXXXX`) and the form conversion label. No Ads `config` or `conversion` hit is sent until both are filled in.

| Variable | Example | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | `G-ZVTHKNT7NJ` | Optional GA4 override. Defaults to `G-ZVTHKNT7NJ` |
| `NEXT_PUBLIC_GOOGLE_ADS_ID` | `AW-XXXXXXXXX` | Placeholder. Leave empty until a conversion action exists |
| `NEXT_PUBLIC_GOOGLE_ADS_LEAD_LABEL` | | Placeholder form-conversion label. Leave empty |
| `NEXT_PUBLIC_GOOGLE_ADS_CALL_LABEL` | | Optional later label for `tel:` clicks. Leave empty |

On a successful quote submit the site pushes `{ event: "generate_lead", method: "form", service }` to `dataLayer` and sends the GA4 `generate_lead` event. Failed submits and phone clicks do not send `generate_lead`. Phone clicks send a GA4 `phone_click` event only.

## What the owner needs to supply

- `SMTP_USER` and `SMTP_PASS` if quote requests should also arrive by email
- `CONTACT_TO_EMAIL` if leads should go somewhere other than `info@numarelectric.com`
- `LEAD_WEBHOOK_URL` (and optional `LEAD_WEBHOOK_SECRET`) so the CRM still receives the lead when email is down or unset. At least one of SMTP or the webhook must be set or the form returns an error
- Google Ads conversion id and form-conversion label, when that conversion action exists. The placeholder in `lib/analytics.ts` stays empty until then
- A redeploy after any `NEXT_PUBLIC_*` change, including a GA4 measurement-id override

Hours are Monday–Friday, 7:00 AM–7:00 PM, closed Saturday and Sunday. Visible copy uses `BUSINESS_HOURS` in `lib/constants.ts`. Structured data uses `SCHEMA_OPENING_HOURS` (`Mo-Fr 07:00-19:00`) in the same file. Change both together.

## Ads landing and attribution

Google Ads auto-tagging supplies `gclid`, `gbraid`, or `wbraid`. UTMs can be added on the final URL. The first landing that includes those parameters is stored in `sessionStorage` and a first-party cookie (`numar_attr`, 90 days, `SameSite=Lax`). Later pages in the visit do not wipe them. A direct visit is replaced if a later landing includes a click id or UTM. The quote email and webhook include the landing page, referrer, the page that submitted the form, and the campaign fields.

Quote buttons on service and city pages scroll to the form on that page (`#contact`), so the landing URL keeps its parameters. The form reads `?service=` as a service name or page slug (`EV Charger Installation` or `ev-charger-installation`) and preselects it. Service pages also preselect their own service.

The form uses a honeypot, rejects submits faster than 2 seconds or older than 24 hours, and rate-limits each IP to 5 requests per 10 minutes on that server instance. On Vercel the limit is per instance, not global.

## Blog

Published articles live in `content/blog/*.md`. Drafts stay out of the index, the sitemap, and the site (the URL 404s).

```md
---
title: Panel upgrades in Scottsdale
description: When a 100 amp service is not enough for a home charger.
date: 2026-12-09
draft: false
---

## What to check first

A short paragraph with **bold**, *italic*, and a [link](/electrical-service-panel-upgrades).

- One item
- Another item
```

`title`, `description`, and `date` (`YYYY-MM-DD`) are required. Set `draft: true` while writing. The filename is the URL slug (`/blog/panel-upgrades-in-scottsdale`) and must be lowercase letters, numbers, and hyphens. Supported body syntax is headings (`#` through `###`), paragraphs, bullet and numbered lists, bold, italic, and links.

With no published posts, `/blog` renders an empty state and is still listed in the sitemap.
