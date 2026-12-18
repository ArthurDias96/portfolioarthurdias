/**
 * Formulários públicos (newsletter, contato) com envio progressivo:
 * sem JS o POST funciona e o servidor redireciona; com JS mostramos a resposta no lugar.
 */
document.querySelectorAll<HTMLFormElement>("form[data-ajax-form]").forEach((form) => {
  const msg = form.querySelector<HTMLElement>("[data-form-msg]");
  const btn = form.querySelector<HTMLButtonElement>("button[type=submit]");
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!form.reportValidity()) return;
    const label = btn?.textContent;
    if (btn) { btn.disabled = true; btn.textContent = form.dataset.sending || "…"; }
    if (msg) { msg.textContent = ""; delete msg.dataset.state; }
    try {
      const res = await fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string };
      if (msg) { msg.textContent = data.message || ""; msg.dataset.state = data.ok ? "ok" : "error"; }
      if (data.ok) {
        form.reset();
        form.dataset.done = "1";
        (window as any).turnstile?.reset?.();
      }
    } catch {
      if (msg) { msg.textContent = form.dataset.error || "Erro"; msg.dataset.state = "error"; }
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = label ?? ""; }
    }
  });
});
