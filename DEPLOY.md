# GetFormKit — Production Deployment Guide (Cloudflare)

This guide takes GetFormKit from local dev to **global production on Cloudflare** for **~\$0/mo** at launch (~\$5/mo Workers Paid once past free limits).

---

## 1. Authenticate Wrangler
```powershell
cd E:\getformkit\apps\api
npx wrangler login
```

## 2. Create Production D1 Database & Apply Migrations
```powershell
npx wrangler d1 create getformkit-db
```
Copy the returned `database_id` into `apps/api/wrangler.jsonc`, then apply migrations:
```powershell
npx wrangler d1 migrations apply getformkit-db --remote
```

## 3. Create R2 Bucket (for Paid File Uploads — \$0 Egress)
```powershell
npx wrangler r2 bucket create getformkit-uploads
```
Add the binding inside `apps/api/wrangler.jsonc`:
```jsonc
"r2_buckets": [
  {
    "binding": "UPLOADS",
    "bucket_name": "getformkit-uploads"
  }
]
```

## 4. Set Production Secrets
```powershell
npx wrangler secret put RESEND_API_KEY
npx wrangler secret put EMAIL_FROM
npx wrangler secret put TURNSTILE_SECRET_KEY
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put SECRETS_ENCRYPTION_KEY   # long random string; back it up and never change it
npx wrangler secret put DODO_API_KEY
npx wrangler secret put DODO_WEBHOOK_KEY
npx wrangler secret put DODO_ENVIRONMENT          # test_mode or live_mode
npx wrangler secret put DODO_PRODUCT_PRO
npx wrangler secret put DODO_PRODUCT_AI
npx wrangler secret put DODO_PRODUCT_AGENCY
npx wrangler secret put DODO_PRODUCT_PRO_YEARLY
npx wrangler secret put DODO_PRODUCT_AI_YEARLY
npx wrangler secret put DODO_PRODUCT_AGENCY_YEARLY
npx wrangler secret put APP_URL                   # e.g. https://getformkit.com
```

## 5. Deploy the Edge API Worker
```powershell
cd E:\getformkit\apps\api
npx wrangler deploy
```
Note the live URL (e.g., `https://getformkit-api.<subdomain>.workers.dev`), or attach custom domain `api.getformkit.com` in Cloudflare Dashboard → Workers → Settings → Domains & Routes.

## 6. Deploy the Frontend (`apps/web`) to Cloudflare Pages
```powershell
cd E:\getformkit
$env:VITE_API_URL="https://api.getformkit.com"
pnpm --filter @getformkit/web build
npx wrangler pages deploy apps/web/dist --project-name=getformkit-web
```
Attach custom domain `getformkit.com` in Cloudflare Pages → Custom domains.

## 7. Email Deliverability (Critical Before Public Launch)
In your sending domain DNS (Cloudflare):
* Verify **SPF** (`TXT`)
* Verify **DKIM** (`CNAME` / `TXT` provided by Resend or Amazon SES)
* Add **DMARC** (`_dmarc.getformkit.com` → `v=DMARC1; p=quarantine; rua=mailto:abuse@getformkit.com`)
* Create an inbox or email routing for **`abuse@getformkit.com`**

## 8. Dodo Payments Setup (Billing)
Do this in **test mode** first, then repeat it in live mode with live keys, products and `DODO_ENVIRONMENT=live_mode`.
1. Create six subscription products: Pro \$15/month and \$144/year, AI Lead \$29/month and \$276/year, Agency \$59/month and \$564/year. Store each product ID in the matching `DODO_PRODUCT_*` secret.
2. Create an API key with write access and store it as `DODO_API_KEY`.
3. Add a webhook for all `subscription.*` events with the URL `https://api.getformkit.com/webhooks/dodo`. Store its signing secret as `DODO_WEBHOOK_KEY`.
4. Test each path: buy a plan, change plan, cancel in the portal, and use a declined card.

## 9. Cost & Upgrade Checkpoints
* **Launch (0–1K users):** Cloudflare Free tier + Resend free (3,000 emails/mo) → **\$0/mo** (+ ~\$10–\$15/yr domain)
* **Early traction (10K–100K/mo):** Workers Paid (**\$5/mo**) + Amazon SES (**\$0.10/1,000 emails**) + R2 → **~\$17–\$22/mo**
* **1M+/mo:** Move DB to Postgres (Neon via Hyperdrive or Hetzner) while keeping Workers as your global edge API.
