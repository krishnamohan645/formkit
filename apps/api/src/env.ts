export interface Env {
  DB: D1Database;
  UPLOADS?: R2Bucket;
  ENVIRONMENT?: string; // "development" | "production"
  APP_URL?: string;
  RESEND_API_KEY?: string;
  POSTMARK_SERVER_TOKEN?: string;
  EMAIL_FROM?: string;
  TURNSTILE_SECRET_KEY?: string;
  HCAPTCHA_SECRET_KEY?: string;
  RECAPTCHA_SECRET_KEY?: string;
  GEMINI_API_KEY?: string;
  PADDLE_WEBHOOK_SECRET?: string;
  PADDLE_PRICE_PRO?: string;
  PADDLE_PRICE_AI?: string;
  PADDLE_PRICE_AGENCY?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
}
