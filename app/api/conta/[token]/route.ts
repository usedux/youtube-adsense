import { NextResponse, type NextRequest } from "next/server";
import { cadastroDoToken } from "@/lib/conta/acesso";
import { sincronizarDrive } from "@/lib/conta/sincronizar";
import { contaStore } from "@/lib/conta/store";
import { progresso, sanitizar } from "@/lib/conta/valida";
import { driveConectado } from "@/lib/drive";

type Ctx = { params: Promise<{ token: string }> };

function publico(c: NonNullable<Awaited<ReturnType<typeof cadastroDoToken>>>) {
  return { tipo: c.tipo, documento: c.documento, status: c.status, dados: c.dados, documentos: c.documentos.map(({ fileId: _f, ...d }) => d), progresso: progresso(c.tipo, c.dados, c.documentos), atualizadoEm: c.atualizadoEm };
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  const c = await cadastroDoToken((await params).token);
  if (!c) return NextResponse.json({ erro: "Link inválido ou substituído por um mais novo." }, { status: 404 });
  return NextResponse.json({ ...publico(c), uploads: await driveConectado() });
}

/** Salva o que já foi preenchido (parcial). Campos inválidos voltam em `erros` e não são gravados. */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const c = await cadastroDoToken((await params).token);
  if (!c) return NextResponse.json({ erro: "Link inválido ou substituído por um mais novo." }, { status: 404 });
  if (c.status !== "Em preenchimento" && c.status !== "Pendências") return NextResponse.json({ erro: "Este cadastro já foi enviado para análise." }, { status: 409 });
  const { dados, erros } = sanitizar(c.tipo, await req.json().catch(() => null));
  // O documento do cadastro não muda.
  if (c.tipo === "pj") dados.secoes.empresa = { ...dados.secoes.empresa, cnpj: c.dados.secoes.empresa?.cnpj ?? "" };
  else dados.secoes.pessoais = { ...dados.secoes.pessoais, cpf: c.dados.secoes.pessoais?.cpf ?? "" };
  const nome = String(c.tipo === "pj" ? dados.secoes.empresa?.razaoSocial ?? "" : dados.secoes.pessoais?.nome ?? "") || undefined;
  let salvo = await contaStore().salvar(c.id, { dados, nomeContato: c.nomeContato ?? nome });
  salvo = await sincronizarDrive(salvo);
  return NextResponse.json({ ...publico(salvo), erros });
}
