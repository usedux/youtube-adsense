import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ESTADO, estadoAleatorio, segredoAuth } from "@/lib/auth";
import { googleConfigurado, urlAutorizacao, urlCallback } from "@/lib/google";

// Início do login: manda para o Google com um "state" aleatório guardado em cookie (contra CSRF).
export async function GET(req: NextRequest) {
  if (!googleConfigurado() || !segredoAuth()) {
    return NextResponse.redirect(new URL("/admin/login?erro=config", req.url), 303);
  }
  const estado = estadoAleatorio();
  const res = NextResponse.redirect(urlAutorizacao(estado, urlCallback(req.nextUrl.origin)), 303);
  res.cookies.set(COOKIE_ESTADO, estado, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
