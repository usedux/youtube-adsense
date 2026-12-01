import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_PAINEL, sessaoValida } from "@/lib/auth";

// Protege o painel interno e as APIs dele. A tela de login e a API de login ficam abertas.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const aberto = pathname === "/interno/login" || pathname === "/api/interno/login";
  if (aberto) return NextResponse.next();

  const ok = await sessaoValida(req.cookies.get(COOKIE_PAINEL)?.value);
  if (ok) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ erro: "Sessão expirada. Entre de novo no painel." }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = "/interno/login";
  url.search = "";
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/interno/:path*", "/api/interno/:path*"],
};
