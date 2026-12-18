import type { APIRoute } from "astro";
import { env } from "cloudflare:workers";

export const GET: APIRoute = ({ url }) => {
  const origin = (env.SITE_URL || url.origin).replace(/\/$/, "");
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/
Disallow: /newsletter/confirm
Disallow: /newsletter/unsubscribe

Sitemap: ${origin}/sitemap.xml
`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
