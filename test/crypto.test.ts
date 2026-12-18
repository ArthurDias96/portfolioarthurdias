import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, hmac, safeEqual, randomToken } from "~/lib/crypto";

describe("crypto", () => {
  it("hash de senha PBKDF2 verifica só a senha certa", async () => {
    const stored = await hashPassword("uma senha longa o bastante", 1000);
    expect(stored).toMatch(/^pbkdf2\$1000\$/);
    expect(await verifyPassword("uma senha longa o bastante", stored)).toBe(true);
    expect(await verifyPassword("outra senha qualquer", stored)).toBe(false);
    expect(await verifyPassword("x", "formato-invalido")).toBe(false);
  });

  it("hmac determinístico e comparação em tempo constante", async () => {
    const a = await hmac("segredo", "payload");
    expect(a).toBe(await hmac("segredo", "payload"));
    expect(a).not.toBe(await hmac("outro", "payload"));
    expect(safeEqual(a, a)).toBe(true);
    expect(safeEqual(a, a.slice(1))).toBe(false);
  });

  it("tokens aleatórios", () => {
    const t = randomToken();
    expect(t.length).toBeGreaterThanOrEqual(32);
    expect(t).not.toBe(randomToken());
  });
});
