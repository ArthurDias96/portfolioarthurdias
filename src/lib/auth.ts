/**
 * Autenticação do painel: um único administrador.
 * - Senha verificada contra ADMIN_PASSWORD_HASH (PBKDF2, gerado por `npm run hash-password`).
 * - Sessão em cookie HttpOnly + Secure + SameSite=Strict, assinado com HMAC (SESSION_SECRET).
 * - Proteção CSRF: SameSite=Strict + checkOrigin do Astro em todo POST.
 */
import type { AstroCookies } from "astro";
import { env } from "cloudflare:workers";
import { hmac, safeEqual } from "./crypto";

export const SESSION_COOKIE = "__Host-ad_session";
const DEV_COOKIE = "ad_session"; // __Host- exige HTTPS; em dev local usamos um nome simples
const TTL_SECONDS = 60 * 60 * 12;

export function authConfigured(): boolean {
  return Boolean(env.ADMIN_PASSWORD_HASH && env.SESSION_SECRET && env.SESSION_SECRET.length >= 32);
}

function cookieName(secure: boolean) {
  return secure ? SESSION_COOKIE : DEV_COOKIE;
}

export async function createSession(cookies: AstroCookies, secure: boolean) {
  const exp = Math.floor(Date.now() / 1000) + TTL_SECONDS;
  const payload = `admin.${exp}`;
  const sig = await hmac(env.SESSION_SECRET!, payload);
  cookies.set(cookieName(secure), `${payload}.${sig}`, {
    httpOnly: true, secure, sameSite: "strict", path: "/", maxAge: TTL_SECONDS,
  });
}

export function destroySession(cookies: AstroCookies, secure: boolean) {
  cookies.delete(cookieName(secure), { path: "/", secure, httpOnly: true, sameSite: "strict" });
}

export async function readSession(cookies: AstroCookies, secure: boolean): Promise<boolean> {
  if (!authConfigured()) return false;
  const raw = cookies.get(cookieName(secure))?.value;
  if (!raw) return false;
  const parts = raw.split(".");
  if (parts.length !== 3) return false;
  const [who, expStr, sig] = parts;
  const exp = Number(expStr);
  if (who !== "admin" || !Number.isFinite(exp) || exp < Date.now() / 1000) return false;
  const expected = await hmac(env.SESSION_SECRET!, `${who}.${expStr}`);
  return safeEqual(sig, expected);
}
