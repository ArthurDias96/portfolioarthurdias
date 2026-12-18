import { describe, it, expect } from "vitest";
import { renderMarkdown, slugify, readingTime, plainText } from "~/lib/markdown";

describe("markdown", () => {
  it("gera ids de cabeçalho sem acento e um sumário", () => {
    const r = renderMarkdown("## Primeira seção\n\ntexto\n\n### Detalhe técnico\n");
    expect(r.html).toContain('id="primeira-secao"');
    expect(r.toc).toEqual([
      { depth: 2, id: "primeira-secao", text: "Primeira seção" },
      { depth: 3, id: "detalhe-tecnico", text: "Detalhe técnico" },
    ]);
  });

  it("desambigua cabeçalhos repetidos", () => {
    const r = renderMarkdown("## Notas\n\n## Notas\n");
    expect(r.toc.map((t) => t.id)).toEqual(["notas", "notas-1"]);
  });

  it("escapa HTML cru", () => {
    const { html } = renderMarkdown('<script>alert(1)</script>\n\n<img src=x onerror="alert(1)">');
    expect(html).not.toContain("<script>");
    expect(html).not.toMatch(/<img[^>]+onerror/);
  });

  it("neutraliza links javascript:", () => {
    const { html } = renderMarkdown("[x](javascript:alert(1))");
    expect(html).not.toContain('href="javascript:');
  });

  it("realça código com botão de copiar", () => {
    const { html } = renderMarkdown("```ts\nconst a: number = 1;\n```");
    expect(html).toContain('class="hljs');
    expect(html).toContain("data-copy");
  });

  it("utilitários", () => {
    expect(slugify("Ação & Reação: São Paulo!")).toBe("acao-reacao-sao-paulo");
    expect(readingTime("palavra ".repeat(460))).toBe(2);
    expect(plainText("**forte** e [link](https://x.y)", 50)).toBe("forte e link");
  });
});
