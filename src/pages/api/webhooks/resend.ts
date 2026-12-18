/** Eventos de entrega do Resend (delivered, bounced, complained, opened, clicked) → métricas reais. */
import type { APIRoute } from "astro";
import { verifyResendWebhook, handleResendEvent } from "~/lib/newsletter";

export const POST: APIRoute = async ({ request }) => {
  const body = await request.text();
  if (!(await verifyResendWebhook(request, body))) return new Response("invalid signature", { status: 401 });
  try {
    await handleResendEvent(JSON.parse(body));
  } catch (err) {
    console.error("[webhook] resend", err);
    return new Response("error", { status: 500 });
  }
  return new Response("ok");
};
