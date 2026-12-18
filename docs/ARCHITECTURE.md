# Arquitetura

## Antes e depois

| | Antes (até dez/2026) | Agora |
| --- | --- | --- |
| App | Página única React + Vite, conteúdo fixo no código | Astro 7 com renderização no servidor, várias rotas, PT-BR e EN |
| Hospedagem | Cloudflare Workers (assets estáticos) | O mesmo Worker, agora executando código |
| Conteúdo | Arquivos `.jsx` | D1 (SQLite), editado no painel `/admin` |
| Mídia | Pasta `imagem/` no repositório | R2 + biblioteca de mídia no painel |
| Analytics | Vercel Analytics (não coleta fora da Vercel) | Cloudflare Web Analytics (opcional, sem cookies) |
| E-mail | — | Resend (newsletter com double opt-in, contato) |

## Decisões

**Continuar na Cloudflare.** O site já estava em Workers. D1, R2, Cron e Cache API cobrem banco, arquivos,
tarefas agendadas e cache sem um segundo provedor. Não houve migração de infraestrutura, só uso de mais
recursos da mesma conta.

**Astro em vez de Next.js.** Next em Workers depende do adaptador OpenNext, com bundle maior e mais peças
móveis. O site é majoritariamente conteúdo; o Astro entrega HTML pronto e só envia JavaScript onde precisa
(paleta de comandos, terminal, formulários). O adaptador oficial `@astrojs/cloudflare` roda direto no Worker.

**CMS próprio em vez de Payload/Strapi/headless.** Um CMS externo traria outro serviço para hospedar ou pagar
e exigiria Node completo. O painel aqui é pequeno porque é declarativo: `src/lib/admin/collections.ts`
descreve cada tipo de conteúdo (campos, validação, colunas) e um editor genérico serve todos.

**Markdown → HTML na gravação.** O HTML, o sumário e o tempo de leitura dos posts são gerados quando o
conteúdo é salvo; a página só lê do banco. O renderizador escapa HTML cru e bloqueia URLs `javascript:`.

**i18n por linha.** Cada conteúdo traduzível tem `locale` e `translation_group`. Quando não existe tradução,
o site mostra a versão em português nos dois idiomas, e o painel lista o que falta em "Traduções".
As rotas são as mesmas nos dois idiomas, com prefixo `/en` no inglês (`/about` e `/en/about`).

**Notícias nunca publicam sozinhas.** Feeds RSS caem numa caixa de curadoria. Dali saem rascunhos (em
branco ou com IA) que já carregam nome e link da fonte; publicar é sempre uma ação manual no editor.

## Mapa do código

```
src/
  worker.ts             entrada do Worker: fetch (Astro) + scheduled (cron)
  middleware.ts         idioma, sessão do admin, cabeçalhos de segurança/CSP
  layouts/              Base (site), Admin (painel)
  components/           componentes do site; admin/Field.astro para o editor
  pages/                rotas públicas, /admin, /api, rss.xml, sitemap.xml, llms.txt
  lib/
    db.ts               consultas públicas (sempre filtram publicado)
    settings.ts         configurações em JSON (site, textos, SEO, stack)
    markdown.ts         renderizador seguro + sumário
    auth.ts, crypto.ts  sessão HMAC, PBKDF2
    guard.ts            rate limit (D1), honeypot, Turnstile
    newsletter.ts       inscrição, confirmação, envio em lote idempotente, webhook
    feeds.ts, ai.ts     leitura de RSS e rascunhos assistidos por IA
    admin/              definição das coleções e gravação
  i18n/                 dicionários PT/EN e utilitários de rota
  styles/               global.css (design system "Registro"), prose.css, admin.css
  scripts/              JS do navegador: tema, paleta, terminal, atalhos, formulários, painel
migrations/             esquema e conteúdo inicial do D1
test/                   testes unitários (Vitest)
```

## Design system "Registro"

Um caderno de engenharia impresso como jornal. Réguas finas no lugar de cartões; uma coluna de margem em
fonte mono para etiquetas; marcas de corte e cotas de desenho técnico como ornamento (a régua "2015 → agora"
na home é literalmente uma cota). Archivo (larga, para títulos), Source Serif 4 (leitura), IBM Plex Mono
(metadados). Duas cores com papel fixo: celeste para ação e vermelhão para "vivo agora". Tema escuro
(terminal à noite) e claro (papel) com a mesma hierarquia. Tokens no topo de `src/styles/global.css`.

## Segurança

- Painel: um admin, senha PBKDF2, cookie `__Host-` HttpOnly/Secure/SameSite=Strict assinado com HMAC, 12 h.
- CSRF: SameSite=Strict + verificação de Origin do Astro em todo POST.
- Login com limite de 5 tentativas a cada 15 min por IP.
- CSP restritiva; mídia enviada é servida com `sandbox` e `nosniff`.
- Formulários públicos: rate limit, honeypot e Turnstile opcional.
- Exportação CSV protege contra injeção de fórmulas.
