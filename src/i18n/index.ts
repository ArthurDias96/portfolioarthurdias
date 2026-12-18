import { defaultLocale, dictionaries, locales, type Locale, type UIKey } from "./ui";

export * from "./ui";

export function isLocale(v: string | undefined | null): v is Locale {
  return !!v && (locales as readonly string[]).includes(v);
}

export function t(locale: Locale, key: UIKey): string {
  return dictionaries[locale][key] ?? dictionaries[defaultLocale][key] ?? key;
}

export function useT(locale: Locale) {
  return (key: UIKey) => t(locale, key);
}

/** Separa o prefixo de idioma do caminho: /en/blog → { locale: 'en', path: '/blog' } */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  const m = pathname.match(/^\/([a-z]{2})(\/.*|$)/);
  if (m && isLocale(m[1]) && m[1] !== defaultLocale) {
    return { locale: m[1], path: m[2] || "/" };
  }
  return { locale: defaultLocale, path: pathname || "/" };
}

/** Caminho no idioma pedido: localizePath('/blog', 'en') → /en/blog */
export function localizePath(path: string, locale: Locale): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === defaultLocale) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

export function otherLocale(locale: Locale): Locale {
  return locales.find((l) => l !== locale) ?? defaultLocale;
}

export function formatDate(iso: string | null | undefined, locale: Locale, opts: Intl.DateTimeFormatOptions = {}) {
  if (!iso) return "";
  const d = new Date(iso.includes("T") ? iso : iso.replace(" ", "T") + "Z");
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(locale === "pt" ? "pt-BR" : "en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "America/Sao_Paulo",
    ...opts,
  }).format(d);
}
