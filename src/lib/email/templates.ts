/**
 * Templates de e-mail. HTML com estilos inline e tabela de layout (compatível com Gmail/Outlook),
 * na mesma linguagem visual do site: papel claro, tipografia serifada no corpo, mono nos metadados.
 */
import { escapeHtml } from "../markdown";
import type { Locale } from "~/i18n";

const INK = "#141414";
const MUTED = "#6b6b66";
const PAPER = "#f4f2ed";
const RULE = "#d9d5cc";
const ACCENT = "#0a64c8";

function shell(opts: { preheader?: string; label: string; body: string; footer: string; locale: Locale }) {
  return `<!doctype html>
<html lang="${opts.locale === "en" ? "en" : "pt-BR"}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>Arthur's Tech Brief</title></head>
<body style="margin:0;padding:0;background:${PAPER};">
<span style="display:none!important;opacity:0;color:transparent;height:0;width:0;overflow:hidden">${escapeHtml(opts.preheader ?? "")}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;">
<tr><td style="border-top:3px solid ${INK};padding:14px 0 10px;font-family:'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace;font-size:12px;letter-spacing:.04em;color:${MUTED};text-transform:uppercase;">
Arthur's Tech Brief &nbsp;/&nbsp; ${escapeHtml(opts.label)}
</td></tr>
<tr><td style="border-top:1px solid ${RULE};padding:28px 0;font-family:Georgia,'Source Serif 4',serif;font-size:17px;line-height:1.65;color:${INK};">
${opts.body}
</td></tr>
<tr><td style="border-top:1px solid ${RULE};padding:18px 0;font-family:'IBM Plex Mono',ui-monospace,Menlo,Consolas,monospace;font-size:12px;line-height:1.6;color:${MUTED};">
${opts.footer}
</td></tr>
</table></td></tr></table></body></html>`;
}

const btn = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="display:inline-block;background:${INK};color:#fff;text-decoration:none;font-family:Arial,sans-serif;font-size:15px;font-weight:600;padding:12px 20px;">${escapeHtml(label)}</a>`;

export function confirmEmail(opts: { name: string; url: string; locale: Locale }) {
  const pt = opts.locale !== "en";
  const hello = opts.name ? (pt ? `Oi, ${escapeHtml(opts.name)}.` : `Hi ${escapeHtml(opts.name)},`) : pt ? "Oi." : "Hi,";
  const subject = pt ? "Confirme sua inscrição no Arthur's Tech Brief" : "Confirm your Arthur's Tech Brief subscription";
  const body = `<p style="margin:0 0 16px">${hello}</p>
<p style="margin:0 0 24px">${pt ? "Recebi um pedido de inscrição com este e-mail. Para começar a receber a newsletter, confirme abaixo:" : "I received a subscription request with this email. To start receiving the newsletter, please confirm below:"}</p>
<p style="margin:0 0 24px">${btn(opts.url, pt ? "Confirmar inscrição" : "Confirm subscription")}</p>
<p style="margin:0;color:${MUTED};font-size:15px">${pt ? "Se não foi você, é só ignorar este e-mail. Nada acontece sem a confirmação." : "If this was not you, just ignore this email. Nothing happens without confirmation."}</p>
<p style="margin:24px 0 0">— Arthur</p>`;
  const html = shell({ label: pt ? "confirmação" : "confirmation", body, locale: opts.locale, footer: pt ? "Você recebeu este e-mail porque alguém se inscreveu com ele." : "You received this email because someone subscribed with it." });
  const text = `${pt ? "Confirme sua inscrição" : "Confirm your subscription"}: ${opts.url}`;
  return { subject, html, text };
}

export function campaignEmail(opts: { subject: string; preheader: string; bodyHtml: string; unsubUrl: string; webUrl?: string; locale: Locale }) {
  const pt = opts.locale !== "en";
  // Ajusta os elementos do HTML do Markdown para estilos inline básicos
  const body = opts.bodyHtml
    .replace(/<h2 id="[^"]*"><a[^>]*>#<\/a>/g, `<h2 style="font-family:Arial,sans-serif;font-size:20px;line-height:1.3;margin:28px 0 8px">`)
    .replace(/<h3 id="[^"]*"><a[^>]*>#<\/a>/g, `<h3 style="font-family:Arial,sans-serif;font-size:17px;margin:22px 0 6px">`)
    .replace(/<p>/g, '<p style="margin:0 0 16px">')
    .replace(/<a href=/g, `<a style="color:${ACCENT}" href=`)
    .replace(/<pre>/g, `<pre style="background:#ebe8e1;padding:14px;overflow:auto;font-size:13px;line-height:1.5">`)
    .replace(/<figcaption>[\s\S]*?<\/figcaption>/g, "")
    .replace(/<img /g, '<img style="max-width:100%;height:auto" ');
  const web = opts.webUrl ? ` &nbsp;·&nbsp; <a href="${escapeHtml(opts.webUrl)}" style="color:${MUTED}">${pt ? "ver no navegador" : "view in browser"}</a>` : "";
  const footer = `${pt ? "Você recebe esta carta porque se inscreveu no site de Arthur Dias." : "You get this letter because you subscribed on Arthur Dias's site."}<br>
<a href="${escapeHtml(opts.unsubUrl)}" style="color:${MUTED}">${pt ? "Cancelar inscrição" : "Unsubscribe"}</a>${web}`;
  const html = shell({ preheader: opts.preheader, label: escapeHtml(opts.subject), body: `<h1 style="font-family:Arial,sans-serif;font-size:28px;line-height:1.15;margin:0 0 20px;letter-spacing:-.01em">${escapeHtml(opts.subject)}</h1>${body}`, footer, locale: opts.locale });
  const text = `${opts.subject}\n\n${opts.bodyHtml.replace(/<[^>]+>/g, "").replace(/\n{3,}/g, "\n\n").trim()}\n\n${pt ? "Cancelar inscrição" : "Unsubscribe"}: ${opts.unsubUrl}`;
  return { html, text };
}

export function contactNotification(opts: { name: string; email: string; subject: string; body: string }) {
  const html = shell({
    label: "contato",
    locale: "pt",
    body: `<p style="margin:0 0 8px"><strong>${escapeHtml(opts.name)}</strong> &lt;${escapeHtml(opts.email)}&gt;</p>
<p style="margin:0 0 16px;color:${MUTED}">${escapeHtml(opts.subject || "(sem assunto)")}</p>
<p style="margin:0;white-space:pre-wrap">${escapeHtml(opts.body)}</p>`,
    footer: "Mensagem enviada pelo formulário de contato do site. Também está salva no painel.",
  });
  return { subject: `[site] ${opts.subject || "Nova mensagem"} — ${opts.name}`, html, text: `${opts.name} <${opts.email}>\n\n${opts.body}` };
}
