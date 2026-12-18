/** Comportamentos do painel: editor Markdown com pré-visualização, slug automático, confirmações. */

// Editor Markdown: escrever / dividir / visualizar. A prévia usa o mesmo renderizador do site.
document.querySelectorAll<HTMLElement>(".md-editor").forEach((ed) => {
  const ta = ed.querySelector("textarea")!;
  const pv = ed.querySelector<HTMLElement>(".md-editor__preview")!;
  let timer = 0;
  let last = "";
  const render = async () => {
    if (ed.dataset.mode === "write" || ta.value === last) return;
    last = ta.value;
    try {
      const res = await fetch("/admin/api/preview", { method: "POST", headers: { "Content-Type": "text/plain" }, body: ta.value });
      pv.innerHTML = res.ok ? await res.text() : "<p>Falha na pré-visualização.</p>";
    } catch {
      pv.innerHTML = "<p>Sem conexão.</p>";
    }
  };
  ed.querySelectorAll<HTMLButtonElement>("[data-mode]").forEach((b) =>
    b.addEventListener("click", () => {
      ed.dataset.mode = b.dataset.mode!;
      ed.querySelectorAll("[data-mode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      render();
    }),
  );
  ta.addEventListener("input", () => {
    clearTimeout(timer);
    timer = window.setTimeout(render, 350);
  });
  // Tab insere dois espaços em vez de sair do campo
  ta.addEventListener("keydown", (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      ta.setRangeText("  ", ta.selectionStart, ta.selectionEnd, "end");
    }
  });
});

// Slug automático enquanto o slug não foi editado à mão
const slugify = (s: string) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 96);
document.querySelectorAll<HTMLInputElement>("input[data-slug-from]").forEach((slug) => {
  const src = slug.form?.elements.namedItem(slug.dataset.slugFrom!) as HTMLInputElement | null;
  if (!src) return;
  let manual = slug.value !== "";
  slug.addEventListener("input", () => (manual = slug.value !== ""));
  src.addEventListener("input", () => {
    if (!manual) slug.value = slugify(src.value);
  });
});

// Confirmação para ações destrutivas ou irreversíveis
document.addEventListener("click", (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-confirm]");
  if (el && !confirm(el.dataset.confirm!)) e.preventDefault();
});

// Copiar (URLs de mídia, etc.)
document.addEventListener("click", async (e) => {
  const el = (e.target as HTMLElement).closest<HTMLElement>("[data-copy-text]");
  if (!el) return;
  await navigator.clipboard.writeText(el.dataset.copyText!);
  const old = el.textContent;
  el.textContent = "copiado";
  setTimeout(() => (el.textContent = old), 1200);
});

// Aviso de alterações não salvas
const editor = document.querySelector<HTMLFormElement>("form[data-dirty-check]");
if (editor) {
  let dirty = false;
  editor.addEventListener("input", () => (dirty = true));
  editor.addEventListener("submit", () => (dirty = false));
  window.addEventListener("beforeunload", (e) => {
    if (dirty) e.preventDefault();
  });
}
