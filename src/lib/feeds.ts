/**
 * Leitura de feeds RSS/Atom das fontes cadastradas no painel. Os itens entram em `news_inbox`
 * para curadoria humana: nada é publicado automaticamente.
 */
import { env as globalEnv } from "cloudflare:workers";
import { nowSql } from "./db";

export interface FeedItem { title: string; url: string; snippet: string; publishedAt: string | null }

function decode(s: string): string {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function tag(block: string, name: string): string {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "i"));
  return m ? m[1] : "";
}

function toSqlDate(raw: string): string | null {
  if (!raw) return null;
  const d = new Date(decode(raw));
  return Number.isNaN(d.getTime()) ? null : d.toISOString().replace("T", " ").slice(0, 19);
}

/** Parser tolerante (o runtime do Workers não tem DOMParser). Suporta RSS 2.0 e Atom. */
export function parseFeed(xml: string, limit = 20): FeedItem[] {
  const items: FeedItem[] = [];
  const rss = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  for (const block of rss.slice(0, limit)) {
    const url = decode(tag(block, "link")) || decode(tag(block, "guid"));
    const title = decode(tag(block, "title"));
    if (!url || !title || !/^https?:\/\//.test(url)) continue;
    items.push({
      title: title.slice(0, 300),
      url,
      snippet: decode(tag(block, "description")).slice(0, 500),
      publishedAt: toSqlDate(tag(block, "pubDate") || tag(block, "dc:date")),
    });
  }
  if (items.length) return items;
  const atom = xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) ?? [];
  for (const block of atom.slice(0, limit)) {
    const link = block.match(/<link[^>]*rel=["']alternate["'][^>]*href=["']([^"']+)["']/i)?.[1]
      ?? block.match(/<link[^>]*href=["']([^"']+)["']/i)?.[1] ?? "";
    const title = decode(tag(block, "title"));
    if (!link || !title) continue;
    items.push({
      title: title.slice(0, 300),
      url: link,
      snippet: decode(tag(block, "summary") || tag(block, "content")).slice(0, 500),
      publishedAt: toSqlDate(tag(block, "published") || tag(block, "updated")),
    });
  }
  return items;
}

export async function ingestSource(source: { id: number; url: string }, e: Env = globalEnv): Promise<number> {
  try {
    const res = await fetch(source.url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; personal-site-feed-reader/1.0)", Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
      cf: { cacheTtl: 300 },
    } as RequestInit);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items = parseFeed(await res.text());
    if (items.length) {
      await e.DB.batch(
        items.map((it) =>
          e.DB.prepare("INSERT OR IGNORE INTO news_inbox (source_id, title, url, snippet, published_at) VALUES (?, ?, ?, ?, ?)")
            .bind(source.id, it.title, it.url, it.snippet, it.publishedAt),
        ),
      );
    }
    await e.DB.prepare("UPDATE news_sources SET last_fetched_at = ?, last_error = '' WHERE id = ?").bind(nowSql(), source.id).run();
    return items.length;
  } catch (err) {
    await e.DB.prepare("UPDATE news_sources SET last_fetched_at = ?, last_error = ? WHERE id = ?")
      .bind(nowSql(), String((err as Error).message).slice(0, 200), source.id).run();
    return 0;
  }
}

/** Roda no cron: cada fonte ativa é lida no máximo a cada hora. Limpa itens descartados antigos. */
export async function ingestAllSources(e: Env) {
  const { results } = await e.DB
    .prepare(`SELECT id, url FROM news_sources WHERE active = 1 AND (last_fetched_at IS NULL OR last_fetched_at <= datetime('now', '-60 minutes')) LIMIT 10`)
    .all<{ id: number; url: string }>();
  for (const s of results) await ingestSource(s, e);
  await e.DB.prepare("DELETE FROM news_inbox WHERE status = 'dismissed' AND created_at <= datetime('now', '-30 days')").run();
  await e.DB.prepare("DELETE FROM news_inbox WHERE status = 'new' AND created_at <= datetime('now', '-14 days')").run();
}
