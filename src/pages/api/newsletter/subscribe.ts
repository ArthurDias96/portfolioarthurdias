import type { APIRoute } from "astro";
import { subscribe, emailConfigured, INTERESTS } from "~/lib/newsletter";
import { rateLimit, verifyTurnstile, hashIp, HONEYPOT } from "~/lib/guard";
import { formResult, clientIp, EMAIL_RE, str } from "~/lib/http";
import { isLocale, localizePath, t, defaultLocale } from "~/i18n";

export const POST: APIRoute = async ({ request }) => {
  const form = await request.formData().catch(() => null);
  const rawLocale = str(form?.get("locale") ?? null, 5);
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  const back = localizePath("/newsletter", locale);
  if (!form) return formResult(request, false, t(locale, "form.error"), back);

  // Honeypot: responde como sucesso para não ensinar o robô
  if (str(form.get(HONEYPOT), 200)) return formResult(request, true, t(locale, "nl.ok"), back);

  const ip = clientIp(request);
  if (!(await rateLimit("nl", ip, 5, 3600))) return formResult(request, false, t(locale, "form.rate"), back, 429);

  const email = str(form.get("email"), 200).toLowerCase();
  const name = str(form.get("name"), 80);
  const consent = form.get("consent") === "1";
  const interests = form.getAll("interests").map(String).filter((i): i is (typeof INTERESTS)[number] => (INTERESTS as readonly string[]).includes(i));
  if (!EMAIL_RE.test(email) || !consent) return formResult(request, false, t(locale, "form.invalid"), back);

  if (!(await verifyTurnstile(str(form.get("cf-turnstile-response"), 4096) || null, ip))) {
    return formResult(request, false, t(locale, "form.invalid"), back);
  }

  if (!emailConfigured()) {
    console.error("[newsletter] RESEND_API_KEY/NEWSLETTER_FROM ausentes: inscrição não pode ser confirmada.");
    return formResult(request, false, locale === "en" ? "Subscriptions are temporarily unavailable." : "Inscrições temporariamente indisponíveis.", back, 503);
  }

  try {
    await subscribe({ email, name, locale, interests, consentText: t(locale, "nl.consent"), ipHash: await hashIp(ip) });
  } catch (err) {
    console.error("[newsletter] subscribe", err);
    return formResult(request, false, t(locale, "form.error"), back, 500);
  }
  // Mesma resposta para novo, reenvio e já inscrito: não revela quem está na lista
  return formResult(request, true, t(locale, "nl.ok"), back);
};
