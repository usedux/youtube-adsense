import { after, NextResponse, type NextRequest } from "next/server";
import { aoReceberEnvio } from "@/lib/acoes";
import { getStore } from "@/lib/store";
import { validarSolicitacao } from "@/lib/validate";

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ erro: "Envio inválido." }, { status: 400 });
  }
  // Campo-isca contra robôs: humanos não veem nem preenchem.
  if (body && typeof body === "object" && (body as Record<string, unknown>).site) {
    return NextResponse.json({ protocolo: "AV-OK" });
  }
  const v = validarSolicitacao(body);
  if (!v.ok) return NextResponse.json({ erro: v.erro }, { status: 422 });
  try {
    const { id, protocolo } = await getStore().criarSolicitacao(v.valor);
    // Histórico e aviso por e-mail rodam depois da resposta, sem atrasar o criador.
    after(() => aoReceberEnvio(id).catch((e) => console.error("Falha no pós-envio", e)));
    return NextResponse.json({ protocolo }, { status: 201 });
  } catch (e) {
    console.error("Falha ao salvar solicitação", e);
    return NextResponse.json({ erro: "Não conseguimos salvar agora. Tente de novo em instantes." }, { status: 500 });
  }
}
