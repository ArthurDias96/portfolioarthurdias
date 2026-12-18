/**
 * /llms.txt — resumo em Markdown para ferramentas de IA (proposta llmstxt.org):
 * quem é Arthur, onde está cada coisa e o conteúdo publicado mais recente.
 */
import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";
import { listPosts, listProjects, listExperiences } from "~/lib/db";
import { getSite, getProfile } from "~/lib/settings";

export const GET: APIRoute = async ({ url }) => {
  const origin = (env.SITE_URL || url.origin).replace(/\/$/, "");
  const [site, profile, exp, projects, articles, news] = await Promise.all([
    getSite(), getProfile("pt"), listExperiences("pt"), listProjects("case", "pt"), listPosts("article", "pt", { limit: 30 }), listPosts("news", "pt", { limit: 15 }),
  ]);
  const lines = [
    `# ${site.name}`,
    "",
    `> ${profile.roles}. ${profile.intro}`,
    "",
    `Site pessoal (PT-BR em ${origin}, inglês em ${origin}/en). Contato: ${origin}/contact${site.email ? ` · ${site.email}` : ""}.`,
    "",
    "## Páginas",
    `- [Sobre](${origin}/about): trajetória e marcos`,
    `- [Experiência](${origin}/experience): histórico profissional`,
    `- [Projetos](${origin}/projects): estudos de caso`,
    `- [Arthur Lab](${origin}/lab): experimentos`,
    `- [Blog](${origin}/blog) · [RSS](${origin}/rss.xml)`,
    `- [Tech News](${origin}/news) · [RSS](${origin}/rss.xml?type=news)`,
    `- [Agora](${origin}/now): no que está trabalhando agora`,
    "",
    "## Experiência",
    ...exp.map((e) => `- ${e.role} — ${e.company} (${e.start_date}–${e.end_date || "atual"})`),
    "",
    "## Projetos",
    ...projects.map((p) => `- [${p.title}](${origin}/projects/${p.slug}): ${p.summary}`),
  ];
  if (articles.length) lines.push("", "## Artigos", ...articles.map((p) => `- [${p.title}](${origin}/blog/${p.slug}): ${p.excerpt}`));
  if (news.length) lines.push("", "## Notícias recentes", ...news.map((p) => `- [${p.title}](${origin}/news/${p.slug})`));
  lines.push("", "## Em outros lugares", `- GitHub: ${site.github}`, ...(site.linkedin ? [`- LinkedIn: ${site.linkedin}`] : []));
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
};
