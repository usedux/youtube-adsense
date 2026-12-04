import { NextResponse, type NextRequest } from "next/server";
import { cadastroDoToken } from "@/lib/conta/acesso";
import { LIMITE_ARQUIVO, docsDe } from "@/lib/conta/campos";
import { sincronizarDrive } from "@/lib/conta/sincronizar";
import { contaStore } from "@/lib/conta/store";
import { progresso } from "@/lib/conta/valida";
import { excluirArquivo, metadados } from "@/lib/drive";

/** Registra o arquivo enviado, depois de conferir no Drive que ele está mesmo na pasta do cadastro. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const c = await cadastroDoToken((await params).token);
  if (!c || !c.driveFolderId) return NextResponse.json({ erro: "Link inválido." }, { status: 404 });
  const b = ((await req.json().catch(() => null)) ?? {}) as { slot?: string; pessoaId?: string | null; nome?: string; fileId?: string };
  const slot = docsDe(c.tipo).find((s) => s.id === b.slot);
  if (!slot || !/^[\w-]{10,100}$/.test(String(b.fileId))) return NextResponse.json({ erro: "Envio inválido." }, { status: 422 });
  const m = await metadados(String(b.fileId)).catch(() => null);
  if (!m || !m.parents?.includes(c.driveFolderId)) return NextResponse.json({ erro: "Arquivo não encontrado." }, { status: 404 });
  const tamanho = Number(m.size ?? 0);
  if (tamanho > LIMITE_ARQUIVO) {
    await excluirArquivo(m.id);
    return NextResponse.json({ erro: "Arquivo de até 20 MB." }, { status: 422 });
  }
  const pessoaId = slot.porPessoa && c.dados.socios.some((s) => s.id === b.pessoaId) ? String(b.pessoaId) : null;
  const doc = { id: crypto.randomUUID(), slot: slot.id, pessoaId, nome: String(b.nome ?? m.name).slice(0, 160), fileId: m.id, mime: m.mimeType, tamanho, enviadoEm: new Date().toISOString() };
  let salvo = await contaStore().salvar(c.id, { documentos: [...c.documentos.filter((d) => d.fileId !== m.id), doc] });
  salvo = await sincronizarDrive(salvo);
  return NextResponse.json({ documentos: salvo.documentos.map(({ fileId: _f, ...d }) => d), progresso: progresso(salvo.tipo, salvo.dados, salvo.documentos) });
}
