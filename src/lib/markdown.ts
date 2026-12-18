/**
 * Markdown → HTML. Usado no momento em que o conteúdo é salvo no painel (o HTML fica no banco)
 * e, para campos curtos, na renderização. HTML bruto no Markdown é escapado de propósito:
 * nenhum conteúdo (inclusive rascunhos vindos de feeds/IA) consegue injetar script na página.
 */
import { Marked, type Tokens } from "marked";
import hljs from "highlight.js/lib/core";
import bash from "highlight.js/lib/languages/bash";
import css from "highlight.js/lib/languages/css";
import diff from "highlight.js/lib/languages/diff";
import graphql from "highlight.js/lib/languages/graphql";
import javascript from "highlight.js/lib/languages/javascript";
import json from "highlight.js/lib/languages/json";
import markdownLang from "highlight.js/lib/languages/markdown";
import plaintext from "highlight.js/lib/languages/plaintext";
import scss from "highlight.js/lib/languages/scss";
import sql from "highlight.js/lib/languages/sql";
import typescript from "highlight.js/lib/languages/typescript";
import xml from "highlight.js/lib/languages/xml";
import yaml from "highlight.js/lib/languages/yaml";

hljs.registerLanguage("bash", bash);
hljs.registerLanguage("css", css);
hljs.registerLanguage("diff", diff);
hljs.registerLanguage("graphql", graphql);
hljs.registerLanguage("javascript", javascript);
hljs.registerLanguage("json", json);
hljs.registerLanguage("markdown", markdownLang);
hljs.registerLanguage("plaintext", plaintext);
hljs.registerLanguage("scss", scss);
hljs.registerLanguage("sql", sql);
hljs.registerLanguage("typescript", typescript);
hljs.registerLanguage("xml", xml);
hljs.registerLanguage("yaml", yaml);

const ALIASES: Record<string, string> = {
  js: "javascript", jsx: "javascript", mjs: "javascript", ts: "typescript", tsx: "typescript",
  sh: "bash", shell: "bash", zsh: "bash", html: "xml", astro: "xml", vue: "xml", svg: "xml",
  yml: "yaml", md: "markdown", gql: "graphql", txt: "plaintext", text: "plaintext",
};

export interface TocItem { depth: number; id: string; text: string }
export interface RenderResult { html: string; toc: TocItem[]; readingMinutes: number }

export function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/&[a-z]+;/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 80);
}

function safeUrl(href: string): string | null {
  const h = href.trim();
  if (/^(https?:|mailto:|\/|#)/i.test(h)) return h;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(h)) return h; // relativo
  return null; // javascript:, data: etc.
}

function createParser(toc: TocItem[] | null) {
  const used = new Map<string, number>();
  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      heading(this: any, { tokens, depth }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens);
        const plain = inner.replace(/<[^>]+>/g, "");
        let id = slugify(plain) || "secao";
        const n = used.get(id) ?? 0;
        used.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        if (toc && depth >= 2 && depth <= 3) toc.push({ depth, id, text: plain });
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">#</a>${inner}</h${depth}>\n`;
      },
      code({ text, lang }: Tokens.Code) {
        const raw = (lang || "").trim().split(/\s+/)[0].toLowerCase();
        const name = ALIASES[raw] ?? raw;
        let body: string;
        if (name && hljs.getLanguage(name)) {
          body = hljs.highlight(text, { language: name, ignoreIllegals: true }).value;
        } else {
          body = escapeHtml(text);
        }
        const label = raw || "code";
        return `<figure class="code"><figcaption><span>${escapeHtml(label)}</span><button type="button" class="code__copy" data-copy>copiar</button></figcaption><pre><code class="hljs">${body}</code></pre></figure>\n`;
      },
      html({ text }: Tokens.HTML | Tokens.Tag) {
        return escapeHtml(text);
      },
      link(this: any, { href, title, tokens }: Tokens.Link) {
        const url = safeUrl(href);
        const inner = this.parser.parseInline(tokens);
        if (!url) return inner;
        const ext = /^https?:/i.test(url);
        const t = title ? ` title="${escapeHtml(title)}"` : "";
        return `<a href="${escapeHtml(url)}"${t}${ext ? ' rel="noopener noreferrer" target="_blank"' : ""}>${inner}</a>`;
      },
      image({ href, title, text }: Tokens.Image) {
        const url = safeUrl(href);
        if (!url) return "";
        const cap = title ? `<figcaption>${escapeHtml(title)}</figcaption>` : "";
        return `<figure class="figure"><img src="${escapeHtml(url)}" alt="${escapeHtml(text)}" loading="lazy" decoding="async">${cap}</figure>`;
      },
    },
  });
  return marked;
}

export function renderMarkdown(md: string): RenderResult {
  const toc: TocItem[] = [];
  const html = createParser(toc).parse(md || "", { async: false }) as string;
  return { html, toc, readingMinutes: readingTime(md) };
}

/** Para campos curtos (resumos de projeto, experiência): sem TOC. */
export function md(source: string | null | undefined): string {
  if (!source) return "";
  return createParser(null).parse(source, { async: false }) as string;
}

export function readingTime(md: string): number {
  const words = (md || "").replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 220));
}

export function plainText(md: string, max = 200): string {
  const txt = (md || "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/[#>*_`~-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return txt.length > max ? txt.slice(0, max - 1).trimEnd() + "…" : txt;
}
