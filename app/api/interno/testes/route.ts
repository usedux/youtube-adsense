import { NextResponse, type NextRequest } from "next/server";
import { mudarStatus } from "@/lib/acoes";
import { usuarioDe } from "@/lib/sessao";
import { getStore } from "@/lib/store";
import { validarTeste } from "@/lib/validate";

export async function POST(req: NextRequest) {
  const autor = await usuarioDe(req);
  if (!autor) return NextResponse.json({ erro: "Sem acesso ao admin." }, { status: 401 });
  const v = validarTeste(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ erro: v.erro }, { status: 422 });
  const store = getStore();
  const teste = await store.criarTeste({ ...v.valor, nota: [v.valor.nota, autor ? `por ${autor}` : null].filter(Boolean).join(" · ") || null });
  if (v.valor.solicitacaoId) {
    await store.criarEvento({ solicitacaoId: v.valor.solicitacaoId, tipo: "teste", descricao: `Teste de acesso: ${teste.resultado} (${teste.alvo})`, autor });
    // Um teste conclusivo atualiza o status do envio (e o "Acesso confirmado" dispara o aviso por e-mail).
    if (teste.resultado !== "Pendente") {
      await mudarStatus(v.valor.solicitacaoId, teste.resultado === "Aprovado" ? "Acesso confirmado" : "Sem acesso", autor, "teste de acesso");
    }
  }
  return NextResponse.json({ teste }, { status: 201 });
}

export async function DELETE(req: NextRequest) {
  const autor = await usuarioDe(req);
  if (!autor) return NextResponse.json({ erro: "Sem acesso ao admin." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ erro: "Teste inválido." }, { status: 422 });
  const ok = await getStore().excluirTeste(id);
  if (!ok) return NextResponse.json({ erro: "Teste não encontrado." }, { status: 404 });
  console.info(`Teste ${id} excluído por ${autor}`);
  return NextResponse.json({ ok: true });
}
