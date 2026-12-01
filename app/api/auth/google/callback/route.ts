import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ADMIN, COOKIE_ESTADO, criarSessao, iguais } from "@/lib/auth";
import { trocarCodigo, urlCallback } from "@/lib/google";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const falha = (erro: string) => {
    const res = NextResponse.redirect(new URL(`/admin/login?erro=${erro}`, origin), 303);
    res.cookies.delete(COOKIE_ESTADO);
    return res;
  };

  const estado = searchParams.get("state") ?? "";
  const guardado = req.cookies.get(COOKIE_ESTADO)?.value ?? "";
  if (!estado || !guardado || !iguais(estado, guardado)) return falha("estado");
  const code = searchParams.get("code");
  if (!code) return falha(searchParams.get("error") === "access_denied" ? "cancelado" : "google");

  const r = await trocarCodigo(code, urlCallback(origin));
  if (!r.ok) {
    if (r.erro === "dominio") console.warn("Login recusado: conta fora do domínio permitido");
    return falha(r.erro);
  }
  const sessao = await criarSessao(r.email);
  if (!sessao) return falha("config");

  const res = NextResponse.redirect(new URL("/admin", origin), 303);
  res.cookies.delete(COOKIE_ESTADO);
  res.cookies.set(COOKIE_ADMIN, sessao.valor, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: sessao.maxAge });
  return res;
}
