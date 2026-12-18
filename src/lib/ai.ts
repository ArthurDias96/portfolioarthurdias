/**
 * Rascunho de notícia assistido por IA (opcional; requer ANTHROPIC_API_KEY).
 * A IA só produz um RASCUNHO a partir do título/resumo do feed; a publicação é sempre manual.
 * O texto original de terceiros não é copiado: o prompt pede síntese própria e a fonte é anexada.
 */
import Anthropic from "@anthropic-ai/sdk";
import { env } from "cloudflare:workers";

export function aiConfigured(): boolean {
  return Boolean(env.ANTHROPIC_API_KEY);
}

export interface NewsDraft { title: string; excerpt: string; body_md: string }

const SYSTEM = `Você ajuda Arthur Dias, desenvolvedor front-end e tech lead brasileiro, a preparar rascunhos para a seção Tech News do site dele.
Regras:
- Escreva em português do Brasil, tom direto e humano, sem clichês de marketing e sem emojis.
- Use APENAS as informações fornecidas (título, trecho, fonte). Não invente números, datas, citações ou detalhes.
- Não copie frases do trecho original; sintetize com palavras próprias.
- Quando a informação for insuficiente, diga isso no rascunho e deixe uma seção "Para checar" com o que o Arthur precisa confirmar na fonte.
- Estrutura do corpo em Markdown: um parágrafo de contexto, uma seção "## Por que importa" e uma seção "## Para checar". Não inclua link da fonte no corpo (ele é anexado separadamente).`;

export async function draftNewsFromItem(item: { title: string; url: string; snippet: string; source: string }): Promise<NewsDraft> {
  if (!env.ANTHROPIC_API_KEY) throw new Error("ANTHROPIC_API_KEY não configurada.");
  const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

  const response = await client.beta.messages.create({
    model: env.ANTHROPIC_MODEL || "claude-opus-5-5",
    max_tokens: 4000,
    output_config: {
      effort: "medium",
      format: {
        type: "json_schema",
        schema: {
          type: "object",
          additionalProperties: false,
          required: ["title", "excerpt", "body_md"],
          properties: {
            title: { type: "string", description: "Título em português, até 90 caracteres" },
            excerpt: { type: "string", description: "Resumo de 1 a 2 frases" },
            body_md: { type: "string", description: "Corpo do rascunho em Markdown" },
          },
        },
      },
    },
    // Se o modelo recusar por política, a API tenta automaticamente um modelo de fallback.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `Fonte: ${item.source}\nURL: ${item.url}\nTítulo original: ${item.title}\nTrecho do feed: ${item.snippet || "(sem trecho)"}`,
      },
    ],
  });

  if (response.stop_reason === "refusal") throw new Error("O modelo recusou gerar este rascunho.");
  const text = response.content.find((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")?.text;
  if (!text) throw new Error("Resposta vazia do modelo.");
  const parsed = JSON.parse(text) as NewsDraft;
  return {
    title: String(parsed.title || item.title).slice(0, 200),
    excerpt: String(parsed.excerpt || ""),
    body_md: String(parsed.body_md || ""),
  };
}
