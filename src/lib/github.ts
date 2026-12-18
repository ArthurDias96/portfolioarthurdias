/**
 * Atividade pública real do GitHub. Usa a API pública (GITHUB_TOKEN opcional aumenta o limite)
 * e guarda a resposta no Cache API da Cloudflare por 1 hora para não estourar o rate limit.
 */
import { env } from "cloudflare:workers";

export interface GithubActivity { repo: string; url: string; kind: string; detail: string; at: string }

const TTL = 3600;

export async function getGithubActivity(limit = 5): Promise<GithubActivity[]> {
  const user = env.GITHUB_USERNAME;
  if (!user) return [];
  const apiUrl = `https://api.github.com/users/${encodeURIComponent(user)}/events/public?per_page=30`;
  const cacheKey = new Request(`https://cache.internal/github/${user}`);
  const cache = typeof caches !== "undefined" ? (caches as unknown as { default: Cache }).default : undefined;

  try {
    let res = cache ? await cache.match(cacheKey) : undefined;
    if (!res) {
      const upstream = await fetch(apiUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "personal-site",
          ...(env.GITHUB_TOKEN ? { Authorization: `Bearer ${env.GITHUB_TOKEN}` } : {}),
        },
      });
      if (!upstream.ok) return [];
      const body = await upstream.text();
      res = new Response(body, { headers: { "Content-Type": "application/json", "Cache-Control": `max-age=${TTL}` } });
      if (cache) await cache.put(cacheKey, res.clone());
    }
    const events = (await res.json()) as any[];
    const out: GithubActivity[] = [];
    for (const e of events) {
      const repo = e.repo?.name as string;
      if (!repo) continue;
      const url = `https://github.com/${repo}`;
      if (e.type === "PushEvent") {
        const msg = e.payload?.commits?.at(-1)?.message?.split("\n")[0] ?? "";
        out.push({ repo, url, kind: "push", detail: msg, at: e.created_at });
      } else if (e.type === "CreateEvent" && e.payload?.ref_type === "repository") {
        out.push({ repo, url, kind: "create", detail: e.payload?.description ?? "", at: e.created_at });
      } else if (e.type === "PullRequestEvent") {
        out.push({ repo, url: e.payload?.pull_request?.html_url ?? url, kind: `pr-${e.payload?.action}`, detail: e.payload?.pull_request?.title ?? "", at: e.created_at });
      } else if (e.type === "ReleaseEvent") {
        out.push({ repo, url, kind: "release", detail: e.payload?.release?.name ?? "", at: e.created_at });
      }
      if (out.length >= limit) break;
    }
    return out;
  } catch (err) {
    console.error("[github]", err);
    return [];
  }
}
