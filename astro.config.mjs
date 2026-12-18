// @ts-check
import { defineConfig } from "astro/config";
import cloudflare from "@astrojs/cloudflare";

// URL pública canônica. Troque via variável SITE_URL no build (ex.: domínio próprio).
const site = process.env.SITE_URL || "https://portfolioarthurdias.arthurfeerdias.workers.dev";

export default defineConfig({
  site,
  output: "server",
  trailingSlash: "never",
  // Não usamos sessões do Astro: o painel usa cookie assinado próprio (src/lib/auth.ts).
  // Isso evita provisionar um KV que não seria usado.
  session: false,
  adapter: cloudflare({
    // Imagens locais (retrato) otimizadas no build; mídia enviada pelo painel é servida do R2.
    imageService: "compile",
  }),
  security: { checkOrigin: true },
  build: { inlineStylesheets: "auto" },
  devToolbar: { enabled: false },
});
