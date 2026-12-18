import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { db } from "~/lib/db";
import { rateLimit, verifyTurnstile, HONEYPOT } from "~/lib/guard";
import { formResult, clientIp, EMAIL_RE, str } from "~/lib/http";
import { sendEmail, emailConfigured } from "~/lib/email/resend";
import { contactNotification } from "~/lib/email/templates";
import { getSite } from "~/lib/settings";
import { isLocale, localizePath, t, defaultLocale } from "~/i18n";

export const POST: APIRoute = async ({ request, locals }) => {
  const form = await request.formData().catch(() => null);
  const rawLocale = str(form?.get("locale") ?? null, 5);
  const locale = isLocale(rawLocale) ? rawLocale : defaultLocale;
  const back = localizePath("/contact", locale);
  if (!form) return formResult(request, false, t(locale, "form.error"), back);
  if (str(form.get(HONEYPOT), 200)) return formResult(request, true, t(locale, "contact.ok"), back);

  const ip = clientIp(request);
  if (!(await rateLimit("contact", ip, 5, 3600))) return formResult(request, false, t(locale, "form.rate"), back, 429);

  const name = str(form.get("name"), 100);
  const email = str(form.get("email"), 200);
  const subject = str(form.get("subject"), 160);
  const body = str(form.get("message"), 5000);
  if (!name || !EMAIL_RE.test(email) || body.length < 10) return formResult(request, false, t(locale, "form.invalid"), back);
  if (!(await verifyTurnstile(str(form.get("cf-turnstile-response"), 4096) || null, ip))) return formResult(request, false, t(locale, "form.invalid"), back);

  await db().prepare("INSERT INTO messages (name, email, subject, body) VALUES (?, ?, ?, ?)").bind(name, email, subject, body).run();

  // Notificação por e-mail (opcional). A mensagem já está salva no painel de qualquer forma.
  const to = env.CONTACT_TO || (await getSite()).email;
  if (emailConfigured() && to) {
    const n = contactNotification({ name, email, subject, body });
    const p = sendEmail({ to, subject: n.subject, html: n.html, text: n.text, replyTo: email }).catch((e) => console.error("[contact] email", e));
    locals.cfContext?.waitUntil(p);
  }
  return formResult(request, true, t(locale, "contact.ok"), back);
};
