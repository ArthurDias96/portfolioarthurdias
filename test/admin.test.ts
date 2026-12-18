import { describe, it, expect } from "vitest";
import { brtInputToUtc, utcToBrtInput, parseForm } from "~/lib/admin/save";
import { getCollection } from "~/lib/admin/collections";

describe("painel", () => {
  it("converte horário de Brasília para UTC e de volta", () => {
    expect(brtInputToUtc("2026-12-08T21:30")).toBe("2026-12-09 00:30:00");
    expect(utcToBrtInput("2026-12-09 00:30:00")).toBe("2026-12-08T21:30");
    expect(brtInputToUtc("ontem")).toBeNull();
  });

  it("valida campos obrigatórios e gera slug a partir do título", () => {
    const c = getCollection("news")!;
    const f = new FormData();
    f.set("title", "Lançamento do Astro 7");
    f.set("locale", "pt");
    f.set("status", "draft");
    f.set("source_url", "javascript:alert(1)");
    const { values, errors } = parseForm(c, f);
    expect(values.slug).toBe("lancamento-do-astro-7");
    expect(errors.source_name).toBeDefined();
    expect(errors.source_url).toBeDefined();
    expect(errors.title).toBeUndefined();
  });

  it("normaliza listas e checkboxes", () => {
    const c = getCollection("articles")!;
    const f = new FormData();
    f.set("title", "x"); f.set("locale", "en"); f.set("status", "published");
    f.set("tags", " astro ,, react,  ");
    const { values } = parseForm(c, f);
    expect(values.tags).toBe("astro, react");
    expect(values.featured).toBe(0);
  });
});
