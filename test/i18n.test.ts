import { describe, it, expect } from "vitest";
import { splitLocale, localizePath, otherLocale, t } from "~/i18n";

describe("i18n", () => {
  it("separa o prefixo de idioma", () => {
    expect(splitLocale("/en/blog/post")).toEqual({ locale: "en", path: "/blog/post" });
    expect(splitLocale("/en")).toEqual({ locale: "en", path: "/" });
    expect(splitLocale("/blog")).toEqual({ locale: "pt", path: "/blog" });
    expect(splitLocale("/pt/blog")).toEqual({ locale: "pt", path: "/pt/blog" });
    expect(splitLocale("/english")).toEqual({ locale: "pt", path: "/english" });
  });

  it("localiza caminhos", () => {
    expect(localizePath("/", "en")).toBe("/en");
    expect(localizePath("/about", "en")).toBe("/en/about");
    expect(localizePath("/about", "pt")).toBe("/about");
    expect(otherLocale("pt")).toBe("en");
  });

  it("tem as mesmas chaves nos dois idiomas", async () => {
    const { dictionaries: ui } = await import("~/i18n/ui");
    expect(Object.keys(ui.en).sort()).toEqual(Object.keys(ui.pt).sort());
    expect(t("pt", "nav.about")).not.toBe(t("en", "nav.about"));
  });
});
