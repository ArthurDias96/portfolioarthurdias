/** Sitemap dinâmico com alternâncias de idioma (hreflang) para cada URL. */
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { db } from "~/lib/db";
import { NAV } from "~/lib/nav";
import { locales, localeMeta, localizePath, type Locale } from "~/i18n";

interface Entry { alts: { locale: Locale; path: string }[]; lastmod?: string }

export const GET: APIRoute = async ({ url }) => {
  const origin = (env.SITE_URL || url.origin).replace(/\/$/, "");
  const entries: Entry[] = NAV.map((n) => ({ alts: locales.map((l) => ({ locale: l, path: n.path })) }));

  const D = db();
  const [posts, projects, issues] = await D.batch<any>([
    D.prepare(`SELECT type, locale, slug, translation_group, updated_at FROM posts WHERE status = 'published' AND published_at <= strftime('%Y-%m-%d %H:%M:%S','now')`),
    D.prepare(`SELECT kind, locale, slug, translation_group, updated_at FROM projects WHERE published = 1`),
    D.prepare(`SELECT slug, sent_at FROM campaigns WHERE status = 'sent' AND is_public = 1`),
  ]);
  const group = (rows: any[], section: (r: any) => string) => {
    const by = new Map<string, Entry>();
    for (const r of rows) {
      const e: Entry = by.get(r.translation_group) ?? { alts: [], lastmod: r.updated_at };
      e.alts.push({ locale: r.locale, path: `${section(r)}/${r.slug}` });
      if (r.updated_at > (e.lastmod ?? "")) e.lastmod = r.updated_at;
      by.set(r.translation_group, e);
    }
    return [...by.values()];
  };
  entries.push(...group(posts.results, (r) => (r.type === "news" ? "/news" : "/blog")));
  entries.push(...group(projects.results, (r) => (r.kind === "lab" ? "/lab" : "/projects")));
  for (const i of issues.results) entries.push({ alts: [{ locale: "pt", path: `/newsletter/${i.slug}` }], lastmod: i.sent_at });

  const iso = (s?: string) => (s ? new Date(s.replace(" ", "T") + "Z").toISOString() : undefined);
  const urls = entries.flatMap((e) =>
    e.alts.map((a) => {
      const links = e.alts.length > 1
        ? e.alts.map((x) => `<xhtml:link rel="alternate" hreflang="${localeMeta[x.locale].htmlLang}" href="${origin}${localizePath(x.path, x.locale)}"/>`).join("")
        : "";
      const lm = iso(e.lastmod);
      return `<url><loc>${origin}${localizePath(a.path, a.locale)}</loc>${lm ? `<lastmod>${lm}</lastmod>` : ""}${links}</url>`;
    }),
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.join("\n")}
</urlset>`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
};
