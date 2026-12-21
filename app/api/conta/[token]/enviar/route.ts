import { NextResponse, type NextRequest } from "next/server";
import { cadastroDoToken } from "@/lib/conta/acesso";
import { sincronizarDrive } from "@/lib/conta/sincronizar";
import { contaStore } from "@/lib/conta/store";
import { formatarDocumento, progresso } from "@/lib/conta/valida";
import { linkPasta } from "@/lib/drive";
import { avisarCadastroEnviado } from "@/lib/notificar";
import { avisarSlack, linkAdmin } from "@/lib/slack";

/** Envia para análise. Precisa estar completo; parcial fica salvo, mas não segue. */
export async function POST(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const c = await cadastroDoToken((await params).token);
  if (!c) return NextResponse.json({ erro: "Link inválido." }, { status: 404 });
  if (c.status !== "Em preenchimento" && c.status !== "Pendências") return NextResponse.json({ erro: "Este cadastro já foi enviado." }, { status: 409 });
  const p = progresso(c.tipo, c.dados, c.documentos);
  if (p.pct < 100) return NextResponse.json({ erro: "Ainda falta preencher alguns itens.", progresso: p }, { status: 422 });
  let salvo = await contaStore().salvar(c.id, { status: "Enviado para análise" });
  salvo = await sincronizarDrive(salvo);
  const nome = String(c.tipo === "pj" ? c.dados.secoes.empresa?.razaoSocial ?? "" : c.dados.secoes.pessoais?.nome ?? "");
  const doc = formatarDocumento(c.tipo, c.documento);
  const pasta = salvo.driveFolderId ? linkPasta(salvo.driveFolderId) : null;
  await Promise.all([
    avisarCadastroEnviado(doc, nome, p.pct, pasta),
    avisarSlack({
      titulo: "📨 Cadastro de abertura de conta enviado para análise",
      campos: [["Empresa", nome || "—"], ["CNPJ", doc], ["Contato", c.email], ["Documentos", `${c.documentos.length} arquivo(s)`], ["Pasta no Drive", pasta ?? "Drive não conectado"]],
      link: linkAdmin("/admin/conta"),
    }),
  ]);
  return NextResponse.json({ ok: true, status: salvo.status });
}
