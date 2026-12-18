/**
 * Cliente mínimo da API do Resend (https://resend.com/docs/api-reference).
 * Requer RESEND_API_KEY e um remetente de domínio verificado em NEWSLETTER_FROM.
 */
import { env } from "cloudflare:workers";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers?: Record<string, string>;
  tags?: { name: string; value: string }[];
  replyTo?: string;
}

export function emailConfigured(): boolean {
  return Boolean(env.RESEND_API_KEY && env.NEWSLETTER_FROM);
}

function toPayload(m: EmailMessage) {
  return {
    from: env.NEWSLETTER_FROM,
    to: [m.to],
    subject: m.subject,
    html: m.html,
    text: m.text,
    headers: m.headers,
    tags: m.tags,
    reply_to: m.replyTo,
  };
}

async function call(path: string, body: unknown, idempotencyKey?: string) {
  const res = await fetch(`https://api.resend.com${path}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as any;
  if (!res.ok) throw new Error(`Resend ${res.status}: ${data?.message ?? res.statusText}`);
  return data;
}

export async function sendEmail(m: EmailMessage): Promise<string> {
  if (!emailConfigured()) throw new Error("E-mail não configurado (RESEND_API_KEY / NEWSLETTER_FROM).");
  const data = await call("/emails", toPayload(m));
  return data.id as string;
}

/** Envia até 100 e-mails por chamada. Retorna os ids na mesma ordem. */
export async function sendBatch(messages: EmailMessage[], idempotencyKey?: string): Promise<string[]> {
  if (!emailConfigured()) throw new Error("E-mail não configurado (RESEND_API_KEY / NEWSLETTER_FROM).");
  if (messages.length > 100) throw new Error("Lote máximo do Resend é 100.");
  const data = await call("/emails/batch", messages.map(toPayload), idempotencyKey);
  return (data.data ?? []).map((d: { id: string }) => d.id);
}
