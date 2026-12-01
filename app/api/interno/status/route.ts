import { NextResponse, type NextRequest } from "next/server";
import { mudarStatus } from "@/lib/acoes";
import { usuarioDe } from "@/lib/sessao";
import { validarStatus } from "@/lib/validate";

export async function POST(req: NextRequest) {
  const autor = await usuarioDe(req);
  if (!autor) return NextResponse.json({ erro: "Sem acesso ao admin." }, { status: 401 });
  const v = validarStatus(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ erro: v.erro }, { status: 422 });
  const ok = await mudarStatus(v.valor.id, v.valor.status, autor);
  if (!ok) return NextResponse.json({ erro: "Envio não encontrado." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
