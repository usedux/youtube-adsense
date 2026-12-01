import { NextResponse, type NextRequest } from "next/server";
import { getStore } from "@/lib/store";
import { validarStatus } from "@/lib/validate";

export async function POST(req: NextRequest) {
  const v = validarStatus(await req.json().catch(() => null));
  if (!v.ok) return NextResponse.json({ erro: v.erro }, { status: 422 });
  await getStore().definirStatus(v.valor.id, v.valor.status);
  return NextResponse.json({ ok: true });
}
