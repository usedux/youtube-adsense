import { NextResponse, type NextRequest } from "next/server";
import { sincronizarDrive } from "@/lib/conta/sincronizar";
import { STATUS_CONTA, contaStore, type StatusConta } from "@/lib/conta/store";
import { compartilhar, pastaRaiz } from "@/lib/drive";
import { usuarioDe } from "@/lib/sessao";

/** Admin: muda o status de um cadastro, reabre para a pessoa corrigir, ou compartilha a pasta raiz. */
export async function POST(req: NextRequest) {
  const autor = await usuarioDe(req);
  if (!autor) return NextResponse.json({ erro: "Sem acesso ao admin." }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as { acao?: string; id?: string; status?: string; email?: string };
  if (b.acao === "compartilhar") {
    const email = String(b.email ?? "").trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return NextResponse.json({ erro: "E-mail inválido." }, { status: 422 });
    try {
      await compartilhar(await pastaRaiz(), email, "writer");
    } catch {
      return NextResponse.json({ erro: "Não foi possível compartilhar. O Drive está conectado?" }, { status: 502 });
    }
    return NextResponse.json({ ok: true });
  }
  const status = String(b.status ?? "") as StatusConta;
  if (!STATUS_CONTA.includes(status)) return NextResponse.json({ erro: "Status inválido." }, { status: 422 });
  const c = await contaStore().porId(String(b.id ?? ""));
  if (!c) return NextResponse.json({ erro: "Cadastro não encontrado." }, { status: 404 });
  await sincronizarDrive(await contaStore().salvar(c.id, { status }));
  return NextResponse.json({ ok: true });
}
