-- Conteúdo inicial, migrado do portfólio anterior (src/data/*.js e componentes antigos).
-- Nada aqui é inventado: o que não existia no projeto entra como RASCUNHO (published = 0)
-- para ser completado pelo painel /admin.

-- Configurações -------------------------------------------------------------
INSERT INTO settings (key, value) VALUES
('site', '{
  "name": "Arthur Dias",
  "email": "arthurfdias96@gmail.com",
  "github": "https://github.com/ArthurDias96",
  "linkedin": "https://www.linkedin.com/in/arthurfeerdias/",
  "availability": "selective",
  "resume_url": "",
  "career_start_year": 2015,
  "timezone": "America/Sao_Paulo",
  "company_name": "ADF Soluções Digital",
  "company_url": "",
  "og_image": ""
}'),
('profile.pt', '{
  "roles": "Front-end pleno · Tech lead · Fundador da ADF",
  "intro": "Escrevo código para e-commerce desde 2022 e hoje respondo também pelas decisões técnicas dos projetos. Gosto de respeitar o que já existe, melhorar o que precisa evoluir e entender o porquê das coisas antes de mexer nelas.",
  "status": "Aberto a conversas sobre projetos e oportunidades.",
  "span_label": "anos desde a primeira linha em Delphi",
  "company_md": "A empresa que fundei para tocar projetos e produtos digitais com o mesmo cuidado que tenho no meu próprio código.",
  "about_md": "Olá, meu nome é **Arthur Dias** e sou desenvolvedor front-end. Construo interfaces que conectam estratégia de negócio, experiência real do usuário e um código bem estruturado. Já atuei em projetos de e-commerce, lidando com demandas do dia a dia que vão muito além de deixar a tela bonita: é sobre conversão, clareza e resultado.\n\nMinha jornada é feita de constância, não de atalhos. Erros, ajustes, café frio e uma boa teimosia em sempre entender o porquê das coisas fazem parte do meu processo. Gosto de respeitar o que já existe, melhorar o que precisa evoluir e propor soluções com visão de futuro, mas com os pés no chão.\n\nMais do que escrever código, estou lapidando minha versão profissional todos os dias. Busco crescer com responsabilidade, clareza e excelência, porque cada linha bem feita carrega um pedaço da história que estou construindo com calma, consistência e intenção.\n\nHoje meu foco está em **front-end para e-commerce e produtos digitais**, trabalhando com React, Next.js e TypeScript e com plataformas como VTEX IO, VTEX CMS, Wake e Deco. Gosto de unir performance, SEO técnico e uma boa experiência de navegação para que cada página ajude o negócio a vender e o usuário a encontrar o que precisa sem fricção.",
  "future_md": ""
}'),
('profile.en', '{
  "roles": "Front-end engineer · Tech lead · Founder of ADF",
  "intro": "I have been writing code for e-commerce since 2022, and today I am also accountable for the technical decisions on the projects I lead. I like to respect what already exists, improve what needs to evolve and understand why things are the way they are before touching them.",
  "status": "Open to conversations about projects and opportunities.",
  "span_label": "years since my first line of Delphi",
  "company_md": "The company I founded to run digital projects and products with the same care I put into my own code.",
  "about_md": "Hi, I am **Arthur Dias**, a front-end developer. I build interfaces that connect business strategy, real user experience and well-structured code. I have worked on e-commerce projects, handling day-to-day demands that go far beyond making a screen look nice: it is about conversion, clarity and results.\n\nMy path is made of consistency, not shortcuts. Mistakes, adjustments, cold coffee and a healthy stubbornness about understanding why things work are part of my process. I like to respect what already exists, improve what needs to evolve and propose solutions with an eye on the future while keeping my feet on the ground.\n\nMore than writing code, I am refining my professional self every day. I want to grow with responsibility, clarity and care, because every well-made line carries a piece of the story I am building calmly, consistently and on purpose.\n\nToday my focus is **front-end for e-commerce and digital products**, working with React, Next.js and TypeScript and with platforms such as VTEX IO, VTEX CMS, Wake and Deco. I like to combine performance, technical SEO and good navigation so that every page helps the business sell and helps people find what they need without friction.",
  "future_md": ""
}'),
('seo.pt', '{
  "title": "Arthur Dias — Front-end, tech lead e fundador da ADF Soluções Digital",
  "description": "Site pessoal de Arthur Dias: projetos, experiência, artigos técnicos, notícias de tecnologia e a newsletter Arthur''s Tech Brief."
}'),
('seo.en', '{
  "title": "Arthur Dias — Front-end engineer, tech lead and founder of ADF Soluções Digital",
  "description": "Personal site of Arthur Dias: projects, experience, technical writing, tech news and the Arthur''s Tech Brief newsletter."
}'),
('stack', '{
  "groups": [
    {"key": "core", "items": ["React", "Next.js", "TypeScript", "JavaScript", "Node.js"]},
    {"key": "style", "items": ["Tailwind CSS", "Sass", "Styled Components"]},
    {"key": "commerce", "items": ["VTEX IO", "VTEX CMS", "Wake Commerce", "Deco.cx", "Shopify"]},
    {"key": "data", "items": ["REST", "GraphQL"]},
    {"key": "infra", "items": ["Cloudflare", "AWS"]},
    {"key": "practice", "items": ["Arquitetura front-end", "Performance", "IA aplicada ao desenvolvimento", "Liderança técnica"]}
  ]
}');

-- Categorias ----------------------------------------------------------------
INSERT INTO categories (type, slug, name_pt, name_en, sort) VALUES
('article', 'front-end', 'Front-end', 'Front-end', 1),
('article', 'back-end', 'Back-end', 'Back-end', 2),
('article', 'ia', 'Inteligência artificial', 'Artificial intelligence', 3),
('article', 'e-commerce', 'E-commerce', 'E-commerce', 4),
('article', 'arquitetura', 'Arquitetura de software', 'Software architecture', 5),
('article', 'carreira', 'Carreira', 'Career', 6),
('article', 'lideranca', 'Liderança técnica', 'Technical leadership', 7),
('article', 'empreendedorismo', 'Empreendedorismo', 'Entrepreneurship', 8),
('article', 'saas', 'SaaS', 'SaaS', 9),
('article', 'pessoal', 'Experiências pessoais', 'Personal', 10),
('news', 'ia', 'Inteligência artificial', 'Artificial intelligence', 1),
('news', 'big-tech', 'Big techs', 'Big tech', 2),
('news', 'javascript', 'Frameworks JavaScript', 'JavaScript frameworks', 3),
('news', 'react-next', 'React e Next.js', 'React & Next.js', 4),
('news', 'mercado', 'Mercado', 'Industry', 5),
('news', 'startups', 'Startups', 'Startups', 6),
('news', 'e-commerce', 'E-commerce', 'E-commerce', 7),
('news', 'dev-tools', 'Ferramentas para devs', 'Developer tools', 8),
('news', 'seguranca', 'Segurança', 'Security', 9),
('project', 'e-commerce', 'E-commerce', 'E-commerce', 1),
('project', 'produto', 'Produto', 'Product', 2),
('project', 'institucional', 'Institucional', 'Institutional', 3),
('project', 'experimento', 'Experimento', 'Experiment', 4),
('project', 'estudo', 'Estudo', 'Study', 5);

-- Experiências (de src/data/experience.js) ----------------------------------
INSERT INTO experiences (locale, translation_group, company, role, start_date, end_date, mode, summary, tech, sort, published) VALUES
('pt', 'exp-fifa-friends', 'FIFA Friends (freelancer)', 'Desenvolvedor front-end e coordenador de TI', '2025', '', '',
 'Desenvolvi o site oficial do FIFA Friends, criando uma plataforma com catálogo dinâmico de produtos, painel administrativo, blog com Markdown, filtros dinâmicos e internacionalização em três idiomas. Estruturei toda a camada front-end com React e Firebase. O checkout é externo, via Lastlink; implementei a lógica de listagens, a organização de conteúdos e as automações internas. Como coordenador de TI, gerencio demandas técnicas e dou suporte remoto para instalação e configuração da plataforma pelos clientes.',
 'React, TypeScript, Sass, React Router DOM, i18next, Firebase', 10, 1),
('pt', 'exp-autoestima', 'Rede AutoEstima-se', 'Desenvolvedor front-end', '2024', '2026', '',
 'Desenvolvi interfaces responsivas com Next.js, TypeScript e SCSS, criando componentes React reutilizáveis e páginas otimizadas para performance. Integrei APIs externas com Axios, implementei formulários com React Hook Form e validação com Yup, e usei Framer Motion para animações.',
 'Next.js, React, TypeScript, Sass, Nest.js, JavaScript, Styled Components', 20, 1),
('pt', 'exp-benova', 'Benova', 'Desenvolvedor front-end', '2024', '2024', '',
 'Desenvolvi lojas nas plataformas VTEX IO e Wake, com interfaces responsivas em HTML, CSS, Sass, TypeScript e React. Integrei serviços via GraphQL e REST e usei Node.js em funcionalidades de backend. Trabalhei com Adobe XD na otimização de interfaces, com foco na experiência do usuário e na performance das lojas.',
 'VTEX IO, Wake, TypeScript, React, Sass, Node.js, GraphQL, REST, Adobe XD', 30, 1),
('pt', 'exp-m3', 'M3 Ecommerce (Cadastra)', 'Desenvolvedor front-end júnior III', '2022', '2023', '',
 'Desenvolvi lojas para o mercado latino-americano nas plataformas VTEX CMS e VTEX IO. Construí interfaces responsivas com HTML, CSS, Sass, React e TypeScript, com Styled Components na estilização e GraphQL no consumo de APIs, aplicando otimizações de performance nas lojas.',
 'VTEX CMS, VTEX IO, React, TypeScript, Sass, GraphQL, Styled Components', 40, 1),
('pt', 'exp-adf', 'ADF Soluções Digital', 'Fundador', '', '', '',
 'Rascunho: complete período, responsabilidades e entregas no painel.', '', 5, 0),
('en', 'exp-fifa-friends', 'FIFA Friends (freelance)', 'Front-end developer and IT coordinator', '2025', '', '',
 'I built the official FIFA Friends website: a platform with a dynamic product catalog, an admin panel, a Markdown blog, dynamic filters and internationalization in three languages. I structured the whole front-end layer with React and Firebase. Checkout is external, through Lastlink; I implemented the listing logic, content organization and internal automations. As IT coordinator, I manage technical requests and give remote support to customers installing and configuring the platform.',
 'React, TypeScript, Sass, React Router DOM, i18next, Firebase', 10, 1),
('en', 'exp-autoestima', 'Rede AutoEstima-se', 'Front-end developer', '2024', '2026', '',
 'I built responsive interfaces with Next.js, TypeScript and SCSS, creating reusable React components and performance-minded pages. I integrated external APIs with Axios, implemented forms with React Hook Form and Yup validation, and used Framer Motion for animation.',
 'Next.js, React, TypeScript, Sass, Nest.js, JavaScript, Styled Components', 20, 1),
('en', 'exp-benova', 'Benova', 'Front-end developer', '2024', '2024', '',
 'I built stores on VTEX IO and Wake, with responsive interfaces in HTML, CSS, Sass, TypeScript and React. I integrated services through GraphQL and REST and used Node.js for backend features. I worked with Adobe XD to refine interfaces, focusing on user experience and store performance.',
 'VTEX IO, Wake, TypeScript, React, Sass, Node.js, GraphQL, REST, Adobe XD', 30, 1),
('en', 'exp-m3', 'M3 Ecommerce (Cadastra)', 'Junior front-end developer III', '2022', '2023', '',
 'I built stores for the Latin American market on VTEX CMS and VTEX IO. I developed responsive interfaces with HTML, CSS, Sass, React and TypeScript, using Styled Components for styling and GraphQL for APIs, and applied performance optimizations to the stores.',
 'VTEX CMS, VTEX IO, React, TypeScript, Sass, GraphQL, Styled Components', 40, 1);

-- Marcos da trajetória --------------------------------------------------------
INSERT INTO milestones (locale, translation_group, year, title, body_md, sort, published) VALUES
('pt', 'ms-tecnico', '2015', 'Curso técnico em informática', 'Entre 2015 e 2017 fiz o técnico. O projeto que guardo dessa época é um sistema de cadastro em Pascal/Delphi: meus primeiros contatos com lógica de programação, formulários, relatórios e banco de dados.', 10, 1),
('pt', 'ms-fischer', '', 'Primeiro projeto em produção', 'Um site institucional para a Fischer Construções, em HTML, CSS, JavaScript e PHP. Continua no ar como registro de onde tudo começou.', 20, 1),
('pt', 'ms-m3', '2022', 'Primeiro emprego em e-commerce', 'Na M3 Ecommerce (Cadastra), desenvolvendo lojas VTEX para clientes da América Latina. Foi onde aprendi que front-end de loja é sobre conversão, não só sobre tela.', 30, 1),
('pt', 'ms-platforms', '2024', 'Mais plataformas, mais contexto', 'Wake e VTEX IO na Benova; Next.js e TypeScript na Rede AutoEstima-se.', 40, 1),
('pt', 'ms-fifa', '2025', 'Do componente ao produto inteiro', 'No FIFA Friends passei a responder pela camada front-end completa e pela coordenação de TI: catálogo, painel, blog, três idiomas e suporte a clientes.', 50, 1),
('pt', 'ms-adf', '', 'ADF Soluções Digital', 'Rascunho: conte quando e por que fundou a empresa.', 60, 0),
('en', 'ms-tecnico', '2015', 'Technical course in computing', 'From 2015 to 2017 I took a technical course in computing. The project I kept from that time is a registration system in Pascal/Delphi: my first contact with programming logic, forms, reports and databases.', 10, 1),
('en', 'ms-fischer', '', 'First project in production', 'An institutional website for Fischer Construções, in HTML, CSS, JavaScript and PHP. It is still online as a record of where it all started.', 20, 1),
('en', 'ms-m3', '2022', 'First e-commerce job', 'At M3 Ecommerce (Cadastra), building VTEX stores for Latin American clients. That is where I learned that storefront work is about conversion, not just screens.', 30, 1),
('en', 'ms-platforms', '2024', 'More platforms, more context', 'Wake and VTEX IO at Benova; Next.js and TypeScript at Rede AutoEstima-se.', 40, 1),
('en', 'ms-fifa', '2025', 'From component to whole product', 'At FIFA Friends I became responsible for the entire front-end layer and for IT coordination: catalog, admin panel, blog, three languages and customer support.', 50, 1);

-- Projetos e Lab: sem seed. Os textos estão em docs/PROJETOS-TEXTOS.md; publique pelo painel.

-- Agora -----------------------------------------------------------------------
INSERT INTO now_entries (locale, body_md, published, created_at) VALUES
('pt', '## Trabalho\n\n- Tocando a ADF Soluções Digital.\n- Seguindo com o FIFA Friends: front-end e coordenação de TI.\n- Reconstruindo este site como plataforma de conteúdo.\n\n## Explorando\n\n- IA aplicada ao desenvolvimento, no dia a dia e não só em demo.\n- Cloudflare Workers, D1 e R2 como infraestrutura de baixo custo.\n- Micro-SaaS e produtos digitais.', 1, '2026-12-08 12:00:00'),
('en', '## Work\n\n- Running ADF Soluções Digital.\n- Continuing with FIFA Friends: front-end and IT coordination.\n- Rebuilding this site as a content platform.\n\n## Exploring\n\n- AI applied to software development, day to day and not just in demos.\n- Cloudflare Workers, D1 and R2 as low-cost infrastructure.\n- Micro-SaaS and digital products.', 1, '2026-12-08 12:00:00');

-- Fontes RSS sugeridas (inativas: ative no painel as que quiser acompanhar)
INSERT INTO news_sources (name, url, category, active) VALUES
('React Blog', 'https://react.dev/rss.xml', 'react-next', 0),
('Next.js Blog', 'https://nextjs.org/feed.xml', 'react-next', 0),
('The Cloudflare Blog', 'https://blog.cloudflare.com/rss/', 'dev-tools', 0),
('The GitHub Blog', 'https://github.blog/feed/', 'dev-tools', 0),
('OpenAI News', 'https://openai.com/news/rss.xml', 'ia', 0),
('Hacker News (front page)', 'https://hnrss.org/frontpage', 'mercado', 0);

-- Primeiro artigo: rascunho para revisão (não publicado)
INSERT INTO posts (type, locale, translation_group, slug, title, excerpt, body_md, category, tags, status, reading_minutes) VALUES
('article', 'pt', 'post-rebuild', 'por-que-reconstrui-meu-site', 'Por que reconstruí meu site (rascunho)',
 'Rascunho para revisar: as decisões técnicas por trás da nova versão deste site.',
 'Este é um **rascunho** gerado junto com a nova versão do site. Revise, reescreva com a sua voz e publique quando fizer sentido.\n\n## O ponto de partida\n\nO repositório existe desde agosto de 2022. Começou com HTML, CSS e jQuery e depois virou um app React com Vite.\n\n## As decisões\n\n- Astro no lugar de uma SPA: páginas renderizadas no servidor, quase sem JavaScript no navegador.\n- Tudo em um Worker da Cloudflare, com D1 e R2.\n- Um painel próprio em vez de um CMS externo.\n\n```ts\nexport default {\n  fetch: handle,\n  async scheduled(_c, env, ctx) {\n    ctx.waitUntil(runScheduledCampaigns(env));\n  },\n};\n```\n\n## O que aprendi\n\nEscreva aqui.',
 'arquitetura', 'astro, cloudflare, portfólio', 'draft', 2);

-- Os textos acima usam "\n" literal por legibilidade; converte em quebras de linha reais.
UPDATE now_entries SET body_md = replace(body_md, '\n', char(10));
UPDATE posts SET body_md = replace(body_md, '\n', char(10));
