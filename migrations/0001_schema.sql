-- Schema do banco D1 (Cloudflare). Conteúdo traduzível usa `locale` + `translation_group`:
-- versões PT e EN de um mesmo conteúdo compartilham o mesmo translation_group.

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,          -- JSON
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Artigos do blog (type = 'article') e notícias (type = 'news')
CREATE TABLE posts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('article', 'news')),
  locale TEXT NOT NULL DEFAULT 'pt',
  translation_group TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  body_md TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL DEFAULT '',
  toc TEXT NOT NULL DEFAULT '[]',          -- JSON [{depth, id, text}]
  reading_minutes INTEGER NOT NULL DEFAULT 1,
  cover_url TEXT NOT NULL DEFAULT '',
  cover_alt TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',       -- slug de categories
  tags TEXT NOT NULL DEFAULT '',           -- separadas por vírgula
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at TEXT,                       -- futuro = agendado
  featured INTEGER NOT NULL DEFAULT 0,
  source_name TEXT NOT NULL DEFAULT '',    -- notícias: fonte original
  source_url TEXT NOT NULL DEFAULT '',
  seo_title TEXT NOT NULL DEFAULT '',
  seo_description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (type, locale, slug)
);
CREATE INDEX idx_posts_list ON posts (type, locale, status, published_at DESC);
CREATE INDEX idx_posts_group ON posts (translation_group);

-- Projetos (kind = 'case') e itens do Arthur Lab (kind = 'lab')
CREATE TABLE projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL DEFAULT 'case' CHECK (kind IN ('case', 'lab')),
  locale TEXT NOT NULL DEFAULT 'pt',
  translation_group TEXT NOT NULL,
  slug TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  context_md TEXT NOT NULL DEFAULT '',     -- apresentação
  problem_md TEXT NOT NULL DEFAULT '',
  solution_md TEXT NOT NULL DEFAULT '',
  architecture_md TEXT NOT NULL DEFAULT '',
  role_md TEXT NOT NULL DEFAULT '',        -- minha participação
  challenges_md TEXT NOT NULL DEFAULT '',
  results_md TEXT NOT NULL DEFAULT '',
  stack TEXT NOT NULL DEFAULT '',          -- separadas por vírgula
  category TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'live' CHECK (status IN ('live', 'building', 'concept', 'archived', 'private')),
  year TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  gallery TEXT NOT NULL DEFAULT '',        -- uma URL por linha
  url_live TEXT NOT NULL DEFAULT '',
  url_repo TEXT NOT NULL DEFAULT '',
  confidential INTEGER NOT NULL DEFAULT 0, -- cliente sob NDA: esconde nomes/links sensíveis
  featured INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 100,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (kind, locale, slug)
);

CREATE TABLE experiences (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  locale TEXT NOT NULL DEFAULT 'pt',
  translation_group TEXT NOT NULL,
  company TEXT NOT NULL,
  role TEXT NOT NULL,
  start_date TEXT NOT NULL DEFAULT '',     -- AAAA ou AAAA-MM
  end_date TEXT NOT NULL DEFAULT '',       -- vazio = atual
  mode TEXT NOT NULL DEFAULT '' CHECK (mode IN ('', 'remote', 'hybrid', 'onsite')),
  location TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  responsibilities_md TEXT NOT NULL DEFAULT '',
  deliveries_md TEXT NOT NULL DEFAULT '',
  challenges_md TEXT NOT NULL DEFAULT '',
  results_md TEXT NOT NULL DEFAULT '',
  tech TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 100,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Marcos da trajetória (página Sobre)
CREATE TABLE milestones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  locale TEXT NOT NULL DEFAULT 'pt',
  translation_group TEXT NOT NULL,
  year TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  body_md TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 100,
  published INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Página /now: cada atualização fica registrada (histórico)
CREATE TABLE now_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  locale TEXT NOT NULL DEFAULT 'pt',
  body_md TEXT NOT NULL DEFAULT '',
  published INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL CHECK (type IN ('article', 'news', 'project')),
  slug TEXT NOT NULL,
  name_pt TEXT NOT NULL,
  name_en TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 100,
  UNIQUE (type, slug)
);

-- Newsletter ----------------------------------------------------------------
CREATE TABLE subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL DEFAULT '',
  locale TEXT NOT NULL DEFAULT 'pt',
  interests TEXT NOT NULL DEFAULT '',      -- separadas por vírgula
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'unsubscribed')),
  confirm_token TEXT,
  unsub_token TEXT NOT NULL,
  consent_text TEXT NOT NULL DEFAULT '',   -- texto exato aceito (LGPD)
  consent_at TEXT,
  consent_ip_hash TEXT NOT NULL DEFAULT '',
  confirmed_at TEXT,
  unsubscribed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_subscribers_status ON subscribers (status);
CREATE UNIQUE INDEX idx_subscribers_confirm ON subscribers (confirm_token);
CREATE UNIQUE INDEX idx_subscribers_unsub ON subscribers (unsub_token);

CREATE TABLE campaigns (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  subject TEXT NOT NULL,
  preheader TEXT NOT NULL DEFAULT '',
  body_md TEXT NOT NULL DEFAULT '',
  body_html TEXT NOT NULL DEFAULT '',
  locale TEXT NOT NULL DEFAULT 'pt',
  segment TEXT NOT NULL DEFAULT '',        -- interesses; vazio = todos
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'scheduled', 'sending', 'sent', 'failed')),
  scheduled_at TEXT,
  sent_at TEXT,
  recipients INTEGER NOT NULL DEFAULT 0,
  is_public INTEGER NOT NULL DEFAULT 1,    -- aparece no arquivo público de edições
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  campaign_id INTEGER NOT NULL REFERENCES campaigns (id) ON DELETE CASCADE,
  subscriber_id INTEGER REFERENCES subscribers (id) ON DELETE SET NULL,
  resend_id TEXT,
  status TEXT NOT NULL DEFAULT 'queued',   -- queued | sent | delivered | bounced | complained | failed
  opened INTEGER NOT NULL DEFAULT 0,
  clicked INTEGER NOT NULL DEFAULT 0,
  error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE (campaign_id, subscriber_id)
);
CREATE INDEX idx_deliveries_resend ON deliveries (resend_id);

-- Contato -------------------------------------------------------------------
CREATE TABLE messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Mídia (arquivos ficam no R2; aqui só o índice)
CREATE TABLE media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  mime TEXT NOT NULL,
  size INTEGER NOT NULL,
  alt TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Tech News: fontes RSS e caixa de entrada para curadoria ---------------------
CREATE TABLE news_sources (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT '',
  active INTEGER NOT NULL DEFAULT 0,
  last_fetched_at TEXT,
  last_error TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE news_inbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  source_id INTEGER REFERENCES news_sources (id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  url TEXT NOT NULL UNIQUE,
  snippet TEXT NOT NULL DEFAULT '',
  published_at TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'drafted', 'dismissed')),
  post_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_inbox_status ON news_inbox (status, created_at DESC);

-- Limite de requisições (login, newsletter, contato)
CREATE TABLE rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  window_start INTEGER NOT NULL
);
