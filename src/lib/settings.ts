import { db } from "./db";
import type { Locale } from "~/i18n";

export interface SiteSettings {
  name: string; email: string; github: string; linkedin: string;
  availability: "open" | "selective" | "closed"; resume_url: string; career_start_year: number;
  timezone: string; company_name: string; company_url: string; og_image: string;
}
export interface ProfileSettings {
  roles: string; intro: string; status: string; span_label: string;
  company_md: string; about_md: string; future_md: string;
}
export interface SeoSettings { title: string; description: string }
export interface StackSettings { groups: { key: string; items: string[] }[] }

const DEFAULT_SITE: SiteSettings = {
  name: "Arthur Dias", email: "", github: "https://github.com/ArthurDias96", linkedin: "",
  availability: "selective", resume_url: "", career_start_year: 2015, timezone: "America/Sao_Paulo",
  company_name: "ADF Soluções Digital", company_url: "", og_image: "",
};
const DEFAULT_PROFILE: ProfileSettings = { roles: "", intro: "", status: "", span_label: "", company_md: "", about_md: "", future_md: "" };

// Memo curto por isolate: evita reconsultar o D1 várias vezes na mesma página.
const memo = new Map<string, { at: number; value: unknown }>();
const MEMO_MS = 15_000;

export async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < MEMO_MS) return hit.value as T;
  try {
    const row = await db().prepare("SELECT value FROM settings WHERE key = ?").bind(key).first<{ value: string }>();
    const value = row ? { ...fallback, ...JSON.parse(row.value) } : fallback;
    memo.set(key, { at: Date.now(), value });
    return value;
  } catch (err) {
    console.error("[settings]", key, err);
    return fallback;
  }
}

export async function setSetting(key: string, value: unknown) {
  memo.delete(key);
  await db()
    .prepare("INSERT INTO settings (key, value, updated_at) VALUES (?, ?, datetime('now')) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at")
    .bind(key, JSON.stringify(value))
    .run();
}

export const getSite = () => getSetting<SiteSettings>("site", DEFAULT_SITE);
export const getProfile = (l: Locale) => getSetting<ProfileSettings>(`profile.${l}`, DEFAULT_PROFILE);
export const getSeo = (l: Locale) => getSetting<SeoSettings>(`seo.${l}`, { title: "Arthur Dias", description: "" });
export const getStack = () => getSetting<StackSettings>("stack", { groups: [] });
