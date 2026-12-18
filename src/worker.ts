/**
 * Entrada do Worker. O Astro cuida do `fetch`; o `scheduled` roda as tarefas do Cron Trigger
 * (campanhas agendadas da newsletter e leitura dos feeds RSS de notícias).
 */
import { handle } from "@astrojs/cloudflare/handler";
import { runScheduledCampaigns } from "./lib/newsletter";
import { ingestAllSources } from "./lib/feeds";

export default {
  fetch: handle,
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(
      Promise.allSettled([runScheduledCampaigns(env), ingestAllSources(env)]).then((results) => {
        for (const r of results) if (r.status === "rejected") console.error("[cron]", r.reason);
      }),
    );
  },
} satisfies ExportedHandler<Env>;
