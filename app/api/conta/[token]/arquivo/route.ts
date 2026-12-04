import { NextResponse, type NextRequest } from "next/server";
import { cadastroDoToken } from "@/lib/conta/acesso";
import { sincronizarDrive } from "@/lib/conta/sincronizar";
import { contaStore } from "@/lib/conta/store";
import { progresso } from "@/lib/conta/valida";
import { excluirArquivo } from "@/lib/drive";

/** Remove um arquivo enviado por engano (antes de enviar para análise). */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const c = await cadastroDoToken((await params).token);
  if (!c) return NextResponse.json({ erro: "Link inválido." }, { status: 404 });
  if (c.status !== "Em preenchimento" && c.status !== "Pendências") return NextResponse.json({ erro: "Este cadastro já foi enviado para análise." }, { status: 409 });
  const id = req.nextUrl.searchParams.get("id");
  const doc = c.documentos.find((d) => d.id === id);
  if (!doc) return NextResponse.json({ erro: "Arquivo não encontrado." }, { status: 404 });
  await excluirArquivo(doc.fileId).catch(() => {});
  let salvo = await contaStore().salvar(c.id, { documentos: c.documentos.filter((d) => d.id !== id) });
  salvo = await sincronizarDrive(salvo);
  return NextResponse.json({ documentos: salvo.documentos.map(({ fileId: _f, ...d }) => d), progresso: progresso(salvo.tipo, salvo.dados, salvo.documentos) });
}
