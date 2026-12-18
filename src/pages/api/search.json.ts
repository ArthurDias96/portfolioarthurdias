/** Índice leve para a busca global / command palette. Só conteúdo publicado. */
import type { APIRoute } from "astro";
import { db } from "~/lib/db";
import { isLocale, localizePath, defaultLocale } from "~/i18n";

export const GET: APIRoute = async ({ url }) => {
  const lang = url.searchParams.get("lang");
  const locale = isLocale(lang) ? lang : defaultLocale;
  const D = db();
  const fallback = (table: string) => `(x.locale = ?1 OR (x.locale = '${defaultLocale}' AND NOT EXISTS (SELECT 1 FROM ${table} t WHERE t.translation_group = x.translation_group AND t.locale = ?1)))`;
  const [posts, projects] = await D.batch<{ type: string; slug: string; title: string; kind?: string }>([
    D.prepare(`SELECT x.type, x.slug, x.title FROM posts x WHERE ${fallback("posts")} AND x.status = 'published' AND x.published_at <= strftime('%Y-%m-%d %H:%M:%S','now') ORDER BY x.published_at DESC LIMIT 300`).bind(locale),
    D.prepare(`SELECT x.kind AS type, x.slug, x.title FROM projects x WHERE ${fallback("projects")} AND x.published = 1 ORDER BY x.sort LIMIT 200`).bind(locale),
  ]);
  const items = [
    ...projects.results.map((p) => ({ type: p.type === "lab" ? "lab" : "project", title: p.title, url: localizePath(`/${p.type === "lab" ? "lab" : "projects"}/${p.slug}`, locale) })),
    ...posts.results.map((p) => ({ type: p.type, title: p.title, url: localizePath(`/${p.type === "news" ? "news" : "blog"}/${p.slug}`, locale) })),
  ];
  return new Response(JSON.stringify({ items }), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
};
