/**
 * Comportamentos globais do site. Tudo progressivo: sem JS o site continua navegável.
 */

const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel as any) as T | null;
const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => Array.from(root.querySelectorAll<T>(sel as any)) as T[];
const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

// Tema ----------------------------------------------------------------------
function currentTheme(): "dark" | "light" {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}
function setTheme(theme: "dark" | "light") {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch {}
  $$("[data-theme-label]").forEach((el) => (el.textContent = document.documentElement.lang.startsWith("en") ? theme : theme === "dark" ? "escuro" : "claro"));
  const meta = $<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = theme === "dark" ? "#0d0e0f" : "#f3f1ec";
}
function toggleTheme() { setTheme(currentTheme() === "dark" ? "light" : "dark"); }
setTheme(currentTheme());
document.addEventListener("click", (e) => {
  const t = (e.target as Element).closest("[data-theme-toggle]");
  if (t) toggleTheme();
});

// Idioma: guarda a escolha explícita em cookie (o middleware respeita) ------------------
function rememberLang(lang: string) {
  document.cookie = `lang=${lang}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
}
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>("[data-lang-switch]");
  if (a) rememberLang(a.dataset.langSwitch!);
});

// Rótulo de atalho por sistema operacional --------------------------------------------
$$("[data-mod-key]").forEach((el) => { el.textContent = el.textContent!.replace("Ctrl", isMac ? "⌘" : "Ctrl"); });

// Header com borda após rolar ------------------------------------------------------
const hdr = $("[data-hdr]");
const onScroll = () => hdr?.toggleAttribute("data-scrolled", window.scrollY > 4);
onScroll();
window.addEventListener("scroll", onScroll, { passive: true });

// Menu mobile ------------------------------------------------------------------------
const menu = $("[data-menu]");
const burger = $("[data-menu-open]");
function openMenu() { if (!menu) return; menu.hidden = false; burger?.setAttribute("aria-expanded", "true"); document.body.style.overflow = "hidden"; $("a", menu)?.focus(); }
function closeMenu() { if (!menu) return; menu.hidden = true; burger?.setAttribute("aria-expanded", "false"); document.body.style.overflow = ""; burger?.focus(); }
burger?.addEventListener("click", openMenu);
$("[data-menu-close]")?.addEventListener("click", closeMenu);

// Relógio da status bar (hora local do Arthur) -----------------------------------------
const clock = $("[data-clock]");
if (clock) {
  const fmt = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: clock.dataset.tz || "America/Sao_Paulo" });
  const tick = () => (clock.textContent = `${fmt.format(new Date())} BRT`);
  tick();
  setInterval(tick, 30_000);
}

// Entrada suave de seções --------------------------------------------------------------
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
  }, { rootMargin: "0px 0px 120px 0px", threshold: 0 });
  $$(".reveal").forEach((el) => io.observe(el));
} else {
  $$(".reveal").forEach((el) => el.classList.add("is-in"));
}

// Copiar código ------------------------------------------------------------------------
const copyLabel = document.documentElement.lang.startsWith("en") ? ["copy", "copied"] : ["copiar", "copiado"];
$$(".code__copy").forEach((b) => (b.textContent = copyLabel[0]));
document.addEventListener("click", async (e) => {
  const btn = (e.target as Element).closest<HTMLButtonElement>("[data-copy]");
  if (!btn) return;
  const code = btn.closest("figure")?.querySelector("code")?.textContent ?? btn.dataset.copyText ?? "";
  try {
    await navigator.clipboard.writeText(code);
    const old = btn.textContent;
    btn.textContent = btn.dataset.copiedLabel ?? copyLabel[1];
    setTimeout(() => (btn.textContent = old), 1600);
  } catch {}
});

// Command palette ----------------------------------------------------------------------
interface Item { title: string; url?: string; group: string; hint?: string; action?: () => void | Promise<void> }
const palette = $<HTMLDialogElement>("[data-palette]");
const cfg = palette ? JSON.parse(palette.dataset.config || "{}") : null;
let index: Item[] | null = null;
let selected = 0;
let current: Item[] = [];

async function loadIndex(): Promise<Item[]> {
  if (index) return index;
  const base: Item[] = cfg.pages.map((p: any) => ({ title: p.title, url: p.url, group: cfg.i18n.pages, hint: p.shortcut }));
  const actions: Item[] = [
    { title: cfg.i18n.theme, group: cfg.i18n.actions, action: toggleTheme },
    { title: cfg.i18n.lang, group: cfg.i18n.actions, action: () => { rememberLang(cfg.other); location.href = cfg.altHref; } },
    { title: cfg.i18n.terminal, group: cfg.i18n.actions, hint: "`", action: openTerminal },
  ];
  if (cfg.email) actions.push({ title: `${cfg.i18n.copyEmail} — ${cfg.email}`, group: cfg.i18n.actions, action: () => navigator.clipboard.writeText(cfg.email) });
  let content: Item[] = [];
  try {
    const res = await fetch(`/api/search.json?lang=${cfg.locale}`);
    const data = (await res.json()) as { items: { type: string; title: string; url: string }[] };
    content = data.items.map((i) => ({ title: i.title, url: i.url, group: cfg.i18n.content, hint: cfg.i18n[i.type] ?? i.type }));
  } catch {}
  index = [...base, ...content, ...actions];
  return index;
}

function norm(s: string) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); }

function score(q: string, title: string): number {
  const t = norm(title);
  if (!q) return 1;
  if (t.startsWith(q)) return 3;
  if (t.includes(q)) return 2;
  // subsequência (fuzzy simples)
  let i = 0;
  for (const ch of t) if (ch === q[i]) i++;
  return i === q.length ? 1 : 0;
}

function render(items: Item[]) {
  const list = $("[data-palette-list]", palette!)!;
  current = items;
  selected = Math.min(selected, Math.max(0, items.length - 1));
  if (!items.length) { list.innerHTML = `<li class="cmdk__empty">${cfg.i18n.empty}</li>`; return; }
  let html = "";
  let lastGroup = "";
  items.forEach((it, i) => {
    if (it.group !== lastGroup) { html += `<li class="cmdk__group" role="presentation">${it.group}</li>`; lastGroup = it.group; }
    const esc = it.title.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
    html += `<li class="cmdk__item" role="option" id="cmdk-${i}" data-i="${i}" aria-selected="${i === selected}"><b>${esc}</b>${it.hint ? `<small>${it.hint}</small>` : ""}</li>`;
  });
  list.innerHTML = html;
  $("[data-palette-input]", palette!)!.setAttribute("aria-activedescendant", `cmdk-${selected}`);
  $(`#cmdk-${selected}`, list)?.scrollIntoView({ block: "nearest" });
}

async function filter() {
  const q = norm($<HTMLInputElement>("[data-palette-input]", palette!)!.value.trim());
  const all = await loadIndex();
  const scored = all.map((it) => ({ it, s: score(q, it.title) })).filter((x) => x.s > 0);
  if (q) scored.sort((a, b) => b.s - a.s);
  render(scored.slice(0, 40).map((x) => x.it));
}

async function choose(i: number) {
  const it = current[i];
  if (!it) return;
  palette!.close();
  if (it.action) await it.action();
  else if (it.url) location.href = it.url;
}

function openPalette() {
  if (!palette) return;
  if (menu && !menu.hidden) closeMenu();
  palette.showModal();
  const input = $<HTMLInputElement>("[data-palette-input]", palette)!;
  input.value = "";
  selected = 0;
  filter();
  input.focus();
}

if (palette) {
  const input = $<HTMLInputElement>("[data-palette-input]", palette)!;
  input.addEventListener("input", () => { selected = 0; filter(); });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown") { e.preventDefault(); selected = (selected + 1) % Math.max(1, current.length); render(current); }
    else if (e.key === "ArrowUp") { e.preventDefault(); selected = (selected - 1 + current.length) % Math.max(1, current.length); render(current); }
    else if (e.key === "Enter") { e.preventDefault(); choose(selected); }
  });
  $("[data-palette-list]", palette)!.addEventListener("click", (e) => {
    const li = (e.target as Element).closest<HTMLElement>("[data-i]");
    if (li) choose(Number(li.dataset.i));
  });
  palette.addEventListener("click", (e) => { if (e.target === palette) palette.close(); });
}
document.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-palette-open]")) openPalette(); });

// Terminal -----------------------------------------------------------------------------
const term = $<HTMLDialogElement>("[data-terminal]");
const out = term ? $("[data-terminal-out]", term)! : null;
const tin = term ? $<HTMLInputElement>("[data-terminal-input]", term)! : null;
const cmdHistory: string[] = [];
let hIdx = -1;
const en = cfg?.locale === "en";

function print(html: string, cls = "") {
  if (!out) return;
  const div = document.createElement("div");
  if (cls) div.className = cls;
  div.innerHTML = html;
  out.appendChild(div);
  out.scrollTop = out.scrollHeight;
}
const escT = (s: string) => s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]!);

function openTerminal() {
  if (!term || !out || !tin) return;
  term.showModal();
  if (!out.childElementCount) {
    print(en
      ? `Arthur Dias — interactive shell.\nType <span class="t-acc">help</span> to see what you can do.`
      : `Arthur Dias — shell interativo.\nDigite <span class="t-acc">help</span> para ver o que dá para fazer.`, "t-dim");
  }
  tin.focus();
}

async function runCommand(raw: string) {
  const line = raw.trim();
  print(`<span class="t-acc">~ $</span> <span class="t-cmd">${escT(line)}</span>`);
  if (!line) return;
  cmdHistory.unshift(line);
  hIdx = -1;
  const [cmd, ...args] = line.split(/\s+/);
  const arg = args.join(" ");
  const pages = cfg.pages as { title: string; url: string; path: string }[];
  const go = (url: string) => { print(en ? `opening ${url}…` : `abrindo ${url}…`, "t-dim"); setTimeout(() => (location.href = url), 250); };

  switch (cmd.toLowerCase()) {
    case "help":
      print([
        ["ls", en ? "list pages" : "lista as páginas"],
        ["cd <page>", en ? "go to a page (cd blog)" : "vai para uma página (cd blog)"],
        ["open <term>", en ? "search and open content" : "busca e abre um conteúdo"],
        ["whoami", en ? "who is Arthur" : "quem é o Arthur"],
        ["projects | posts | news", en ? "list latest items" : "lista os itens mais recentes"],
        ["email", en ? "copy my email" : "copia meu e-mail"],
        ["theme | lang", en ? "toggle theme / language" : "alterna tema / idioma"],
        ["clear | exit", ""],
      ].map(([c, d]) => `  <span class="t-acc">${c.padEnd(24)}</span>${d}`).join("\n"));
      break;
    case "ls":
      print(pages.map((p) => `  ${p.path === "/" ? "~" : p.path.slice(1)}/`).join("   "));
      break;
    case "cd": {
      if (!arg || arg === "~" || arg === "/") return go(pages[0].url);
      if (arg === "..") return go(pages[0].url);
      const target = pages.find((p) => p.path.slice(1) === arg.replace(/^\/|\/$/g, "") || norm(p.title) === norm(arg));
      if (target) go(target.url);
      else print(`cd: ${escT(arg)}: ${en ? "no such page" : "página não encontrada"}`, "t-sig");
      break;
    }
    case "open": {
      const all = await loadIndex();
      const q = norm(arg);
      const hit = all.find((i) => i.url && norm(i.title).includes(q));
      if (hit?.url) go(hit.url);
      else print(en ? "nothing found." : "nada encontrado.", "t-sig");
      break;
    }
    case "projects": case "posts": case "news": {
      const all = await loadIndex();
      const type = cmd === "projects" ? cfg.i18n.project : cmd === "posts" ? cfg.i18n.article : cfg.i18n.news;
      const items = all.filter((i) => i.hint === type).slice(0, 8);
      print(items.length ? items.map((i) => `  <a href="${i.url}">${escT(i.title)}</a>`).join("\n") : (en ? "  (empty)" : "  (vazio)"), "t-dim");
      break;
    }
    case "whoami":
      print(en
        ? "Arthur Dias. Front-end engineer, tech lead and founder of ADF Soluções Digital.\nWrites code for e-commerce, leads projects and builds products."
        : "Arthur Dias. Desenvolvedor front-end, tech lead e fundador da ADF Soluções Digital.\nEscreve código para e-commerce, lidera projetos e constrói produtos.");
      break;
    case "email":
      if (cfg.email) { await navigator.clipboard.writeText(cfg.email).catch(() => {}); print(`${cfg.email} — ${cfg.i18n.copied.toLowerCase()}`); }
      break;
    case "theme": toggleTheme(); print(currentTheme()); break;
    case "lang": rememberLang(cfg.other); go(cfg.altHref); break;
    case "clear": out!.innerHTML = ""; break;
    case "exit": term!.close(); break;
    case "sudo":
      print(en ? "arthur is not in the sudoers file. This incident will be reported." : "arthur não está no arquivo sudoers. Este incidente será reportado.", "t-sig");
      break;
    case "rm":
      print(en ? "Nice try." : "Boa tentativa.", "t-sig");
      break;
    case "vim": case "nvim": case "emacs":
      print(en ? "Respectfully: not today. Type exit to leave (it works here)." : "Com todo respeito: hoje não. Digite exit para sair (aqui funciona).", "t-dim");
      break;
    case "coffee": case "cafe": case "café":
      print(en ? "Cold, as usual." : "Frio, como sempre.", "t-dim");
      break;
    default:
      print(`${escT(cmd)}: ${en ? "command not found. Try help." : "comando não encontrado. Tente help."}`, "t-sig");
  }
}

if (term && tin) {
  $("[data-terminal-form]", term)!.addEventListener("submit", (e) => { e.preventDefault(); const v = tin.value; tin.value = ""; runCommand(v); });
  tin.addEventListener("keydown", (e) => {
    if (e.key === "ArrowUp" && cmdHistory.length) { e.preventDefault(); hIdx = Math.min(hIdx + 1, cmdHistory.length - 1); tin.value = cmdHistory[hIdx]; }
    if (e.key === "ArrowDown") { e.preventDefault(); hIdx = Math.max(hIdx - 1, -1); tin.value = hIdx >= 0 ? cmdHistory[hIdx] : ""; }
  });
  $("[data-terminal-close]", term)!.addEventListener("click", () => term.close());
  term.addEventListener("click", (e) => { if (e.target === term) term.close(); });
}
document.addEventListener("click", (e) => { if ((e.target as Element).closest("[data-terminal-open]")) openTerminal(); });

// Atalhos de teclado --------------------------------------------------------------------
let pendingG = 0;
document.addEventListener("keydown", (e) => {
  const target = e.target as HTMLElement;
  const typing = target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName);
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); palette?.open ? palette.close() : openPalette(); return; }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === "/") { e.preventDefault(); openPalette(); return; }
  if (e.key === "`") { e.preventDefault(); openTerminal(); return; }
  if (e.key === "Escape" && menu && !menu.hidden) { closeMenu(); return; }
  // Navegação estilo "g + letra"
  if (e.key === "g") { pendingG = Date.now(); return; }
  if (pendingG && Date.now() - pendingG < 900 && cfg) {
    const hit = (cfg.pages as any[]).find((p) => p.shortcut === `g ${e.key}`);
    pendingG = 0;
    if (hit) location.href = hit.url;
  }
});

// Barra de progresso de leitura ---------------------------------------------------------
const progress = $("[data-progress]");
const article = $("[data-article]");
if (progress && article) {
  const update = () => {
    const r = article.getBoundingClientRect();
    const total = r.height - window.innerHeight;
    const p = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
    progress.style.transform = `scaleX(${p})`;
  };
  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

// Compartilhar --------------------------------------------------------------------------
document.addEventListener("click", async (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>("[data-share]");
  if (!b) return;
  const data = { title: document.title, url: location.href };
  if (navigator.share) { try { await navigator.share(data); } catch {} }
  else { await navigator.clipboard.writeText(location.href).catch(() => {}); b.dataset.done = "1"; setTimeout(() => delete b.dataset.done, 1500); }
});

// Console: um oi para quem abre o DevTools ---------------------------------------------
console.log(
  `%cArthur Dias%c\n${en ? "Curious? The source is public:" : "Curioso? O código é aberto:"} https://github.com/ArthurDias96/portfolioarthurdias\n${en ? "Press ` to open the terminal." : "Aperte ` para abrir o terminal."}`,
  "font: 800 20px/1.4 system-ui; letter-spacing: -0.03em",
  "font: 12px/1.6 ui-monospace, monospace; color: #888",
);
