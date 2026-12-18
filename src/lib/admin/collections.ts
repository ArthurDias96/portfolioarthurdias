/**
 * Definição declarativa das coleções editáveis no painel. Cada coleção descreve
 * tabela, filtro fixo (ex.: posts do tipo "news"), campos do formulário e colunas da lista.
 * O editor genérico (/admin/c/[collection]/[id]) lê esta definição para montar o formulário,
 * validar e salvar — assim cada tipo de conteúdo não precisa de páginas próprias.
 */
import { INTERESTS } from "~/lib/newsletter";

export type FieldType =
  | "text" | "textarea" | "markdown" | "select" | "checkbox" | "number"
  | "datetime" | "list" | "slug" | "url" | "category" | "locale";

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: { value: string; label: string }[];
  help?: string;
  max?: number;
  /** Largura no grid do formulário */
  wide?: boolean;
  /** Para type=category: tipo da categoria */
  catType?: "article" | "news" | "project";
  /** Para slug: campo de origem */
  from?: string;
  group?: string;
}

export interface Collection {
  key: string;
  label: string;
  singular: string;
  table: "posts" | "projects" | "experiences" | "milestones" | "now_entries" | "categories" | "campaigns" | "news_sources";
  /** Condições fixas (também gravadas em novos registros) */
  fixed?: Record<string, string>;
  fields: Field[];
  columns: { name: string; label: string; kind?: "status" | "date" | "bool" | "locale" | "mono" }[];
  order: string;
  translatable?: boolean;
  /** Caminho público, para o link "ver no site" */
  publicPath?: (row: Record<string, any>) => string | null;
  /** Campo de status/publicação usado para filtros rápidos */
  publishField?: "status" | "published" | "active";
}

const LOCALE_FIELD: Field = { name: "locale", label: "Idioma", type: "locale", required: true };
const STATUS_POST: Field = {
  name: "status", label: "Status", type: "select", required: true,
  options: [{ value: "draft", label: "Rascunho" }, { value: "published", label: "Publicado" }],
  help: "Publicado com data futura = agendado.",
};
const SEO: Field[] = [
  { name: "seo_title", label: "Título SEO", type: "text", max: 120, group: "SEO", help: "Opcional. Padrão: título." },
  { name: "seo_description", label: "Descrição SEO", type: "textarea", max: 300, group: "SEO", help: "Opcional. Padrão: resumo." },
];

function postFields(type: "article" | "news"): Field[] {
  const base: Field[] = [
    { name: "title", label: "Título", type: "text", required: true, max: 200, wide: true },
    { name: "slug", label: "Slug", type: "slug", required: true, from: "title" },
    LOCALE_FIELD,
    STATUS_POST,
    { name: "published_at", label: "Data de publicação", type: "datetime", help: "Horário de Brasília. Vazio = agora, ao publicar." },
    { name: "category", label: "Categoria", type: "category", catType: type },
    { name: "tags", label: "Tags", type: "list", help: "Separadas por vírgula." },
    { name: "featured", label: "Destaque", type: "checkbox" },
    { name: "excerpt", label: "Resumo", type: "textarea", max: 400, wide: true },
    { name: "body_md", label: "Texto", type: "markdown", wide: true },
    { name: "cover_url", label: "Imagem de capa (URL)", type: "url", help: "Use a biblioteca de mídia para enviar arquivos." },
    { name: "cover_alt", label: "Texto alternativo da capa", type: "text", max: 200 },
  ];
  if (type === "news") {
    base.splice(8, 0,
      { name: "source_name", label: "Fonte", type: "text", required: true, max: 120, help: "Obrigatória em notícias." },
      { name: "source_url", label: "URL da fonte", type: "url", required: true },
    );
  }
  return [...base, ...SEO];
}

const PROJECT_STATUS = [
  { value: "live", label: "No ar" }, { value: "building", label: "Em construção" },
  { value: "concept", label: "Conceito" }, { value: "archived", label: "Arquivado" }, { value: "private", label: "Privado" },
];

function projectFields(kind: "case" | "lab"): Field[] {
  const f: Field[] = [
    { name: "title", label: "Título", type: "text", required: true, max: 160, wide: true },
    { name: "slug", label: "Slug", type: "slug", required: true, from: "title" },
    LOCALE_FIELD,
    { name: "published", label: "Publicado", type: "checkbox" },
    { name: "featured", label: "Destaque na home", type: "checkbox" },
    { name: "status", label: "Status do projeto", type: "select", required: true, options: PROJECT_STATUS },
    { name: "category", label: "Categoria", type: "category", catType: "project" },
    { name: "year", label: "Ano", type: "text", max: 9 },
    { name: "sort", label: "Ordem", type: "number", help: "Menor aparece primeiro." },
    { name: "stack", label: "Tecnologias", type: "list", wide: true },
    { name: "summary", label: "Resumo", type: "textarea", max: 400, wide: true },
    { name: "url_live", label: "URL no ar", type: "url" },
    { name: "url_repo", label: "Repositório", type: "url" },
    { name: "cover_url", label: "Capa (URL)", type: "url" },
    { name: "confidential", label: "Confidencial", type: "checkbox", help: "Esconde links e marca o projeto como sob NDA." },
    { name: "context_md", label: "Apresentação / contexto", type: "markdown", wide: true, group: "Estudo de caso" },
    { name: "problem_md", label: "Problema", type: "markdown", wide: true, group: "Estudo de caso" },
    { name: "solution_md", label: "Solução", type: "markdown", wide: true, group: "Estudo de caso" },
    { name: "architecture_md", label: "Arquitetura", type: "markdown", wide: true, group: "Estudo de caso" },
    { name: "role_md", label: "Minha participação", type: "markdown", wide: true, group: "Estudo de caso" },
    { name: "challenges_md", label: "Desafios", type: "markdown", wide: true, group: "Estudo de caso" },
    { name: "results_md", label: "Resultados", type: "markdown", wide: true, group: "Estudo de caso", help: "Só números reais e verificáveis." },
    { name: "gallery", label: "Galeria (URLs, uma por linha)", type: "textarea", wide: true },
  ];
  return kind === "lab" ? f.filter((x) => !["role_md", "challenges_md", "results_md", "confidential"].includes(x.name)) : f;
}

export const COLLECTIONS: Collection[] = [
  {
    key: "articles", label: "Artigos", singular: "artigo", table: "posts", fixed: { type: "article" },
    fields: postFields("article"), order: "COALESCE(published_at, updated_at) DESC", translatable: true, publishField: "status",
    columns: [{ name: "title", label: "Título" }, { name: "locale", label: "", kind: "locale" }, { name: "status", label: "Status", kind: "status" }, { name: "published_at", label: "Data", kind: "date" }],
    publicPath: (r) => `${r.locale === "en" ? "/en" : ""}/blog/${r.slug}`,
  },
  {
    key: "news", label: "Notícias", singular: "notícia", table: "posts", fixed: { type: "news" },
    fields: postFields("news"), order: "COALESCE(published_at, updated_at) DESC", translatable: true, publishField: "status",
    columns: [{ name: "title", label: "Título" }, { name: "locale", label: "", kind: "locale" }, { name: "source_name", label: "Fonte", kind: "mono" }, { name: "status", label: "Status", kind: "status" }, { name: "published_at", label: "Data", kind: "date" }],
    publicPath: (r) => `${r.locale === "en" ? "/en" : ""}/news/${r.slug}`,
  },
  {
    key: "projects", label: "Projetos", singular: "projeto", table: "projects", fixed: { kind: "case" },
    fields: projectFields("case"), order: "sort, year DESC", translatable: true, publishField: "published",
    columns: [{ name: "title", label: "Título" }, { name: "locale", label: "", kind: "locale" }, { name: "status", label: "Status", kind: "mono" }, { name: "year", label: "Ano", kind: "mono" }, { name: "published", label: "Publicado", kind: "bool" }],
    publicPath: (r) => `${r.locale === "en" ? "/en" : ""}/projects/${r.slug}`,
  },
  {
    key: "lab", label: "Lab", singular: "experimento", table: "projects", fixed: { kind: "lab" },
    fields: projectFields("lab"), order: "sort, year DESC", translatable: true, publishField: "published",
    columns: [{ name: "title", label: "Título" }, { name: "locale", label: "", kind: "locale" }, { name: "status", label: "Status", kind: "mono" }, { name: "published", label: "Publicado", kind: "bool" }],
    publicPath: (r) => `${r.locale === "en" ? "/en" : ""}/lab/${r.slug}`,
  },
  {
    key: "experiences", label: "Experiências", singular: "experiência", table: "experiences",
    fields: [
      { name: "company", label: "Empresa", type: "text", required: true, max: 120 },
      { name: "role", label: "Cargo", type: "text", required: true, max: 160 },
      LOCALE_FIELD,
      { name: "published", label: "Publicado", type: "checkbox" },
      { name: "start_date", label: "Início (AAAA-MM)", type: "text", required: true, max: 7, help: "Ex.: 2024-03" },
      { name: "end_date", label: "Fim (AAAA-MM)", type: "text", max: 7, help: "Vazio = atual." },
      { name: "mode", label: "Modelo", type: "select", options: [{ value: "", label: "—" }, { value: "remote", label: "Remoto" }, { value: "hybrid", label: "Híbrido" }, { value: "onsite", label: "Presencial" }] },
      { name: "location", label: "Local", type: "text", max: 120 },
      { name: "sort", label: "Ordem", type: "number" },
      { name: "tech", label: "Tecnologias", type: "list", wide: true },
      { name: "summary", label: "Resumo", type: "textarea", max: 600, wide: true },
      { name: "responsibilities_md", label: "Responsabilidades", type: "markdown", wide: true },
      { name: "deliveries_md", label: "Entregas", type: "markdown", wide: true },
      { name: "challenges_md", label: "Desafios", type: "markdown", wide: true },
      { name: "results_md", label: "Resultados", type: "markdown", wide: true, help: "Só resultados reais." },
    ],
    order: "sort, start_date DESC", translatable: true, publishField: "published",
    columns: [{ name: "company", label: "Empresa" }, { name: "role", label: "Cargo" }, { name: "locale", label: "", kind: "locale" }, { name: "start_date", label: "Início", kind: "mono" }, { name: "end_date", label: "Fim", kind: "mono" }, { name: "published", label: "Publicado", kind: "bool" }],
  },
  {
    key: "milestones", label: "Marcos (Sobre)", singular: "marco", table: "milestones",
    fields: [
      { name: "title", label: "Título", type: "text", required: true, max: 160, wide: true },
      { name: "year", label: "Ano", type: "text", max: 9, help: "Vazio se não souber." },
      LOCALE_FIELD,
      { name: "published", label: "Publicado", type: "checkbox" },
      { name: "sort", label: "Ordem", type: "number" },
      { name: "body_md", label: "Texto", type: "markdown", wide: true },
    ],
    order: "sort, year", translatable: true, publishField: "published",
    columns: [{ name: "year", label: "Ano", kind: "mono" }, { name: "title", label: "Título" }, { name: "locale", label: "", kind: "locale" }, { name: "published", label: "Publicado", kind: "bool" }],
  },
  {
    key: "now", label: "Agora (/now)", singular: "atualização", table: "now_entries",
    fields: [
      LOCALE_FIELD,
      { name: "published", label: "Publicado", type: "checkbox" },
      { name: "body_md", label: "Texto", type: "markdown", required: true, wide: true, help: "A entrada mais recente vira a página /now; as anteriores ficam no histórico." },
    ],
    order: "created_at DESC", publishField: "published",
    columns: [{ name: "created_at", label: "Criado", kind: "date" }, { name: "locale", label: "", kind: "locale" }, { name: "body_md", label: "Trecho" }, { name: "published", label: "Publicado", kind: "bool" }],
  },
  {
    key: "categories", label: "Categorias", singular: "categoria", table: "categories",
    fields: [
      { name: "type", label: "Usada em", type: "select", required: true, options: [{ value: "article", label: "Artigos" }, { value: "news", label: "Notícias" }, { value: "project", label: "Projetos" }] },
      { name: "name_pt", label: "Nome (PT)", type: "text", required: true, max: 60 },
      { name: "name_en", label: "Nome (EN)", type: "text", required: true, max: 60 },
      { name: "slug", label: "Slug", type: "slug", required: true, from: "name_pt" },
      { name: "sort", label: "Ordem", type: "number" },
    ],
    order: "type, sort, name_pt",
    columns: [{ name: "type", label: "Tipo", kind: "mono" }, { name: "name_pt", label: "PT" }, { name: "name_en", label: "EN" }, { name: "slug", label: "Slug", kind: "mono" }],
  },
  {
    key: "campaigns", label: "Campanhas", singular: "campanha", table: "campaigns",
    fields: [
      { name: "subject", label: "Assunto", type: "text", required: true, max: 160, wide: true },
      { name: "slug", label: "Slug (arquivo público)", type: "slug", required: true, from: "subject" },
      LOCALE_FIELD,
      { name: "preheader", label: "Pré-cabeçalho", type: "text", max: 160, help: "Texto curto que aparece após o assunto." },
      { name: "segment", label: "Segmento (interesses)", type: "list", help: `Vazio = todos os confirmados. Valores: ${INTERESTS.join(", ")}.` },
      { name: "is_public", label: "Publicar no arquivo após envio", type: "checkbox" },
      { name: "body_md", label: "Conteúdo", type: "markdown", required: true, wide: true },
    ],
    order: "COALESCE(sent_at, scheduled_at, updated_at) DESC",
    columns: [{ name: "subject", label: "Assunto" }, { name: "status", label: "Status", kind: "status" }, { name: "recipients", label: "Destinatários", kind: "mono" }, { name: "sent_at", label: "Enviada", kind: "date" }],
  },
  {
    key: "sources", label: "Fontes RSS", singular: "fonte", table: "news_sources",
    fields: [
      { name: "name", label: "Nome", type: "text", required: true, max: 80 },
      { name: "url", label: "URL do feed", type: "url", required: true },
      { name: "category", label: "Categoria", type: "category", catType: "news" },
      { name: "active", label: "Ativa (lida pelo cron a cada hora)", type: "checkbox" },
    ],
    order: "name", publishField: "active",
    columns: [{ name: "name", label: "Nome" }, { name: "url", label: "URL", kind: "mono" }, { name: "active", label: "Ativa", kind: "bool" }, { name: "last_fetched_at", label: "Última leitura", kind: "date" }],
  },
];

export const getCollection = (key: string) => COLLECTIONS.find((c) => c.key === key);
