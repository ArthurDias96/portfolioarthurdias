# Deploy e configuração

O site é um único Cloudflare Worker (Astro SSR) com D1 (banco), R2 (mídia) e um Cron Trigger.
Os passos abaixo criam recursos na sua conta Cloudflare; nenhum deles foi executado durante a reconstrução.

## 1. Recursos na Cloudflare

```bash
npx wrangler login

# Banco de dados
npx wrangler d1 create portfolio
# copie o database_id impresso para wrangler.jsonc → d1_databases[0].database_id
# (hoje está como 00000000-0000-0000-0000-000000000000)

# Bucket de mídia
npx wrangler r2 bucket create portfolio-media

# Esquema + conteúdo inicial (experiências, projetos, textos do Sobre etc.)
npm run db:migrate:remote
```

O conteúdo inicial (`migrations/0002_seed.sql`) usa só informações que já estavam no repositório antigo.
Itens incompletos entram como **rascunho** (ADF Soluções Digital, ADF Radar, VistroFrota, EsportesMais,
o artigo "Por que reconstruí meu site" e o marco/experiência da ADF). Complete-os pelo painel.

## 2. Segredos

```bash
# Senha do painel (mínimo 12 caracteres)
npm run hash-password -- "sua senha longa"
npx wrangler secret put ADMIN_PASSWORD_HASH      # cole o valor pbkdf2$...

# Chave das sessões (64 caracteres hex)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
npx wrangler secret put SESSION_SECRET
```

Opcionais. Sem eles o recurso correspondente fica desligado e o painel mostra o que falta em "Integrações":

| Segredo | Para quê |
| --- | --- |
| `RESEND_API_KEY` | Newsletter (confirmação, campanhas) e aviso de mensagens de contato |
| `RESEND_WEBHOOK_SECRET` | Métricas de entrega/abertura/clique e descadastro automático em bounce/spam |
| `TURNSTILE_SECRET` | Anti-spam Turnstile nos formulários (junto com a var `TURNSTILE_SITE_KEY`) |
| `GITHUB_TOKEN` | Limite maior da API do GitHub (o bloco de atividade funciona sem, com cache de 1 h) |
| `ANTHROPIC_API_KEY` | Rascunhos de notícia assistidos por IA na curadoria |
| `ANTHROPIC_MODEL` | Opcional; padrão `claude-opus-5-5` |

## 3. Variáveis (wrangler.jsonc → `vars`)

| Variável | Valor |
| --- | --- |
| `SITE_URL` | URL pública, sem barra final. Usada em canonical, sitemap, RSS e links de e-mail |
| `NEWSLETTER_FROM` | Remetente verificado no Resend, ex.: `Arthur's Tech Brief <brief@seudominio.com>` |
| `CONTACT_TO` | Para onde vão os avisos de contato (vazio = e-mail público das configurações) |
| `TURNSTILE_SITE_KEY` | Chave pública do Turnstile |
| `CF_ANALYTICS_TOKEN` | Token do Cloudflare Web Analytics (substitui o Vercel Analytics, que não funciona fora da Vercel) |
| `GITHUB_USERNAME` | `ArthurDias96` |

## 4. Resend (newsletter)

1. **Domínio próprio é obrigatório.** O Resend só envia de domínios verificados, e `*.workers.dev` não pode ser verificado.
   Aponte um domínio seu para o Worker (Workers → Settings → Domains & Routes), verifique-o no Resend
   (registros SPF/DKIM) e atualize `SITE_URL` e `NEWSLETTER_FROM`.
2. Crie a API key (permissão de envio) → `RESEND_API_KEY`.
3. Webhook: `https://SEU-DOMINIO/api/webhooks/resend`, eventos `email.delivered`, `email.bounced`,
   `email.complained`, `email.opened`, `email.clicked`. O signing secret (`whsec_...`) vai em `RESEND_WEBHOOK_SECRET`.
4. Aberturas e cliques só são registrados se o rastreamento estiver ativado no domínio, no Resend.

Fluxo implementado: inscrição → e-mail de confirmação (double opt-in) → confirmado. Todo e-mail de campanha
leva link de descadastro e os cabeçalhos `List-Unsubscribe` / `List-Unsubscribe-Post` (descadastro em um clique).
O consentimento (texto aceito, data, hash do IP) fica registrado por inscrito; o painel exporta CSV e exclui
inscritos definitivamente (pedidos LGPD).

## 5. Publicar

```bash
npm run deploy        # astro build && wrangler deploy
```

O Cron (`*/10 * * * *`) envia campanhas agendadas e lê os feeds RSS ativos (cada fonte no máximo 1×/hora).

## 6. Plano da Cloudflare

O bundle tem ~545 KB gzip, dentro do limite do plano gratuito. Ainda assim recomendo o **Workers Paid (US$ 5/mês)**:

- o login usa PBKDF2 com 100 mil iterações, que pode passar dos 10 ms de CPU do plano gratuito;
- o envio de campanhas e a leitura de feeds rodam em lote e ficam mais folgados com o limite maior.

Sem Paid, o site público funciona; o login pode falhar de forma intermitente por limite de CPU.

## Desenvolvimento local

```bash
npm install
cp .dev.vars.example .dev.vars   # preencha ADMIN_PASSWORD_HASH e SESSION_SECRET
npm run db:migrate:local
npm run dev                      # http://localhost:4321  (painel em /admin)
npm test
npm run check
```

No Windows, rode `vitest` a partir de um caminho com a letra do drive maiúscula (`C:\...`). Com `c:\...`,
o Vitest carrega duas cópias de si mesmo e todos os testes falham com "failed to find the current suite".
