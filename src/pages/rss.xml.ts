/** RSS 2.0 do blog (padrão) ou das notícias (?type=news), por idioma (?lang=en). */
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { listPosts } from "~/lib/db";
import { escapeHtml } from "~/lib/markdown";
import { isLocale, localizePath, defaultLocale } from "~/i18n";

export const GET: APIRoute = async ({ url }) => {
  const lang = url.searchParams.get("lang");
  const locale = isLocale(lang) ? lang : defaultLocale;
  const type = url.searchParams.get("type") === "news" ? "news" : "article";
  const origin = (env.SITE_URL || url.origin).replace(/\/$/, "");
  const posts = await listPosts(type, locale, { limit: 50 });
  const section = type === "news" ? "/news" : "/blog";
  const title = type === "news" ? "Arthur Dias — Tech News" : "Arthur Dias — Blog";
  const date = (s: string | null) => (s ? new Date(s.replace(" ", "T") + "Z").toUTCString() : new Date().toUTCString());

  const items = posts.map((p) => {
    const link = origin + localizePath(`${section}/${p.slug}`, locale);
    const source = p.source_url ? `<source url="${escapeHtml(p.source_url)}">${escapeHtml(p.source_name || p.source_url)}</source>` : "";
    return `<item><title>${escapeHtml(p.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><pubDate>${date(p.published_at)}</pubDate><description>${escapeHtml(p.excerpt)}</description>${p.category ? `<category>${escapeHtml(p.category)}</category>` : ""}${source}</item>`;
  });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${title}</title>
<link>${origin + localizePath(section, locale)}</link>
<description>${type === "news" ? "Tech news and analysis" : "Writing by Arthur Dias"}</description>
<language>${locale === "en" ? "en-us" : "pt-br"}</language>
<atom:link href="${origin}/rss.xml${url.search.replace(/&/g, "&amp;")}" rel="self" type="application/rss+xml"/>
<lastBuildDate>${date(posts[0]?.published_at ?? null)}</lastBuildDate>
${items.join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
};
