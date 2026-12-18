/** Proteções para formulários públicos: rate limit em D1, honeypot e Cloudflare Turnstile. */
import { env } from "cloudflare:workers";
import { db } from "./db";
import { sha256 } from "./crypto";

/** Retorna true se a requisição ainda está dentro do limite. */
export async function rateLimit(bucket: string, ip: string, max: number, windowSeconds: number): Promise<boolean> {
  const key = `${bucket}:${await sha256(`${ip}:${env.SESSION_SECRET ?? "salt"}`)}`;
  const now = Math.floor(Date.now() / 1000);
  const row = await db()
    .prepare(`INSERT INTO rate_limits (key, count, window_start) VALUES (?1, 1, ?2)
      ON CONFLICT(key) DO UPDATE SET
        count = CASE WHEN rate_limits.window_start <= ?2 - ?3 THEN 1 ELSE rate_limits.count + 1 END,
        window_start = CASE WHEN rate_limits.window_start <= ?2 - ?3 THEN ?2 ELSE rate_limits.window_start END
      RETURNING count`)
    .bind(key, now, windowSeconds)
    .first<{ count: number }>();
  return (row?.count ?? 1) <= max;
}

export async function hashIp(ip: string): Promise<string> {
  return (await sha256(`${ip}:${env.SESSION_SECRET ?? "salt"}`)).slice(0, 32);
}

export function turnstileEnabled(): boolean {
  return Boolean(env.TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET);
}

export async function verifyTurnstile(token: string | null, ip: string): Promise<boolean> {
  if (!turnstileEnabled()) return true;
  if (!token) return false;
  const body = new FormData();
  body.append("secret", env.TURNSTILE_SECRET!);
  body.append("response", token);
  body.append("remoteip", ip);
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
  const data = (await res.json()) as { success: boolean };
  return data.success === true;
}

/** Campo invisível: robôs preenchem, pessoas não. */
export const HONEYPOT = "website";
