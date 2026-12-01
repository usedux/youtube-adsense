/**
 * Esquema do banco. Idempotente: o app aplica sozinho na primeira consulta de cada instância,
 * e o script npm run db:migrate aplica o mesmo texto (db/schema.sql é uma cópia legível).
 */
export const SCHEMA = [
  `create table if not exists solicitacoes (
  id                   uuid primary key default gen_random_uuid(),
  protocolo            text not null unique,
  criado_em            timestamptz not null default now(),
  nome                 text not null,
  email                text not null,
  empresa              text not null,
  tipo                 text not null check (tipo in ('canais', 'network')),
  network              text,
  ref                  text,
  respostas            jsonb not null default '{}'::jsonb,
  afiliados            text,
  status               text not null default 'Aguardando convite',
  status_atualizado_em timestamptz
)`,
  `create index if not exists solicitacoes_criado_em_idx on solicitacoes (criado_em desc)`,
  `create table if not exists canais (
  id              bigserial primary key,
  solicitacao_id  uuid not null references solicitacoes (id) on delete cascade,
  channel_id      text,
  nome            text not null,
  handle          text,
  tipo            text,
  inscritos       bigint
)`,
  `create index if not exists canais_solicitacao_idx on canais (solicitacao_id)`,
  `create table if not exists testes (
  id              uuid primary key default gen_random_uuid(),
  criado_em       timestamptz not null default now(),
  solicitacao_id  uuid references solicitacoes (id) on delete set null,
  alvo            text not null,
  tipo            text not null,
  itens           jsonb not null,
  resultado       text not null check (resultado in ('Aprovado', 'Reprovado', 'Pendente')),
  nota            text
)`,
  `create index if not exists testes_criado_em_idx on testes (criado_em desc)`,
  `create table if not exists eventos (
  id              uuid primary key default gen_random_uuid(),
  criado_em       timestamptz not null default now(),
  solicitacao_id  uuid references solicitacoes (id) on delete cascade,
  tipo            text not null,
  descricao       text not null,
  autor           text
)`,
  `create index if not exists eventos_solicitacao_idx on eventos (solicitacao_id, criado_em desc)`,
  `create table if not exists admins (
  email           text primary key,
  criado_em       timestamptz not null default now(),
  convidado_por   text,
  ultimo_acesso   timestamptz
)`,
];
