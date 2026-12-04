import { NextResponse, type NextRequest } from "next/server";
import { cadastroDoToken } from "@/lib/conta/acesso";
import { LIMITE_ARQUIVO, TIPOS_ARQUIVO, docsDe } from "@/lib/conta/campos";
import { sincronizarDrive } from "@/lib/conta/sincronizar";
import { sessaoUpload } from "@/lib/drive";

/** Abre uma sessão de upload direto para a pasta do cadastro no Drive. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  let c = await cadastroDoToken((await params).token);
  if (!c) return NextResponse.json({ erro: "Link inválido." }, { status: 404 });
  if (c.status !== "Em preenchimento" && c.status !== "Pendências") return NextResponse.json({ erro: "Este cadastro já foi enviado para análise." }, { status: 409 });
  const b = ((await req.json().catch(() => null)) ?? {}) as { slot?: string; pessoaId?: string | null; nome?: string; mime?: string; tamanho?: number };
  const slot = docsDe(c.tipo).find((s) => s.id === b.slot);
  if (!slot) return NextResponse.json({ erro: "Documento inválido." }, { status: 422 });
  const mime = String(b.mime ?? "");
  if (!TIPOS_ARQUIVO.includes(mime) || (slot.imagem && mime === "application/pdf")) return NextResponse.json({ erro: slot.imagem ? "Envie JPG ou PNG." : "Envie PDF, JPG ou PNG." }, { status: 422 });
  const tamanho = Number(b.tamanho);
  if (!Number.isFinite(tamanho) || tamanho <= 0 || tamanho > LIMITE_ARQUIVO) return NextResponse.json({ erro: "Arquivo de até 20 MB." }, { status: 422 });
  if (slot.porPessoa && !c.dados.socios.some((s) => s.id === b.pessoaId)) return NextResponse.json({ erro: "Escolha de quem é o documento." }, { status: 422 });
  if (c.documentos.length >= 60) return NextResponse.json({ erro: "Limite de arquivos atingido." }, { status: 422 });

  c = await sincronizarDrive(c);
  if (!c.driveFolderId) return NextResponse.json({ erro: "O envio de arquivos ainda não está disponível. Salve os dados e tente mais tarde." }, { status: 503 });
  const origem = req.headers.get("origin") ?? req.nextUrl.origin;
  const nome = `${slot.titulo}${b.pessoaId ? ` · ${b.pessoaId.slice(0, 6)}` : ""} · ${String(b.nome ?? "arquivo").replace(/[\\/:*?"<>|]/g, "_").slice(0, 120)}`;
  try {
    const url = await sessaoUpload({ parent: c.driveFolderId, nome, mime, tamanho, origem });
    return NextResponse.json({ url });
  } catch (e) {
    console.error("Falha ao abrir upload no Drive", e);
    return NextResponse.json({ erro: "Não foi possível preparar o envio. Tente de novo." }, { status: 502 });
  }
}
