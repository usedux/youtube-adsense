import { NextResponse, type NextRequest } from "next/server";
import { usuarioDe } from "@/lib/sessao";
import { getStore } from "@/lib/store";
import { STATUS, type Status } from "@/lib/types";

/**
 * Cadastro manual na listagem do /admin, sem passar pelo formulário: para networks e canais
 * que deram acesso ao vault@ por fora. Não dispara aviso por e-mail.
 */
const str = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

export async function POST(req: NextRequest) {
  const b = ((await req.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const tipo = b.tipo === "canais" ? "canais" : "network";
  const alvo = str(b.alvo, 160);
  const status = str(b.status, 40) as Status;
  if (!alvo) return NextResponse.json({ erro: tipo === "network" ? "Informe a network." : "Informe o canal." }, { status: 422 });
  if (!(STATUS as readonly string[]).includes(status)) return NextResponse.json({ erro: "Status inválido." }, { status: 422 });
  const email = str(b.email, 200).toLowerCase();
  if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ erro: "E-mail inválido." }, { status: 422 });

  const autor = await usuarioDe(req);
  const store = getStore();
  const { id, protocolo } = await store.criarSolicitacao({
    nome: str(b.contato, 160) || "Cadastro manual",
    email,
    empresa: str(b.empresa, 200) || alvo,
    tipo,
    network: tipo === "network" ? alvo : null,
    ref: "manual",
    respostas: {},
    afiliados: str(b.afiliados, 120) || null,
    canais: tipo === "canais" ? [{ nome: alvo }] : [],
  });
  await store.definirStatus(id, status);
  const nota = str(b.nota, 500);
  await store.criarEvento({ solicitacaoId: id, tipo: "novo_envio", descricao: `Cadastrado manualmente no admin, sem formulário. Status: ${status}${nota ? `. ${nota}` : ""}`, autor });
  return NextResponse.json({ id, protocolo }, { status: 201 });
}
