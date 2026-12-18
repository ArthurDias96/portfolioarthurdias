/**
 * Acesso ao D1. Consultas públicas sempre filtram conteúdo publicado; o modo `preview`
 * (admin logado) libera rascunhos e agendados na página de detalhe.
 */
import { env } from "cloudflare:workers";
import { defaultLocale, type Locale } from "~/i18n";

export const db = () => env.DB;

export type PostType = "article" | "news";

export interface Post {
  id: number; type: PostType; locale: Locale; translation_group: string; slug: string;
  title: string; excerpt: string; body_md: string; body_html: string; toc: string;
  reading_minutes: number; cover_url: string; cover_alt: string; category: string; tags: string;
  status: "draft" | "published"; published_at: string | null; featured: number;
  source_name: string; source_url: string; seo_title: string; seo_description: string;
  created_at: string; updated_at: string;
}

export interface Project {
  id: number; kind: "case" | "lab"; locale: Locale; translation_group: string; slug: string;
  title: string; summary: string; context_md: string; problem_md: string; solution_md: string;
  architecture_md: string; role_md: string; challenges_md: string; results_md: string;
  stack: string; category: string; status: "live" | "building" | "concept" | "archived" | "private";
  year: string; cover_url: string; gallery: string; url_live: string; url_repo: string;
  confidential: number; featured: number; sort: number; published: number;
  created_at: string; updated_at: string;
}

export interface Experience {
  id: number; locale: Locale; translation_group: string; company: string; role: string;
  start_date: string; end_date: string; mode: "" | "remote" | "hybrid" | "onsite"; location: string;
  summary: string; responsibilities_md: string; deliveries_md: string; challenges_md: string;
  results_md: string; tech: string; sort: number; published: number;
}

export interface Milestone { id: number; locale: Locale; translation_group: string; year: string; title: string; body_md: string; sort: number; published: number }
export interface NowEntry { id: number; locale: Locale; body_md: string; published: number; created_at: string; updated_at: string }
export interface Category { id: number; type: string; slug: string; name_pt: string; name_en: string; sort: number }
export interface Campaign {
  id: number; slug: string; subject: string; preheader: string; body_md: string; body_html: string;
  locale: Locale; segment: string; status: string; scheduled_at: string | null; sent_at: string | null;
  recipients: number; is_public: number; created_at: string; updated_at: string;
}

const NOW_SQL = "strftime('%Y-%m-%d %H:%M:%S','now')";

/**
 * Filtro de idioma com fallback: mostra o conteúdo no idioma pedido e, quando um item
 * não tem tradução, mostra a versão no idioma padrão (marcada com lang na interface).
 */
function localeClause(table: string, alias = "x") {
  return `(${alias}.locale = ?1 OR (${alias}.locale = '${defaultLocale}' AND NOT EXISTS (
    SELECT 1 FROM ${table} t2 WHERE t2.translation_group = ${alias}.translation_group AND t2.locale = ?1)))`;
}

// Posts ---------------------------------------------------------------------

export async function listPosts(type: PostType, locale: Locale, opts: { limit?: number; category?: string; tag?: string } = {}) {
  const where = [`x.type = ?2`, localeClause("posts"), `x.status = 'published'`, `x.published_at <= ${NOW_SQL}`];
  const binds: unknown[] = [locale, type];
  if (opts.category) { binds.push(opts.category); where.push(`x.category = ?${binds.length}`); }
  if (opts.tag) { binds.push(`%,${opts.tag.toLowerCase()},%`); where.push(`(',' || lower(replace(x.tags, ', ', ',')) || ',') LIKE ?${binds.length}`); }
  const limit = opts.limit ?? 200;
  const { results } = await db()
    .prepare(`SELECT x.id, x.type, x.locale, x.translation_group, x.slug, x.title, x.excerpt, x.reading_minutes, x.cover_url, x.cover_alt,
      x.category, x.tags, x.published_at, x.updated_at, x.featured, x.source_name, x.source_url
      FROM posts x WHERE ${where.join(" AND ")} ORDER BY x.featured DESC, x.published_at DESC LIMIT ${limit}`)
    .bind(...binds)
    .all<Post>();
  return results;
}

export async function latestPosts(type: PostType, locale: Locale, limit: number) {
  const { results } = await db()
    .prepare(`SELECT x.id, x.type, x.locale, x.slug, x.title, x.excerpt, x.reading_minutes, x.category, x.published_at, x.source_name, x.cover_url, x.cover_alt
      FROM posts x WHERE x.type = ?2 AND ${localeClause("posts")} AND x.status = 'published' AND x.published_at <= ${NOW_SQL}
      ORDER BY x.published_at DESC LIMIT ?3`)
    .bind(locale, type, limit)
    .all<Post>();
  return results;
}

export async function getPostBySlug(type: PostType, slug: string, locale: Locale, preview = false) {
  const pub = preview ? "" : `AND status = 'published' AND published_at <= ${NOW_SQL}`;
  const row = await db()
    .prepare(`SELECT * FROM posts WHERE type = ? AND slug = ? ${pub} ORDER BY (locale = ?) DESC LIMIT 1`)
    .bind(type, slug, locale)
    .first<Post>();
  return row;
}

export async function getTranslations(table: "posts" | "projects", group: string, publishedOnly = true) {
  const filter = !publishedOnly ? "" : table === "posts"
    ? `AND status = 'published' AND published_at <= ${NOW_SQL}`
    : "AND published = 1";
  const { results } = await db()
    .prepare(`SELECT locale, slug FROM ${table} WHERE translation_group = ? ${filter}`)
    .bind(group)
    .all<{ locale: Locale; slug: string }>();
  return results;
}

export async function relatedPosts(post: Post, limit = 3) {
  const { results } = await db()
    .prepare(`SELECT id, type, locale, slug, title, excerpt, reading_minutes, published_at, category FROM posts
      WHERE type = ? AND locale = ? AND id != ? AND status = 'published' AND published_at <= ${NOW_SQL}
      ORDER BY (category = ?) DESC, published_at DESC LIMIT ?`)
    .bind(post.type, post.locale, post.id, post.category, limit)
    .all<Post>();
  return results;
}

// Projects ------------------------------------------------------------------

export async function listProjects(kind: "case" | "lab", locale: Locale, opts: { featured?: boolean; limit?: number } = {}) {
  const featured = opts.featured ? "AND x.featured = 1" : "";
  const { results } = await db()
    .prepare(`SELECT * FROM projects x WHERE x.kind = ?2 AND x.published = 1 AND ${localeClause("projects")} ${featured}
      ORDER BY x.sort ASC, x.year DESC LIMIT ${opts.limit ?? 100}`)
    .bind(locale, kind)
    .all<Project>();
  return results;
}

export async function getProjectBySlug(kind: "case" | "lab", slug: string, locale: Locale, preview = false) {
  const pub = preview ? "" : "AND published = 1";
  return db()
    .prepare(`SELECT * FROM projects WHERE kind = ? AND slug = ? ${pub} ORDER BY (locale = ?) DESC LIMIT 1`)
    .bind(kind, slug, locale)
    .first<Project>();
}

export async function listBuilding(locale: Locale, limit = 4) {
  const { results } = await db()
    .prepare(`SELECT * FROM projects x WHERE x.published = 1 AND x.status = 'building' AND ${localeClause("projects")}
      ORDER BY x.sort ASC LIMIT ${limit}`)
    .bind(locale)
    .all<Project>();
  return results;
}

// Experiência, marcos, agora ----------------------------------------------------

export async function listExperiences(locale: Locale) {
  const { results } = await db()
    .prepare(`SELECT * FROM experiences x WHERE x.published = 1 AND ${localeClause("experiences")} ORDER BY x.sort ASC`)
    .bind(locale)
    .all<Experience>();
  return results;
}

export async function listMilestones(locale: Locale) {
  const { results } = await db()
    .prepare(`SELECT * FROM milestones x WHERE x.published = 1 AND ${localeClause("milestones")} ORDER BY x.sort ASC`)
    .bind(locale)
    .all<Milestone>();
  return results;
}

export async function listNow(locale: Locale, limit = 20) {
  let { results } = await db()
    .prepare(`SELECT * FROM now_entries WHERE published = 1 AND locale = ? ORDER BY created_at DESC LIMIT ?`)
    .bind(locale, limit)
    .all<NowEntry>();
  if (!results.length && locale !== defaultLocale) {
    ({ results } = await db()
      .prepare(`SELECT * FROM now_entries WHERE published = 1 AND locale = ? ORDER BY created_at DESC LIMIT ?`)
      .bind(defaultLocale, limit)
      .all<NowEntry>());
  }
  return results;
}

// Categorias ----------------------------------------------------------------

export async function listCategories(type: "article" | "news" | "project") {
  const { results } = await db().prepare(`SELECT * FROM categories WHERE type = ? ORDER BY sort, name_pt`).bind(type).all<Category>();
  return results;
}

export function categoryName(cats: Category[], slug: string, locale: Locale) {
  const c = cats.find((x) => x.slug === slug);
  return c ? (locale === "en" ? c.name_en : c.name_pt) : slug;
}

// Newsletter: arquivo público -----------------------------------------------------

export async function listPublicIssues(limit = 50) {
  const { results } = await db()
    .prepare(`SELECT id, slug, subject, preheader, sent_at, locale FROM campaigns WHERE status = 'sent' AND is_public = 1 ORDER BY sent_at DESC LIMIT ?`)
    .bind(limit)
    .all<Campaign>();
  return results;
}

export async function getPublicIssue(slug: string) {
  return db().prepare(`SELECT * FROM campaigns WHERE slug = ? AND status = 'sent' AND is_public = 1`).bind(slug).first<Campaign>();
}

// Utilidades ------------------------------------------------------------------

export function splitList(s: string | null | undefined): string[] {
  return (s || "").split(",").map((x) => x.trim()).filter(Boolean);
}

export function nowSql(): string {
  return new Date().toISOString().replace("T", " ").slice(0, 19);
}
