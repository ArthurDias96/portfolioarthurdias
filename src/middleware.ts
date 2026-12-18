/**
 * Middleware global:
 * 1. Idioma: /en/... é reescrito internamente para a mesma página com locals.locale = 'en'.
 *    Assim cada página existe uma vez só, e novos idiomas não duplicam arquivos.
 * 2. Preferência de idioma salva em cookie (definida ao trocar de idioma) é respeitada.
 * 3. Painel /admin exige sessão; rascunhos podem ser pré-visualizados por quem está logado.
 * 4. Cabeçalhos de segurança em todas as respostas.
 */
import { defineMiddleware } from "astro:middleware";
import { splitLocale, localizePath, isLocale, defaultLocale } from "~/i18n";
import { readSession } from "~/lib/auth";

const NO_LOCALE = /^\/(admin|api|media|_astro|_image|rss\.xml|sitemap\.xml|robots\.txt|llms\.txt|favicon)/;

export const onRequest = defineMiddleware(async (ctx, next) => {
  const url = ctx.url;
  if (url.pathname.startsWith("/_image") || url.pathname.startsWith("/_astro")) return next();
  const secure = url.protocol === "https:";
  const { locale, path } = splitLocale(url.pathname);

  ctx.locals.locale = NO_LOCALE.test(path) ? defaultLocale : locale;
  ctx.locals.basePath = path;
  ctx.locals.isAdmin = await readSession(ctx.cookies, secure);

  const isAdminArea = path.startsWith("/admin");
  if (isAdminArea && !ctx.locals.isAdmin && path !== "/admin/login") {
    return ctx.redirect(`/admin/login?next=${encodeURIComponent(url.pathname)}`, 303);
  }

  // Preferência explícita de idioma (cookie definido pelo seletor). Robôs não têm cookie.
  const pref = ctx.cookies.get("lang")?.value;
  if (ctx.request.method === "GET" && isLocale(pref) && pref !== locale && !NO_LOCALE.test(path) && !url.searchParams.has("token")) {
    const dest = localizePath(path, pref) + url.search;
    return ctx.redirect(dest, 302);
  }

  const raw = locale !== defaultLocale && !NO_LOCALE.test(path) ? await next(path + url.search) : await next();
  // Algumas respostas (assets, fetch repassado) têm headers imutáveis: clona antes de ajustar.
  let response = raw;
  try { raw.headers.set("X-Content-Type-Options", "nosniff"); }
  catch { response = new Response(raw.body, raw); }

  const h = response.headers;
  h.set("X-Content-Type-Options", "nosniff");
  h.set("Referrer-Policy", "strict-origin-when-cross-origin");
  h.set("X-Frame-Options", "DENY");
  h.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), interest-cohort=()");
  if (secure) h.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  if (!h.has("Content-Security-Policy")) {
    h.set(
      "Content-Security-Policy",
      [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com https://static.cloudflareinsights.com",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: https:",
        "font-src 'self'",
        "connect-src 'self' https://cloudflareinsights.com",
        "frame-src https://challenges.cloudflare.com",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join("; "),
    );
  }
  if (isAdminArea || ctx.locals.isAdmin) {
    h.set("Cache-Control", "private, no-store");
    if (isAdminArea) h.set("X-Robots-Tag", "noindex, nofollow");
  }
  return response;
});
