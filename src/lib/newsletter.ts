/**
 * Arthur's Tech Brief — inscrição com double opt-in, cancelamento, envio de campanhas e métricas.
 * Funções recebem `Env` explicitamente quando rodam fora de uma requisição (cron).
 */
import { env as globalEnv } from "cloudflare:workers";
import { randomToken, hmac, safeEqual, fromB64 } from "./crypto";
import { sendBatch, sendEmail, emailConfigured, type EmailMessage } from "./email/resend";
import { campaignEmail, confirmEmail } from "./email/templates";
import { localizePath, type Locale } from "~/i18n";
import { nowSql, type Campaign } from "./db";

export const INTERESTS = ["dev", "ai", "career", "business"] as const;
export type Interest = (typeof INTERESTS)[number];

function siteUrl(e: Env = globalEnv) {
  return (e.SITE_URL || "").replace(/\/$/, "");
}

export function unsubscribeUrl(token: string, locale: Locale, e: Env = globalEnv) {
  return `${siteUrl(e)}${localizePath("/newsletter/unsubscribe", locale)}?token=${encodeURIComponent(token)}`;
}

export type SubscribeResult = "pending" | "already" | "resent";

/**
 * Cria (ou reaproveita) a inscrição pendente e envia o e-mail de confirmação.
 * Resposta é sempre neutra para não revelar quem está inscrito.
 */
export async function subscribe(input: { email: string; name: string; locale: Locale; interests: string[]; consentText: string; ipHash: string }): Promise<SubscribeResult> {
  const db = globalEnv.DB;
  const email = input.email.trim().toLowerCase();
  const existing = await db.prepare("SELECT id, status FROM subscribers WHERE email = ?").bind(email).first<{ id: number; status: string }>();
  if (existing?.status === "confirmed") return "already";

  const confirmToken = randomToken();
  if (existing) {
    await db
      .prepare(`UPDATE subscribers SET name = ?, locale = ?, interests = ?, status = 'pending', confirm_token = ?, consent_text = ?, consent_at = ?, consent_ip_hash = ?, unsubscribed_at = NULL WHERE id = ?`)
      .bind(input.name, input.locale, input.interests.join(","), confirmToken, input.consentText, nowSql(), input.ipHash, existing.id)
      .run();
  } else {
    await db
      .prepare(`INSERT INTO subscribers (email, name, locale, interests, status, confirm_token, unsub_token, consent_text, consent_at, consent_ip_hash)
        VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?)`)
      .bind(email, input.name, input.locale, input.interests.join(","), confirmToken, randomToken(), input.consentText, nowSql(), input.ipHash)
      .run();
  }

  const url = `${siteUrl()}${localizePath("/newsletter/confirm", input.locale)}?token=${encodeURIComponent(confirmToken)}`;
  const tpl = confirmEmail({ name: input.name, url, locale: input.locale });
  await sendEmail({ to: email, subject: tpl.subject, html: tpl.html, text: tpl.text, tags: [{ name: "kind", value: "confirm" }] });
  return existing ? "resent" : "pending";
}

export async function confirmSubscription(token: string): Promise<boolean> {
  if (!token || token.length < 20) return false;
  const res = await globalEnv.DB
    .prepare(`UPDATE subscribers SET status = 'confirmed', confirmed_at = ?, confirm_token = NULL WHERE confirm_token = ? AND status = 'pending'`)
    .bind(nowSql(), token)
    .run();
  return (res.meta.changes ?? 0) > 0;
}

export async function findByUnsubToken(token: string) {
  if (!token || token.length < 20) return null;
  return globalEnv.DB.prepare("SELECT id, email, status FROM subscribers WHERE unsub_token = ?").bind(token).first<{ id: number; email: string; status: string }>();
}

export async function unsubscribe(token: string): Promise<boolean> {
  if (!token || token.length < 20) return false;
  const res = await globalEnv.DB
    .prepare(`UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = ?, confirm_token = NULL WHERE unsub_token = ? AND status != 'unsubscribed'`)
    .bind(nowSql(), token)
    .run();
  return (res.meta.changes ?? 0) > 0 || !!(await findByUnsubToken(token));
}

// Envio de campanhas ------------------------------------------------------------

interface Recipient { id: number; email: string; unsub_token: string; locale: Locale }

function segmentWhere(segment: string): { sql: string; binds: string[] } {
  const parts = segment.split(",").map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return { sql: "", binds: [] };
  return {
    sql: " AND (" + parts.map(() => "(',' || interests || ',') LIKE ?").join(" OR ") + ")",
    binds: parts.map((p) => `%,${p},%`),
  };
}

export async function countRecipients(segment: string, e: Env = globalEnv): Promise<number> {
  const seg = segmentWhere(segment);
  const row = await e.DB.prepare(`SELECT COUNT(*) AS n FROM subscribers WHERE status = 'confirmed'${seg.sql}`).bind(...seg.binds).first<{ n: number }>();
  return row?.n ?? 0;
}

function buildMessage(c: Campaign, r: Recipient, e: Env): EmailMessage {
  const unsub = unsubscribeUrl(r.unsub_token, c.locale, e);
  const webUrl = c.is_public ? `${siteUrl(e)}${localizePath(`/newsletter/${c.slug}`, c.locale)}` : undefined;
  const { html, text } = campaignEmail({ subject: c.subject, preheader: c.preheader, bodyHtml: c.body_html, unsubUrl: unsub, webUrl, locale: c.locale });
  return {
    to: r.email,
    subject: c.subject,
    html,
    text,
    headers: {
      "List-Unsubscribe": `<${unsub}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
    tags: [{ name: "campaign", value: String(c.id) }],
  };
}

export async function sendTest(campaign: Campaign, to: string) {
  const fake: Recipient = { id: 0, email: to, unsub_token: "teste-sem-efeito-000000000", locale: campaign.locale };
  const msg = buildMessage(campaign, fake, globalEnv);
  return sendEmail({ ...msg, subject: `[teste] ${msg.subject}` });
}

/**
 * Envia a campanha para todos os inscritos confirmados do segmento, em lotes de 100.
 * É idempotente: cada destinatário ganha uma linha em `deliveries` antes do envio,
 * então uma execução interrompida continua de onde parou sem duplicar e-mails.
 */
export async function sendCampaign(campaignId: number, e: Env = globalEnv): Promise<{ sent: number; failed: number }> {
  if (!e.RESEND_API_KEY || !e.NEWSLETTER_FROM) throw new Error("E-mail não configurado.");
  const c = await e.DB.prepare("SELECT * FROM campaigns WHERE id = ?").bind(campaignId).first<Campaign>();
  if (!c) throw new Error("Campanha não encontrada.");
  if (c.status === "sent") return { sent: 0, failed: 0 };

  await e.DB.prepare("UPDATE campaigns SET status = 'sending', updated_at = ? WHERE id = ?").bind(nowSql(), c.id).run();

  const seg = segmentWhere(c.segment);
  // Reserva destinatários ainda não processados
  await e.DB
    .prepare(`INSERT OR IGNORE INTO deliveries (campaign_id, subscriber_id, status)
      SELECT ?, id, 'queued' FROM subscribers WHERE status = 'confirmed'${seg.sql}`)
    .bind(c.id, ...seg.binds)
    .run();

  let sent = 0;
  let failed = 0;
  for (;;) {
    const { results } = await e.DB
      .prepare(`SELECT d.id AS delivery_id, s.id, s.email, s.unsub_token, s.locale FROM deliveries d
        JOIN subscribers s ON s.id = d.subscriber_id
        WHERE d.campaign_id = ? AND d.status = 'queued' AND s.status = 'confirmed' LIMIT 100`)
      .bind(c.id)
      .all<Recipient & { delivery_id: number }>();
    if (!results.length) break;

    const messages = results.map((r) => buildMessage(c, r, e));
    try {
      const ids = await sendBatch(messages, `campaign-${c.id}-${results[0].delivery_id}`);
      const stmts = results.map((r, i) =>
        e.DB.prepare("UPDATE deliveries SET status = 'sent', resend_id = ?, updated_at = ? WHERE id = ?").bind(ids[i] ?? null, nowSql(), r.delivery_id),
      );
      await e.DB.batch(stmts);
      sent += results.length;
    } catch (err) {
      const msg = String((err as Error).message).slice(0, 300);
      await e.DB.batch(results.map((r) => e.DB.prepare("UPDATE deliveries SET status = 'failed', error = ?, updated_at = ? WHERE id = ?").bind(msg, nowSql(), r.delivery_id)));
      failed += results.length;
      console.error("[newsletter] lote falhou", msg);
    }
  }

  const total = await e.DB.prepare("SELECT COUNT(*) AS n FROM deliveries WHERE campaign_id = ? AND status != 'failed'").bind(c.id).first<{ n: number }>();
  await e.DB
    .prepare("UPDATE campaigns SET status = ?, sent_at = ?, recipients = ?, updated_at = ? WHERE id = ?")
    .bind(sent === 0 && failed > 0 ? "failed" : "sent", nowSql(), total?.n ?? sent, nowSql(), c.id)
    .run();
  return { sent, failed };
}

export async function runScheduledCampaigns(e: Env) {
  const { results } = await e.DB
    .prepare(`SELECT id FROM campaigns WHERE status = 'scheduled' AND scheduled_at <= ? ORDER BY scheduled_at LIMIT 5`)
    .bind(nowSql())
    .all<{ id: number }>();
  for (const { id } of results) {
    try {
      const r = await sendCampaign(id, e);
      console.log(`[newsletter] campanha ${id}: ${r.sent} enviados, ${r.failed} falhas`);
    } catch (err) {
      console.error(`[newsletter] campanha ${id}`, err);
      await e.DB.prepare("UPDATE campaigns SET status = 'failed' WHERE id = ?").bind(id).run();
    }
  }
}

// Webhooks do Resend (assinatura Svix) -----------------------------------------------

export async function verifyResendWebhook(req: Request, body: string): Promise<boolean> {
  const secret = globalEnv.RESEND_WEBHOOK_SECRET;
  if (!secret) return false;
  const id = req.headers.get("svix-id");
  const ts = req.headers.get("svix-timestamp");
  const sigHeader = req.headers.get("svix-signature");
  if (!id || !ts || !sigHeader) return false;
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const key = fromB64(secret.replace(/^whsec_/, ""));
  const expected = await hmac(key, `${id}.${ts}.${body}`, "b64");
  return sigHeader.split(" ").some((part) => {
    const [, sig] = part.split(",");
    return !!sig && safeEqual(sig, expected);
  });
}

export async function handleResendEvent(evt: { type: string; data: { email_id?: string } }) {
  const id = evt.data?.email_id;
  if (!id) return;
  const db = globalEnv.DB;
  const map: Record<string, string> = {
    "email.delivered": "UPDATE deliveries SET status = CASE WHEN status IN ('sent','queued') THEN 'delivered' ELSE status END, updated_at = ? WHERE resend_id = ?",
    "email.bounced": "UPDATE deliveries SET status = 'bounced', updated_at = ? WHERE resend_id = ?",
    "email.complained": "UPDATE deliveries SET status = 'complained', updated_at = ? WHERE resend_id = ?",
    "email.opened": "UPDATE deliveries SET opened = 1, updated_at = ? WHERE resend_id = ?",
    "email.clicked": "UPDATE deliveries SET clicked = 1, updated_at = ? WHERE resend_id = ?",
  };
  const sql = map[evt.type];
  if (!sql) return;
  await db.prepare(sql).bind(nowSql(), id).run();
  // Bounce definitivo ou reclamação de spam: para de enviar para esse endereço
  if (evt.type === "email.bounced" || evt.type === "email.complained") {
    await db
      .prepare(`UPDATE subscribers SET status = 'unsubscribed', unsubscribed_at = ? WHERE id = (SELECT subscriber_id FROM deliveries WHERE resend_id = ?)`)
      .bind(nowSql(), id)
      .run();
  }
}

export { emailConfigured };
