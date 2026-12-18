# Textos dos projetos (guardados para publicar pelo painel)

Estes textos saíram da seed (`migrations/0002_seed.sql`). O banco começa sem
projetos: cadastre cada um em **/admin → Projetos**, uma vez em `pt` e outra em
`en`, usando o mesmo *grupo de tradução* nas duas versões para que o seletor de
idioma ligue uma à outra.

Campos de referência: tipo (`case` = Projetos, `lab` = Lab), categoria, status
(`live`, `building`, `archived`), ano, links, destaque.

---

## FIFA Friends

- **Tipo:** case · **Categoria:** produto · **Status:** live · **Ano:** 2025 · **Destaque:** sim
- **Grupo de tradução:** `prj-fifa-friends` · **Slug:** `fifa-friends` (pt e en)
- **Stack:** React, TypeScript, Sass, React Router DOM, i18next, Firebase
- **Links:** (nenhum)

### PT
- **Título:** FIFA Friends
- **Resumo:** Site oficial com catálogo dinâmico, painel administrativo, blog em Markdown e três idiomas.
- **Contexto:** Plataforma oficial do FIFA Friends, com catálogo dinâmico de produtos, painel administrativo, blog em Markdown, filtros dinâmicos e internacionalização em três idiomas. O checkout é externo, feito pela Lastlink.
- **Meu papel:** Estruturei toda a camada front-end com React e Firebase e implementei a lógica de listagens, a organização de conteúdos e as automações internas. Também coordeno a TI do projeto e dou suporte remoto aos clientes na instalação e configuração da plataforma.

### EN
- **Title:** FIFA Friends
- **Summary:** Official website with a dynamic catalog, admin panel, Markdown blog and three languages.
- **Context:** The official FIFA Friends platform, with a dynamic product catalog, an admin panel, a Markdown blog, dynamic filters and internationalization in three languages. Checkout is external, handled by Lastlink.
- **My role:** I structured the whole front-end layer with React and Firebase and implemented the listing logic, content organization and internal automations. I also coordinate the project IT and give remote support to customers installing and configuring the platform.

---

## Este site / This site

- **Tipo:** case · **Categoria:** produto · **Status:** live · **Ano:** 2026 · **Destaque:** sim
- **Grupo de tradução:** `prj-this-site` · **Slug:** `este-site` (pt) / `this-site` (en)
- **Stack:** Astro, TypeScript, Cloudflare Workers, Cloudflare D1, Cloudflare R2, Resend
- **Repositório:** https://github.com/ArthurDias96/portfolioarthurdias

### PT
- **Título:** Este site
- **Resumo:** Portfólio, blog, portal de notícias e newsletter em um único Worker da Cloudflare, com CMS próprio.
- **Contexto:** Este repositório existe desde agosto de 2022. Começou como uma página em HTML, CSS e jQuery, virou um app React com Vite e agora é a plataforma onde publico projetos, artigos, notícias e a newsletter.
- **Meu papel:** Projeto, design, código e conteúdo.
- **Problema:** O site anterior era uma página única em React com conteúdo fixo no código. Publicar qualquer coisa exigia editar arquivos e fazer deploy, e não havia lugar para artigos, notícias ou newsletter.
- **Solução:** Uma plataforma com CMS próprio: projetos, experiências, artigos, notícias, a página Agora e a newsletter são gerenciados em um painel protegido, sem tocar no código.
- **Arquitetura:**
  ```markdown
  - **Astro** renderizando no servidor, dentro de um único **Cloudflare Worker**
  - **D1** (SQLite) como banco de conteúdo, inscritos e campanhas
  - **R2** para a biblioteca de mídia
  - **Resend** para confirmação de inscrição (double opt-in) e envio de campanhas
  - **Cron Triggers** para campanhas agendadas e leitura de feeds RSS
  - Markdown convertido em HTML no momento em que o conteúdo é salvo, para manter as páginas leves
  ```
- **Desafios:** Manter o custo perto de zero sem abrir mão de painel, newsletter de verdade e duas línguas, tudo no mesmo runtime de borda.

### EN
- **Title:** This site
- **Summary:** Portfolio, blog, news desk and newsletter in a single Cloudflare Worker, with a custom CMS.
- **Context:** This repository has existed since August 2022. It started as an HTML, CSS and jQuery page, became a React app built with Vite and is now the platform where I publish projects, articles, news and the newsletter.
- **My role:** Product, design, code and content.
- **Problem:** The previous site was a single-page React app with content hard-coded. Publishing anything meant editing files and redeploying, and there was no place for articles, news or a newsletter.
- **Solution:** A platform with its own CMS: projects, experience, articles, news, the Now page and the newsletter are managed in a protected panel, without touching code.
- **Architecture:**
  ```markdown
  - **Astro** rendering on the server inside a single **Cloudflare Worker**
  - **D1** (SQLite) for content, subscribers and campaigns
  - **R2** for the media library
  - **Resend** for subscription confirmation (double opt-in) and campaign delivery
  - **Cron Triggers** for scheduled campaigns and RSS ingestion
  - Markdown rendered to HTML when content is saved, keeping pages light
  ```
- **Challenges:** Keeping cost near zero without giving up an admin panel, a real newsletter and two languages, all on the same edge runtime.

---

## Fischer Construções

- **Tipo:** case · **Categoria:** institucional · **Status:** archived · **Ano:** (vazio)
- **Grupo de tradução:** `prj-fischer` · **Slug:** `fischer-construcoes` (pt e en)
- **Stack:** HTML, CSS, JavaScript, PHP
- **Site:** https://fischerconstrucoes.vercel.app
- **Repositório:** https://github.com/ArthurDias96/fischerconstrucoes

### PT
- **Título:** Fischer Construções
- **Resumo:** Meu primeiro projeto em produção: o site institucional da Fischer Construções.
- **Contexto:** Site institucional para a Fischer Construções. Hoje está no ar como registro histórico do início da minha jornada como dev.
- **Meu papel:** Desenvolvimento completo.

### EN
- **Title:** Fischer Construções
- **Summary:** My first project in production: the institutional website for Fischer Construções.
- **Context:** An institutional website for Fischer Construções. It is still online as a historical record of the start of my journey as a developer.
- **My role:** Full development.

---

## Star Wars API (Lab)

- **Tipo:** lab · **Categoria:** estudo · **Status:** archived
- **Grupo de tradução:** `lab-starwars` · **Slug:** `star-wars-api` (pt e en)
- **Stack:** React, React Router, CSS
- **Repositório:** https://github.com/ArthurDias96/starwars-api-project

### PT
- **Título:** Star Wars API
- **Resumo:** Consome a Star Wars API e mostra, por rota, filmes, personagens, planetas e naves aleatórios.
- **Contexto:** Aplicação que consome a Star Wars API e mostra, para cada rota, informações aleatórias de filmes, personagens, planetas e naves, com navegação entre categorias.

### EN
- **Title:** Star Wars API
- **Summary:** Consumes the Star Wars API and shows random films, characters, planets and starships on each route.
- **Context:** An application that consumes the Star Wars API and shows, on each route, random information about films, characters, planets and starships, with navigation between categories.

---

## Desafio Maeztra (Lab)

- **Tipo:** lab · **Categoria:** estudo · **Status:** archived
- **Grupo de tradução:** `lab-maeztra` · **Slug:** `desafio-maeztra` (pt) / `maeztra-challenge` (en)
- **Stack:** HTML, CSS, JavaScript
- **Site:** https://layout-maeztra-rose.vercel.app
- **Repositório:** https://github.com/ArthurDias96/desafio-maeztra

### PT
- **Título:** Desafio Maeztra
- **Resumo:** Layout de e-commerce feito para o processo seletivo da Maeztra.
- **Contexto:** Layout de e-commerce desenvolvido para processo seletivo da Maeztra, com foco em vitrine de produtos, banners promocionais e componentes de interface reutilizáveis.

### EN
- **Title:** Maeztra challenge
- **Summary:** An e-commerce layout built for Maeztra's hiring process.
- **Context:** An e-commerce layout developed for Maeztra's hiring process, focused on the product showcase, promotional banners and reusable interface components.

---

## Sistema de cadastro / Registration system (Lab)

- **Tipo:** lab · **Categoria:** estudo · **Status:** archived · **Ano:** 2017
- **Grupo de tradução:** `lab-cadastro` · **Slug:** `sistema-de-cadastro` (pt) / `registration-system` (en)
- **Stack:** Pascal, Delphi, Banco de dados (en: Pascal, Delphi, Database)
- **Repositório:** https://github.com/ArthurDias96/Sistema-de-Cadastro

### PT
- **Título:** Sistema de cadastro
- **Resumo:** Projeto do curso técnico (2015–2017): formulários, relatórios e banco de dados em Delphi.
- **Contexto:** Sistema de cadastro desenvolvido no curso técnico de informática. Projeto acadêmico que marcou meus primeiros contatos com lógica de programação, formulários, relatórios e integração com banco de dados.

### EN
- **Title:** Registration system
- **Summary:** Technical course project (2015–2017): forms, reports and a database in Delphi.
- **Context:** A registration system built during my technical course in computing. An academic project that marked my first contact with programming logic, forms, reports and database integration.

---

## Ainda sem texto

ADF Soluções Digital, ADF Radar, VistroFrota e EsportesMais: estavam na seed só
como rascunhos vazios. Cadastre direto no painel quando tiver o conteúdo.
