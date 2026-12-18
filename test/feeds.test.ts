import { describe, it, expect } from "vitest";
import { parseFeed } from "~/lib/feeds";

describe("parseFeed", () => {
  it("lê RSS 2.0 com CDATA e entidades", () => {
    const xml = `<rss><channel><title>Fonte</title>
      <item><title><![CDATA[React 20 &amp; o compilador]]></title><link>https://ex.com/a</link>
      <description><![CDATA[<p>Resumo <b>curto</b></p>]]></description><pubDate>Tue, 01 Dec 2026 10:00:00 GMT</pubDate></item>
      <item><title>Sem link</title></item>
    </channel></rss>`;
    const items = parseFeed(xml);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ title: "React 20 & o compilador", url: "https://ex.com/a", snippet: "Resumo curto", publishedAt: "2026-12-01 10:00:00" });
  });

  it("lê Atom", () => {
    const xml = `<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Post</title>
      <link rel="alternate" href="https://ex.com/p"/><updated>2026-11-30T08:00:00Z</updated><summary>Texto</summary></entry></feed>`;
    expect(parseFeed(xml)[0]).toMatchObject({ title: "Post", url: "https://ex.com/p", publishedAt: "2026-11-30 08:00:00" });
  });

  it("ignora links que não são http(s)", () => {
    const xml = `<rss><channel><item><title>x</title><link>javascript:alert(1)</link></item></channel></rss>`;
    expect(parseFeed(xml)).toHaveLength(0);
  });
});
