/** Exporta inscritos em CSV (mesmos filtros da lista). Apenas admin. */
import type { APIRoute } from "astro";
import { db } from "~/lib/db";
import { INTERESTS } from "~/lib/newsletter";

const cell = (v: unknown) => {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`; // evita injeção de fórmula em planilhas
  return `"${s.replace(/"/g, '""')}"`;
};

export const GET: APIRoute = async ({ url, locals }) => {
  if (!locals.isAdmin) return new Response("Forbidden", { status: 403 });
  const status = url.searchParams.get("status") ?? "";
  const interest = url.searchParams.get("interest") ?? "";
  const where: string[] = [];
  const binds: string[] = [];
  if (["pending", "confirmed", "unsubscribed"].includes(status)) { where.push("status = ?"); binds.push(status); }
  if ((INTERESTS as readonly string[]).includes(interest)) { where.push("(',' || interests || ',') LIKE ?"); binds.push(`%,${interest},%`); }
  const { results } = await db()
    .prepare(`SELECT email, name, status, locale, interests, created_at, consent_at, consent_text, confirmed_at, unsubscribed_at FROM subscribers ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at`)
    .bind(...binds)
    .all<Record<string, unknown>>();
  const cols = ["email", "name", "status", "locale", "interests", "created_at", "consent_at", "consent_text", "confirmed_at", "unsubscribed_at"];
  const csv = [cols.join(","), ...results.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\r\n");
  return new Response("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="inscritos-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
};
