import type { UIKey } from "~/i18n";

export interface NavItem { path: string; key: UIKey; primary?: boolean; shortcut?: string }

/** Fonte única das páginas do site: menu, command palette, terminal e sitemap. */
export const NAV: NavItem[] = [
  { path: "/", key: "nav.home", shortcut: "g h" },
  { path: "/about", key: "nav.about", primary: true, shortcut: "g a" },
  { path: "/experience", key: "nav.experience", primary: true, shortcut: "g e" },
  { path: "/projects", key: "nav.projects", primary: true, shortcut: "g p" },
  { path: "/lab", key: "nav.lab", primary: true, shortcut: "g l" },
  { path: "/blog", key: "nav.blog", primary: true, shortcut: "g b" },
  { path: "/news", key: "nav.news", primary: true, shortcut: "g n" },
  { path: "/newsletter", key: "nav.newsletter", shortcut: "g s" },
  { path: "/now", key: "nav.now", primary: true, shortcut: "g w" },
  { path: "/uses", key: "nav.uses" },
  { path: "/contact", key: "nav.contact", shortcut: "g c" },
];
