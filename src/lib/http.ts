/** Respostas para formulários com envio progressivo: JSON para fetch, redirect para POST clássico. */
export function wantsJson(req: Request): boolean {
  return (req.headers.get("accept") ?? "").includes("application/json");
}

export function formResult(req: Request, ok: boolean, message: string, redirectTo: string, status = ok ? 200 : 400): Response {
  if (wantsJson(req)) {
    return new Response(JSON.stringify({ ok, message }), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
  }
  const url = new URL(redirectTo, req.url);
  url.searchParams.set(ok ? "sent" : "error", "1");
  return Response.redirect(url.toString(), 303);
}

export function clientIp(req: Request): string {
  return req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "0.0.0.0";
}

export const EMAIL_RE = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

export function str(v: FormDataEntryValue | null, max: number): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
