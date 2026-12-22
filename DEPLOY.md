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
npx wrangler secret put PADDLE_WEBHOOK_SECRET
npx wrangler secret put PADDLE_PRICE_PRO
npx wrangler secret put PADDLE_PRICE_AI
npx wrangler secret put PADDLE_PRICE_AGENCY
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

## 8. Paddle Webhook Setup (Billing)
1. In Paddle Dashboard → Developer Tools → Notifications, create a webhook endpoint:
   * URL: `https://api.getformkit.com/webhooks/paddle`
   * Events: `subscription.activated`, `subscription.updated`, `subscription.canceled`
2. Store the signing secret via `npx wrangler secret put PADDLE_WEBHOOK_SECRET`.
3. When opening Paddle Checkout from your frontend, pass:
   ```json
   "customData": { "workspaceId": "<workspace.id>" }
   ```

## 9. Cost & Upgrade Checkpoints
* **Launch (0–1K users):** Cloudflare Free tier + Resend free (3,000 emails/mo) → **\$0/mo** (+ ~\$10–\$15/yr domain)
* **Early traction (10K–100K/mo):** Workers Paid (**\$5/mo**) + Amazon SES (**\$0.10/1,000 emails**) + R2 → **~\$17–\$22/mo**
* **1M+/mo:** Move DB to Postgres (Neon via Hyperdrive or Hetzner) while keeping Workers as your global edge API.
