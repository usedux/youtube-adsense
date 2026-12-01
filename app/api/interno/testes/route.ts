import { NextResponse, type NextRequest } from "next/server";
import { getStore } from "@/lib/store";
import { validarTeste } from "@/lib/validate";

export async function POST(req: NextRequest) {
  const v = validarTeste(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ erro: v.erro }, { status: 422 });
  const store = getStore();
  const teste = await store.criarTeste(v.valor);
  // Um teste conclusivo atualiza o status da solicitação ligada a ele.
  if (v.valor.solicitacaoId && teste.resultado !== "Pendente") {
    await store.definirStatus(v.valor.solicitacaoId, teste.resultado === "Aprovado" ? "Acesso confirmado" : "Sem acesso");
  }
  return NextResponse.json({ teste }, { status: 201 });
}
