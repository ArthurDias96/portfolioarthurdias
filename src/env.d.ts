/// <reference types="astro/client" />

declare namespace Cloudflare {
  interface Env {
  DB: D1Database;
  MEDIA?: R2Bucket;
  ASSETS: Fetcher;

  SITE_URL: string;
  GITHUB_USERNAME: string;
  NEWSLETTER_FROM: string;
  CONTACT_TO: string;
  TURNSTILE_SITE_KEY: string;
  CF_ANALYTICS_TOKEN: string;

  // Segredos (wrangler secret put / .dev.vars)
  ADMIN_PASSWORD_HASH?: string;
  SESSION_SECRET?: string;
  RESEND_API_KEY?: string;
  RESEND_WEBHOOK_SECRET?: string;
  TURNSTILE_SECRET?: string;
  GITHUB_TOKEN?: string;
  ANTHROPIC_API_KEY?: string;
  ANTHROPIC_MODEL?: string;
  }
}

/** O mesmo tipo, global, para handlers (scheduled) e funções que recebem env. */
interface Env extends Cloudflare.Env {}

declare namespace App {
  interface Locals {
    locale: import("./i18n/ui").Locale;
    /** Caminho sem prefixo de idioma, ex.: /blog/meu-post */
    basePath: string;
    isAdmin: boolean;
    cfContext?: ExecutionContext;
  }
}
