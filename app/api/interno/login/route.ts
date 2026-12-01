import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_PAINEL, criarSessao, senhaConfere } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const form = await req.formData().catch(() => null);
  const senha = String(form?.get("senha") ?? "");
  const url = req.nextUrl.clone();
  url.search = "";
  if (!senhaConfere(senha)) {
    url.pathname = "/interno/login";
    url.searchParams.set("erro", "1");
    return NextResponse.redirect(url, 303);
  }
  const sessao = await criarSessao();
  if (!sessao) {
    url.pathname = "/interno/login";
    url.searchParams.set("erro", "config");
    return NextResponse.redirect(url, 303);
  }
  url.pathname = "/interno";
  const res = NextResponse.redirect(url, 303);
  res.cookies.set(COOKIE_PAINEL, sessao.valor, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: sessao.maxAge,
  });
  return res;
}
