import { NextResponse, type NextRequest } from "next/server";
import { donos } from "@/lib/admins";
import { emailPermitido, dominiosPermitidos } from "@/lib/auth";
import { enviarConviteAdmin } from "@/lib/notificar";
import { usuarioDe } from "@/lib/sessao";
import { getStore } from "@/lib/store";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** Convida alguém para o /admin e manda o e-mail de convite. */
export async function POST(req: NextRequest) {
  const autor = await usuarioDe(req);
  if (!autor) return NextResponse.json({ erro: "Sem acesso ao admin." }, { status: 401 });
  const b = ((await req.json().catch(() => null)) ?? {}) as { email?: unknown };
  const email = (typeof b.email === "string" ? b.email : "").trim().toLowerCase();
  if (!EMAIL.test(email)) return NextResponse.json({ erro: "E-mail inválido." }, { status: 422 });
  if (!emailPermitido(email)) {
    return NextResponse.json({ erro: `Só dá para convidar contas ${dominiosPermitidos().map((d) => "@" + d).join(", ")}: o login com Google é restrito ao Workspace da DUX.` }, { status: 422 });
  }
  if (donos().includes(email)) return NextResponse.json({ erro: "Essa pessoa já é dona do admin." }, { status: 409 });
  const novo = await getStore().convidarAdmin(email, autor);
  if (!novo) return NextResponse.json({ erro: "Essa pessoa já tem acesso." }, { status: 409 });
  const enviado = await enviarConviteAdmin(email, autor);
  return NextResponse.json({ ok: true, emailEnviado: enviado }, { status: 201 });
}

/** Remove o acesso de alguém (vale na hora, mesmo com sessão aberta). */
export async function DELETE(req: NextRequest) {
  const autor = await usuarioDe(req);
  if (!autor) return NextResponse.json({ erro: "Sem acesso ao admin." }, { status: 401 });
  const email = (req.nextUrl.searchParams.get("email") ?? "").trim().toLowerCase();
  if (donos().includes(email)) return NextResponse.json({ erro: "Donos não podem ser removidos aqui (ADMIN_EMAILS na Vercel)." }, { status: 422 });
  if (email === autor) return NextResponse.json({ erro: "Você não pode remover o seu próprio acesso." }, { status: 422 });
  const ok = await getStore().removerAdmin(email);
  if (!ok) return NextResponse.json({ erro: "Essa pessoa não está na equipe." }, { status: 404 });
  console.info(`Acesso de ${email} removido por ${autor}`);
  return NextResponse.json({ ok: true });
}
