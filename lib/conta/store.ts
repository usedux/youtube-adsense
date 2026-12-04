import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import type { TipoCadastro } from "./campos";
import type { DadosCadastro, Documento } from "./valida";

/**
 * Cadastros de abertura de conta. O Drive do vault@ é o repositório que o time consulta
 * (README + documentos por CNPJ/CPF); o banco guarda o estado para a pessoa poder voltar e
 * continuar, e o vínculo com a pasta do Drive.
 */
import { STATUS_CONTA, type StatusConta } from "./status";
export { STATUS_CONTA, type StatusConta };

export type Cadastro = {
  id: string;
  tipo: TipoCadastro;
  documento: string; // só dígitos
  email: string;
  nomeContato: string | null;
  criadoEm: string;
  atualizadoEm: string;
  status: StatusConta;
  dados: DadosCadastro;
  documentos: Documento[];
  driveFolderId: string | null;
  driveReadmeId: string | null;
  driveJsonId: string | null;
};

const SCHEMA_CONTA = [
  `create table if not exists config (
  chave          text primary key,
  valor          text not null,
  atualizado_em  timestamptz not null default now()
)`,
  `create table if not exists cadastros_conta (
  id              uuid primary key default gen_random_uuid(),
  tipo            text not null check (tipo in ('pj', 'pf')),
  documento       text not null,
  email           text not null,
  nome_contato    text,
  token_hash      text not null unique,
  criado_em       timestamptz not null default now(),
  atualizado_em   timestamptz not null default now(),
  status          text not null default 'Em preenchimento',
  dados           jsonb not null default '{"secoes":{},"socios":[]}'::jsonb,
  documentos      jsonb not null default '[]'::jsonb,
  drive_folder_id text,
  drive_readme_id text,
  drive_json_id   text,
  unique (documento, email)
)`,
];

export interface ContaStore {
  getConfig(chave: string): Promise<string | null>;
  setConfig(chave: string, valor: string | null): Promise<void>;
  criar(c: { tipo: TipoCadastro; documento: string; email: string; nomeContato: string | null; tokenHash: string }): Promise<Cadastro>;
  porDocumento(documento: string, email: string): Promise<Cadastro | null>;
  porToken(tokenHash: string): Promise<Cadastro | null>;
  porId(id: string): Promise<Cadastro | null>;
  listar(): Promise<Cadastro[]>;
  trocarToken(id: string, tokenHash: string): Promise<void>;
  salvar(id: string, campos: Partial<Pick<Cadastro, "dados" | "documentos" | "status" | "driveFolderId" | "driveReadmeId" | "driveJsonId" | "nomeContato">>): Promise<Cadastro>;
}

function deLinha(r: Record<string, unknown>): Cadastro {
  return {
    id: String(r.id),
    tipo: r.tipo as TipoCadastro,
    documento: String(r.documento),
    email: String(r.email),
    nomeContato: (r.nome_contato as string) ?? null,
    criadoEm: new Date(r.criado_em as string).toISOString(),
    atualizadoEm: new Date(r.atualizado_em as string).toISOString(),
    status: r.status as StatusConta,
    dados: (r.dados as DadosCadastro) ?? { secoes: {}, socios: [] },
    documentos: (r.documentos as Documento[]) ?? [],
    driveFolderId: (r.drive_folder_id as string) ?? null,
    driveReadmeId: (r.drive_readme_id as string) ?? null,
    driveJsonId: (r.drive_json_id as string) ?? null,
  };
}

class PgConta implements ContaStore {
  private pronto: Promise<void> | null = null;
  constructor(private db: NeonQueryFunction<false, false>) {}
  private async q(text: string, params: unknown[] = []) {
    if (!this.pronto) {
      this.pronto = (async () => { for (const s of SCHEMA_CONTA) await this.db.query(s); })().catch((e) => { this.pronto = null; throw e; });
    }
    await this.pronto;
    return (await this.db.query(text, params)) as Record<string, unknown>[];
  }
  async getConfig(chave: string) {
    const r = await this.q(`select valor from config where chave = $1`, [chave]);
    return r[0] ? String(r[0].valor) : null;
  }
  async setConfig(chave: string, valor: string | null) {
    if (valor == null) await this.q(`delete from config where chave = $1`, [chave]);
    else await this.q(`insert into config (chave, valor) values ($1, $2) on conflict (chave) do update set valor = excluded.valor, atualizado_em = now()`, [chave, valor]);
  }
  async criar(c: { tipo: TipoCadastro; documento: string; email: string; nomeContato: string | null; tokenHash: string }) {
    const r = await this.q(`insert into cadastros_conta (tipo, documento, email, nome_contato, token_hash) values ($1,$2,$3,$4,$5) returning *`, [c.tipo, c.documento, c.email, c.nomeContato, c.tokenHash]);
    return deLinha(r[0]);
  }
  async porDocumento(documento: string, email: string) {
    const r = await this.q(`select * from cadastros_conta where documento = $1 and email = $2`, [documento, email]);
    return r[0] ? deLinha(r[0]) : null;
  }
  async porToken(tokenHash: string) {
    const r = await this.q(`select * from cadastros_conta where token_hash = $1`, [tokenHash]);
    return r[0] ? deLinha(r[0]) : null;
  }
  async porId(id: string) {
    const r = await this.q(`select * from cadastros_conta where id = $1`, [id]);
    return r[0] ? deLinha(r[0]) : null;
  }
  async listar() {
    return (await this.q(`select * from cadastros_conta order by atualizado_em desc limit 500`)).map(deLinha);
  }
  async trocarToken(id: string, tokenHash: string) {
    await this.q(`update cadastros_conta set token_hash = $2 where id = $1`, [id, tokenHash]);
  }
  async salvar(id: string, c: Partial<Pick<Cadastro, "dados" | "documentos" | "status" | "driveFolderId" | "driveReadmeId" | "driveJsonId" | "nomeContato">>) {
    const r = await this.q(
      `update cadastros_conta set
        dados = coalesce($2::jsonb, dados), documentos = coalesce($3::jsonb, documentos), status = coalesce($4, status),
        drive_folder_id = coalesce($5, drive_folder_id), drive_readme_id = coalesce($6, drive_readme_id), drive_json_id = coalesce($7, drive_json_id),
        nome_contato = coalesce($8, nome_contato), atualizado_em = now()
       where id = $1 returning *`,
      [id, c.dados ? JSON.stringify(c.dados) : null, c.documentos ? JSON.stringify(c.documentos) : null, c.status ?? null, c.driveFolderId ?? null, c.driveReadmeId ?? null, c.driveJsonId ?? null, c.nomeContato ?? null],
    );
    return deLinha(r[0]);
  }
}

/* memória, só para desenvolvimento */
const g = globalThis as unknown as { __antiConta?: { config: Map<string, string>; cad: (Cadastro & { tokenHash: string })[] } };
class MemConta implements ContaStore {
  private get m() { return (g.__antiConta ??= { config: new Map<string, string>(), cad: [] as (Cadastro & { tokenHash: string })[] }); }
  async getConfig(k: string) { return this.m.config.get(k) ?? null; }
  async setConfig(k: string, v: string | null) { if (v == null) this.m.config.delete(k); else this.m.config.set(k, v); }
  async criar(c: { tipo: TipoCadastro; documento: string; email: string; nomeContato: string | null; tokenHash: string }) {
    const agora = new Date().toISOString();
    const n = { id: crypto.randomUUID(), ...c, criadoEm: agora, atualizadoEm: agora, status: "Em preenchimento" as StatusConta, dados: { secoes: {}, socios: [] }, documentos: [], driveFolderId: null, driveReadmeId: null, driveJsonId: null };
    this.m.cad.unshift(n);
    return n;
  }
  async porDocumento(d: string, e: string) { return this.m.cad.find((x) => x.documento === d && x.email === e) ?? null; }
  async porToken(h: string) { return this.m.cad.find((x) => x.tokenHash === h) ?? null; }
  async porId(id: string) { return this.m.cad.find((x) => x.id === id) ?? null; }
  async listar() { return [...this.m.cad]; }
  async trocarToken(id: string, h: string) { const c = this.m.cad.find((x) => x.id === id); if (c) c.tokenHash = h; }
  async salvar(id: string, c: Partial<Cadastro>) {
    const x = this.m.cad.find((y) => y.id === id)!;
    for (const [k, v] of Object.entries(c)) if (v != null) (x as Record<string, unknown>)[k] = v;
    x.atualizadoEm = new Date().toISOString();
    return x;
  }
}

let cache: ContaStore | null = null;
export function contaStore(): ContaStore {
  if (cache) return cache;
  const url = process.env.DATABASE_URL;
  if (!url && process.env.VERCEL_ENV === "production") throw new Error("DATABASE_URL não configurada em produção.");
  cache = url ? new PgConta(neon(url)) : new MemConta();
  return cache;
}
