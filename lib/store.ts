import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { SCHEMA } from "./schema";
import type {
  Admin,
  Evento,
  NovaSolicitacao,
  NovoEvento,
  NovoTeste,
  Solicitacao,
  Status,
  Teste,
} from "./types";
import { resultadoDe } from "./types";

/**
 * Camada de dados. Com DATABASE_URL usa o Postgres (Neon); sem ela, um banco em memória
 * para desenvolvimento local (perde tudo ao reiniciar e não funciona em produção).
 */
export interface Store {
  readonly kind: "postgres" | "memoria";
  criarSolicitacao(s: NovaSolicitacao): Promise<{ id: string; protocolo: string }>;
  listarSolicitacoes(limit?: number): Promise<Solicitacao[]>;
  definirStatus(id: string, status: Status): Promise<void>;
  criarTeste(t: NovoTeste): Promise<Teste>;
  listarTestes(limit?: number): Promise<Teste[]>;
  obterSolicitacao(id: string): Promise<Solicitacao | null>;
  criarEvento(e: NovoEvento): Promise<void>;
  listarEventos(limit?: number): Promise<Evento[]>;
  excluirSolicitacao(id: string): Promise<boolean>;
  excluirTeste(id: string): Promise<boolean>;
  /** Convidados no banco (os donos de ADMIN_EMAILS entram à parte, em lib/admins.ts). */
  listarAdmins(): Promise<Omit<Admin, "dono">[]>;
  convidarAdmin(email: string, por: string | null): Promise<boolean>;
  removerAdmin(email: string): Promise<boolean>;
  registrarAcessoAdmin(email: string): Promise<void>;
}

function novoProtocolo(): string {
  // Data no fuso de São Paulo, para o protocolo bater com o dia em que o cliente enviou.
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "2-digit", month: "2-digit", day: "2-digit" }).format(new Date());
  const rnd = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `AV-${p.replace(/-/g, "")}-${rnd}`;
}

/* ---------------- Postgres ---------------- */
class PgStore implements Store {
  readonly kind = "postgres" as const;
  private pronto: Promise<void> | null = null;
  constructor(private db: NeonQueryFunction<false, false>) {}

  /** Aplica o esquema (idempotente) uma vez por instância, antes da primeira consulta. */
  private garantirEsquema() {
    if (!this.pronto) {
      this.pronto = (async () => {
        for (const stmt of SCHEMA) await this.db.query(stmt);
      })().catch((e) => {
        this.pronto = null;
        throw e;
      });
    }
    return this.pronto;
  }

  private sql = {
    query: async (text: string, params?: unknown[]) => {
      await this.garantirEsquema();
      return this.db.query(text, params);
    },
  };

  async criarSolicitacao(s: NovaSolicitacao) {
    const protocolo = novoProtocolo();
    const rows = (await this.sql.query(
      `insert into solicitacoes (protocolo, nome, email, empresa, tipo, network, ref, respostas, afiliados)
       values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9) returning id`,
      [protocolo, s.nome, s.email, s.empresa, s.tipo, s.network ?? null, s.ref ?? null, JSON.stringify(s.respostas ?? {}), s.afiliados ?? null],
    )) as { id: string }[];
    const id = rows[0].id;
    for (const c of s.canais) {
      await this.sql.query(
        `insert into canais (solicitacao_id, channel_id, nome, handle, tipo, inscritos) values ($1,$2,$3,$4,$5,$6)`,
        [id, c.channelId ?? null, c.nome, c.handle ?? null, c.tipo ?? null, c.inscritos ?? null],
      );
    }
    return { id, protocolo };
  }

  private async selecionar(onde: string, params: unknown[]) {
    const rows = (await this.sql.query(
      `select s.*, coalesce(json_agg(json_build_object(
          'channelId', c.channel_id, 'nome', c.nome, 'handle', c.handle, 'tipo', c.tipo, 'inscritos', c.inscritos
        ) order by c.id) filter (where c.id is not null), '[]') as canais
       from solicitacoes s left join canais c on c.solicitacao_id = s.id
       ${onde}`,
      params,
    )) as Record<string, unknown>[];
    return rows.map((r): Solicitacao => ({
      id: String(r.id),
      protocolo: String(r.protocolo),
      criadoEm: new Date(r.criado_em as string).toISOString(),
      nome: String(r.nome),
      email: String(r.email),
      empresa: String(r.empresa),
      tipo: r.tipo as Solicitacao["tipo"],
      network: (r.network as string) ?? null,
      ref: (r.ref as string) ?? null,
      respostas: (r.respostas as Solicitacao["respostas"]) ?? {},
      afiliados: (r.afiliados as string) ?? null,
      canais: (r.canais as Solicitacao["canais"]) ?? [],
      status: r.status as Status,
      statusAtualizadoEm: r.status_atualizado_em ? new Date(r.status_atualizado_em as string).toISOString() : null,
    }));
  }

  listarSolicitacoes(limit = 200) {
    return this.selecionar(`group by s.id order by s.criado_em desc limit $1`, [limit]);
  }

  async obterSolicitacao(id: string) {
    return (await this.selecionar(`where s.id = $1 group by s.id`, [id]))[0] ?? null;
  }

  async criarEvento(e: NovoEvento) {
    await this.sql.query(`insert into eventos (solicitacao_id, tipo, descricao, autor) values ($1,$2,$3,$4)`, [e.solicitacaoId ?? null, e.tipo, e.descricao, e.autor ?? null]);
  }

  async listarEventos(limit = 500) {
    const rows = (await this.sql.query(`select * from eventos order by criado_em desc limit $1`, [limit])) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      criadoEm: new Date(r.criado_em as string).toISOString(),
      solicitacaoId: (r.solicitacao_id as string) ?? null,
      tipo: r.tipo as Evento["tipo"],
      descricao: String(r.descricao),
      autor: (r.autor as string) ?? null,
    }));
  }

  async excluirSolicitacao(id: string) {
    const r = (await this.sql.query(`delete from solicitacoes where id = $1 returning id`, [id])) as unknown[];
    return r.length > 0;
  }

  async excluirTeste(id: string) {
    const r = (await this.sql.query(`delete from testes where id = $1 returning id`, [id])) as unknown[];
    return r.length > 0;
  }

  async listarAdmins() {
    const rows = (await this.sql.query(`select * from admins order by criado_em`)) as Record<string, unknown>[];
    return rows.map((r) => ({
      email: String(r.email),
      criadoEm: r.criado_em ? new Date(r.criado_em as string).toISOString() : null,
      convidadoPor: (r.convidado_por as string) ?? null,
      ultimoAcesso: r.ultimo_acesso ? new Date(r.ultimo_acesso as string).toISOString() : null,
    }));
  }

  async convidarAdmin(email: string, por: string | null) {
    const r = (await this.sql.query(`insert into admins (email, convidado_por) values ($1, $2) on conflict (email) do nothing returning email`, [email, por])) as unknown[];
    return r.length > 0;
  }

  async removerAdmin(email: string) {
    const r = (await this.sql.query(`delete from admins where email = $1 returning email`, [email])) as unknown[];
    return r.length > 0;
  }

  async registrarAcessoAdmin(email: string) {
    await this.sql.query(
      `insert into admins (email, ultimo_acesso) values ($1, now()) on conflict (email) do update set ultimo_acesso = now()`,
      [email],
    );
  }

  async definirStatus(id: string, status: Status) {
    await this.sql.query(`update solicitacoes set status = $2, status_atualizado_em = now() where id = $1`, [id, status]);
  }

  async criarTeste(t: NovoTeste) {
    const resultado = resultadoDe(t.itens);
    const rows = (await this.sql.query(
      `insert into testes (solicitacao_id, alvo, tipo, itens, resultado, nota)
       values ($1,$2,$3,$4::jsonb,$5,$6) returning id, criado_em`,
      [t.solicitacaoId ?? null, t.alvo, t.tipo, JSON.stringify(t.itens), resultado, t.nota ?? null],
    )) as { id: string; criado_em: string }[];
    return { ...t, id: rows[0].id, criadoEm: new Date(rows[0].criado_em).toISOString(), resultado };
  }

  async listarTestes(limit = 200) {
    const rows = (await this.sql.query(
      `select * from testes order by criado_em desc limit $1`,
      [limit],
    )) as Record<string, unknown>[];
    return rows.map((r) => ({
      id: String(r.id),
      criadoEm: new Date(r.criado_em as string).toISOString(),
      solicitacaoId: (r.solicitacao_id as string) ?? null,
      alvo: String(r.alvo),
      tipo: String(r.tipo),
      itens: r.itens as Teste["itens"],
      resultado: r.resultado as Teste["resultado"],
      nota: (r.nota as string) ?? null,
    }));
  }
}

/* ---------------- Memória (só desenvolvimento) ---------------- */
type Mem = { solicitacoes: Solicitacao[]; testes: Teste[]; eventos: Evento[]; admins: Omit<Admin, "dono">[] };
const g = globalThis as unknown as { __antiMem?: Mem };

class MemStore implements Store {
  readonly kind = "memoria" as const;
  private get m(): Mem {
    if (!g.__antiMem) g.__antiMem = { solicitacoes: [], testes: [], eventos: [], admins: [] };
    return g.__antiMem;
  }
  async criarSolicitacao(s: NovaSolicitacao) {
    const id = crypto.randomUUID();
    const protocolo = novoProtocolo();
    this.m.solicitacoes.unshift({ ...s, id, protocolo, criadoEm: new Date().toISOString(), status: "Aguardando convite", statusAtualizadoEm: null });
    return { id, protocolo };
  }
  async listarSolicitacoes(limit = 200) {
    return this.m.solicitacoes.slice(0, limit);
  }
  async definirStatus(id: string, status: Status) {
    const s = this.m.solicitacoes.find((x) => x.id === id);
    if (s) {
      s.status = status;
      s.statusAtualizadoEm = new Date().toISOString();
    }
  }
  async criarTeste(t: NovoTeste) {
    const teste: Teste = { ...t, id: crypto.randomUUID(), criadoEm: new Date().toISOString(), resultado: resultadoDe(t.itens) };
    this.m.testes.unshift(teste);
    return teste;
  }
  async listarTestes(limit = 200) {
    return this.m.testes.slice(0, limit);
  }
  async obterSolicitacao(id: string) {
    return this.m.solicitacoes.find((x) => x.id === id) ?? null;
  }
  async criarEvento(e: NovoEvento) {
    this.m.eventos.unshift({ ...e, id: crypto.randomUUID(), criadoEm: new Date().toISOString() });
  }
  async listarEventos(limit = 500) {
    return this.m.eventos.slice(0, limit);
  }
  async excluirSolicitacao(id: string) {
    const n = this.m.solicitacoes.length;
    this.m.solicitacoes = this.m.solicitacoes.filter((x) => x.id !== id);
    this.m.eventos = this.m.eventos.filter((e) => e.solicitacaoId !== id);
    this.m.testes.forEach((t) => { if (t.solicitacaoId === id) t.solicitacaoId = null; });
    return this.m.solicitacoes.length < n;
  }
  async excluirTeste(id: string) {
    const n = this.m.testes.length;
    this.m.testes = this.m.testes.filter((x) => x.id !== id);
    return this.m.testes.length < n;
  }
  async listarAdmins() {
    return [...this.m.admins];
  }
  async convidarAdmin(email: string, por: string | null) {
    if (this.m.admins.some((a) => a.email === email)) return false;
    this.m.admins.push({ email, criadoEm: new Date().toISOString(), convidadoPor: por, ultimoAcesso: null });
    return true;
  }
  async removerAdmin(email: string) {
    const n = this.m.admins.length;
    this.m.admins = this.m.admins.filter((a) => a.email !== email);
    return this.m.admins.length < n;
  }
  async registrarAcessoAdmin(email: string) {
    const a = this.m.admins.find((x) => x.email === email);
    if (a) a.ultimoAcesso = new Date().toISOString();
    else this.m.admins.push({ email, criadoEm: new Date().toISOString(), convidadoPor: null, ultimoAcesso: new Date().toISOString() });
  }
}

let cached: Store | null = null;
export function getStore(): Store {
  if (cached) return cached;
  const url = process.env.DATABASE_URL;
  if (url) {
    cached = new PgStore(neon(url));
  } else {
    if (process.env.VERCEL_ENV === "production") {
      throw new Error("DATABASE_URL não configurada em produção.");
    }
    cached = new MemStore();
  }
  return cached;
}
