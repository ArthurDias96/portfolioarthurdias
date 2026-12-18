/** Pré-visualização do Markdown no editor (só para admin; o middleware protege /admin). */
import type { APIRoute } from "astro";
import { renderMarkdown } from "~/lib/markdown";

export const POST: APIRoute = async ({ request, locals }) => {
  if (!locals.isAdmin) return new Response("Forbidden", { status: 403 });
  const md = (await request.text()).slice(0, 200_000);
  return new Response(renderMarkdown(md).html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
};
