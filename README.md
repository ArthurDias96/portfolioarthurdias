# arthurdias — site pessoal

Portfólio, blog, Tech News, newsletter (Arthur's Tech Brief), página /now e Arthur Lab,
com painel próprio para editar tudo. Astro 7 num Cloudflare Worker, com D1, R2 e Resend.

```bash
npm install
cp .dev.vars.example .dev.vars    # senha do painel e chave de sessão
npm run db:migrate:local
npm run dev                       # http://localhost:4321 · painel em /admin
```

| Comando | |
| --- | --- |
| `npm run dev` | servidor local |
| `npm test` | testes unitários |
| `npm run check` | checagem de tipos (servidor e navegador) |
| `npm run build` | build de produção |
| `npm run deploy` | build + `wrangler deploy` |
| `npm run hash-password -- "senha"` | gera o hash da senha do painel |

- [docs/DEPLOY.md](docs/DEPLOY.md): recursos na Cloudflare, segredos, Resend, domínio
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): decisões, mapa do código, design system

## Rotas

`/` `/about` `/experience` `/projects` `/lab` `/blog` `/news` `/newsletter` `/now` `/uses` `/contact`,
todas também em `/en/...`. Feeds em `/rss.xml` (`?type=news`, `?lang=en`), `/sitemap.xml`, `/llms.txt`.

Atalhos no site: `Ctrl/⌘ K` busca e comandos, `` ` `` abre o terminal, `g` + letra navega (`g p` projetos, `g b` blog…).
