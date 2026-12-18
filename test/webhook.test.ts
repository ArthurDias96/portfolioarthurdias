import { describe, it, expect, beforeAll } from "vitest";
import { env } from "cloudflare:workers";
import { verifyResendWebhook } from "~/lib/newsletter";
import { hmac, toB64Url } from "~/lib/crypto";

const rawKey = new TextEncoder().encode("chave-de-teste-do-webhook-123456");
const b64 = btoa(String.fromCharCode(...rawKey));

beforeAll(() => { env.RESEND_WEBHOOK_SECRET = `whsec_${b64}`; });

async function signed(body: string, ts = Math.floor(Date.now() / 1000), key = rawKey) {
  const sig = await hmac(key, `msg_1.${ts}.${body}`, "b64");
  return new Request("https://x/api/webhooks/resend", {
    method: "POST",
    headers: { "svix-id": "msg_1", "svix-timestamp": String(ts), "svix-signature": `v1,${sig}` },
  });
}

describe("webhook do Resend (svix)", () => {
  it("aceita assinatura válida", async () => {
    const body = '{"type":"email.delivered"}';
    expect(await verifyResendWebhook(await signed(body), body)).toBe(true);
  });
  it("rejeita corpo alterado", async () => {
    expect(await verifyResendWebhook(await signed("{}"), '{"x":1}')).toBe(false);
  });
  it("rejeita timestamp antigo (replay)", async () => {
    const old = Math.floor(Date.now() / 1000) - 3600;
    expect(await verifyResendWebhook(await signed("{}", old), "{}")).toBe(false);
  });
  it("rejeita chave errada", async () => {
    const other = new TextEncoder().encode("outra-chave-qualquer-0000000000");
    expect(await verifyResendWebhook(await signed("{}", undefined, other), "{}")).toBe(false);
  });
  void toB64Url;
});
