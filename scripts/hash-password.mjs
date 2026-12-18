// Gera o hash PBKDF2 da senha do painel. Uso: npm run hash-password -- "minha senha forte"
// Depois: npx wrangler secret put ADMIN_PASSWORD_HASH (e cole o valor), ou coloque em .dev.vars.
import { webcrypto as crypto } from "node:crypto";

const password = process.argv[2];
if (!password || password.length < 12) {
  console.error('Use uma senha com pelo menos 12 caracteres: npm run hash-password -- "sua senha"');
  process.exit(1);
}
const b64url = (buf) => Buffer.from(buf).toString("base64url");
const iterations = 100000; // limite do PBKDF2 no Cloudflare Workers
const salt = crypto.getRandomValues(new Uint8Array(16));
const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations }, key, 256);
console.log(`pbkdf2$${iterations}$${b64url(salt)}$${b64url(bits)}`);
