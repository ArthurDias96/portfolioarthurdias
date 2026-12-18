/**
 * Validação e gravação das coleções do painel. Campos derivados (HTML do Markdown,
 * sumário, tempo de leitura) são calculados aqui, no momento em que o conteúdo é salvo.
 */
import { db, nowSql } from "~/lib/db";
import { renderMarkdown, slugify } from "~/lib/markdown";
import { isLocale } from "~/i18n";
import type { Collection, Field } from "./collections";

export type Row = Record<string, any>;

/** O painel trabalha em horário de Brasília (UTC−3, sem horário de verão desde 2019); o banco guarda UTC. */
const BRT_OFFSET_H = 3;
export function brtInputToUtc(v: string): string | null {
  const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/.exec(v);
  if (!m) return null;
  const d = new Date(`${m[1]}T${m[2]}:${m[3]}:00Z`);
  d.setUTCHours(d.getUTCHours() + BRT_OFFSET_H);
  return d.toISOString().slice(0, 19).replace("T", " ");
}
export function utcToBrtInput(v: string | null | undefined): string {
  if (!v) return "";
  const d = new Date(v.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return "";
  d.setUTCHours(d.getUTCHours() - BRT_OFFSET_H);
  return d.toISOString().slice(0, 16);
}

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function readField(f: Field, form: FormData): { value: unknown; error?: string } {
  const raw = form.get(f.name);
  const s = typeof raw === "string" ? raw.replace(/\r\n/g, "\n") : "";
  switch (f.type) {
    case "checkbox":
      return { value: raw ? 1 : 0 };
    case "number": {
      const n = s.trim() === "" ? 100 : Number(s);
      return Number.isFinite(n) ? { value: Math.round(n) } : { value: 100, error: "Número inválido." };
    }
    case "datetime": {
      if (!s.trim()) return { value: null };
      const v = brtInputToUtc(s.trim());
      return v ? { value: v } : { value: null, error: "Data inválida." };
    }
    case "list":
      return { value: s.split(",").map((x) => x.trim()).filter(Boolean).join(", ") };
    case "locale":
      return isLocale(s) ? { value: s } : { value: "pt", error: "Idioma inválido." };
    case "slug": {
      const v = s.trim() ? slugify(s.trim()) : slugify(String(form.get(f.from ?? "title") ?? ""));
      return SLUG_RE.test(v) ? { value: v.slice(0, 96) } : { value: v, error: "Use letras minúsculas, números e hífens." };
    }
    case "url": {
      const v = s.trim();
      if (!v) return { value: "" };
      if (v.startsWith("/")) return { value: v };
      try {
        const u = new URL(v);
        if (u.protocol !== "https:" && u.protocol !== "http:") throw 0;
        return { value: u.toString() };
      } catch {
        return { value: v, error: "URL inválida (use https://… ou um caminho /media/…)." };
      }
    }
    case "select": {
      const ok = !f.options || f.options.some((o) => o.value === s);
      return ok ? { value: s } : { value: "", error: "Opção inválida." };
    }
    default: {
      const v = f.type === "markdown" ? s : s.trim();
      if (f.max && v.length > f.max) return { value: v.slice(0, f.max), error: `Máximo de ${f.max} caracteres.` };
      return { value: v };
    }
  }
}

export function parseForm(c: Collection, form: FormData): { values: Row; errors: Record<string, string> } {
  const values: Row = {};
  const errors: Record<string, string> = {};
  for (const f of c.fields) {
    const { value, error } = readField(f, form);
    values[f.name] = value;
    if (error) errors[f.name] = error;
    else if (f.required && (value === "" || value === null)) errors[f.name] = "Obrigatório.";
  }
  if (c.table === "experiences") {
    for (const k of ["start_date", "end_date"]) {
      if (values[k] && !/^\d{4}(-\d{2})?$/.test(values[k])) errors[k] = "Formato AAAA-MM.";
    }
  }
  return { values, errors };
}

/** Grava o registro (insert ou update) e devolve o id. Lança Error com mensagem amigável. */
export async function saveRow(c: Collection, id: number | null, values: Row, extra: Row = {}): Promise<number> {
  const v: Row = { ...values, ...c.fixed, ...extra };

  if (c.table === "posts") {
    const r = renderMarkdown(v.body_md ?? "");
    v.body_html = r.html;
    v.toc = JSON.stringify(r.toc);
    v.reading_minutes = r.readingMinutes;
    if (v.status === "published" && !v.published_at) v.published_at = nowSql();
  }
  if (c.table === "campaigns") v.body_html = renderMarkdown(v.body_md ?? "").html;
  if (["posts", "projects", "experiences", "milestones", "now_entries", "campaigns"].includes(c.table)) v.updated_at = nowSql();

  const D = db();
  try {
    if (id) {
      const keys = Object.keys(v);
      await D.prepare(`UPDATE ${c.table} SET ${keys.map((k) => `${k} = ?`).join(", ")} WHERE id = ?`)
        .bind(...keys.map((k) => v[k]), id).run();
      return id;
    }
    if (c.translatable && !v.translation_group) v.translation_group = crypto.randomUUID();
    const keys = Object.keys(v);
    const res = await D.prepare(`INSERT INTO ${c.table} (${keys.join(", ")}) VALUES (${keys.map(() => "?").join(", ")}) RETURNING id`)
      .bind(...keys.map((k) => v[k])).first<{ id: number }>();
    return res!.id;
  } catch (err) {
    const msg = String((err as Error).message);
    if (msg.includes("UNIQUE")) throw new Error("Já existe um registro com este slug/URL neste idioma.");
    throw err;
  }
}

export async function getRow(c: Collection, id: number): Promise<Row | null> {
  const where = Object.keys(c.fixed ?? {}).map((k) => ` AND ${k} = ?`).join("");
  return db().prepare(`SELECT * FROM ${c.table} WHERE id = ?${where}`).bind(id, ...Object.values(c.fixed ?? {})).first<Row>();
}

export async function deleteRow(c: Collection, id: number) {
  const where = Object.keys(c.fixed ?? {}).map((k) => ` AND ${k} = ?`).join("");
  await db().prepare(`DELETE FROM ${c.table} WHERE id = ?${where}`).bind(id, ...Object.values(c.fixed ?? {})).run();
}

/** Cria a versão no outro idioma copiando o conteúdo como rascunho, no mesmo translation_group. */
export async function createTranslation(c: Collection, row: Row, locale: string): Promise<number> {
  const existing = await db().prepare(`SELECT id FROM ${c.table} WHERE translation_group = ? AND locale = ?`).bind(row.translation_group, locale).first<{ id: number }>();
  if (existing) return existing.id;
  const values: Row = {};
  for (const f of c.fields) values[f.name] = row[f.name];
  values.locale = locale;
  if (c.publishField === "status") { values.status = "draft"; values.published_at = row.published_at; }
  if (c.publishField === "published") values.published = 0;
  if ("slug" in values) values.slug = `${row.slug}-${locale}`;
  return saveRow(c, null, values, { translation_group: row.translation_group });
}
