import type { CanalEnviado, NovaSolicitacao, NovoTeste, EstadoItem } from "./types";
import { ITENS_TESTE, STATUS, type Status } from "./types";

type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: string };

const str = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function validarSolicitacao(body: unknown): Resultado<NovaSolicitacao> {
  if (!body || typeof body !== "object") return { ok: false, erro: "Envio vazio." };
  const b = body as Record<string, unknown>;
  const nome = str(b.nome, 160);
  const email = str(b.email, 200).toLowerCase();
  const empresa = str(b.empresa, 200);
  const tipo = b.tipo === "network" ? "network" : b.tipo === "canais" ? "canais" : null;
  if (nome.split(/\s+/).length < 2) return { ok: false, erro: "Informe o nome completo." };
  if (!EMAIL.test(email)) return { ok: false, erro: "E-mail inválido." };
  if (!empresa) return { ok: false, erro: "Informe a empresa ou o grupo." };
  if (!tipo) return { ok: false, erro: "Tipo inválido." };

  const canaisRaw = Array.isArray(b.canais) ? b.canais.slice(0, 30) : [];
  const canais: CanalEnviado[] = canaisRaw
    .map((c) => {
      const o = (c ?? {}) as Record<string, unknown>;
      const inscritos = typeof o.inscritos === "number" && Number.isFinite(o.inscritos) ? Math.round(o.inscritos) : null;
      return { channelId: str(o.channelId, 64) || null, nome: str(o.nome, 160), handle: str(o.handle, 120) || null, tipo: str(o.tipo, 20) || null, inscritos };
    })
    .filter((c) => c.nome);
  const network = str(b.network, 160) || null;
  if (tipo === "canais" && canais.length === 0) return { ok: false, erro: "Adicione pelo menos um canal." };
  if (tipo === "network" && !network) return { ok: false, erro: "Informe a network." };

  const r = (b.respostas ?? {}) as Record<string, unknown>;
  return {
    ok: true,
    valor: {
      nome,
      email,
      empresa,
      tipo,
      network: tipo === "network" ? network : null,
      ref: str(b.ref, 80) || null,
      respostas: {
        disponivel: str(r.disponivel, 80),
        regularidade: str(r.regularidade, 80),
        conteudoNovo: str(r.conteudoNovo, 500),
        eventoSazonal: str(r.eventoSazonal, 500),
      },
      afiliados: str(b.afiliados, 120) || null,
      canais: tipo === "canais" ? canais : [],
    },
  };
}

export function validarStatus(body: unknown): Resultado<{ id: string; status: Status }> {
  const b = (body ?? {}) as Record<string, unknown>;
  const id = str(b.id, 64);
  const status = str(b.status, 40) as Status;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { ok: false, erro: "Solicitação inválida." };
  if (!(STATUS as readonly string[]).includes(status)) return { ok: false, erro: "Status inválido." };
  return { ok: true, valor: { id, status } };
}

export function validarTeste(body: unknown): Resultado<NovoTeste> {
  const b = (body ?? {}) as Record<string, unknown>;
  const alvo = str(b.alvo, 200);
  if (!alvo) return { ok: false, erro: "Diga qual canal ou CMS foi testado." };
  const tipo = str(b.tipo, 60) || "Canal · Leitor";
  const raw = (b.itens ?? {}) as Record<string, unknown>;
  const itens = {} as NovoTeste["itens"];
  for (const i of ITENS_TESTE) {
    const v = raw[i.key];
    itens[i.key] = (v === "ok" || v === "falha" ? v : "pendente") as EstadoItem;
  }
  const sid = str(b.solicitacaoId, 64);
  return {
    ok: true,
    valor: { alvo, tipo, itens, nota: str(b.nota, 2000) || null, solicitacaoId: /^[0-9a-f-]{36}$/i.test(sid) ? sid : null },
  };
}
