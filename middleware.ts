import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ADMIN, lerSessao } from "@/lib/auth";

/**
 * 1. Subdomínios: no host do tutorial (HOST_TUTORIAL), a raiz mostra só o passo a passo.
 *    No host do formulário (HOST_FORMULARIO), a raiz é o fluxo completo, como antes.
 *    No host da abertura de conta (HOST_CONTA), a raiz é o portal de cadastro (/cnpj-forms-account).
 * 2. Área /admin e APIs internas: só com sessão do login Google (conta DUX).
 */
const hosts = (v?: string) => (v ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const host = (req.headers.get("host") ?? "").toLowerCase().split(":")[0];
  const noTutorial = hosts(process.env.HOST_TUTORIAL).includes(host);
  const naConta = hosts(process.env.HOST_CONTA).includes(host);

  // Host da abertura de conta: só o portal de cadastro e as APIs dele.
  if (naConta) {
    if (pathname === "/") return NextResponse.rewrite(new URL("/cnpj-forms-account", req.url));
    if (pathname.startsWith("/c/")) return NextResponse.rewrite(new URL(`/cnpj-forms-account${pathname}`, req.url));
    if (pathname.startsWith("/api/conta/") || pathname.startsWith("/cnpj-forms-account") || /\.(png|svg|ico|txt)$/.test(pathname)) return NextResponse.next();
    return new NextResponse("Não encontrado", { status: 404 });
  }

  // Host do tutorial: só o passo a passo. Formulário e admin ficam nos outros endereços.
  if (noTutorial) {
    if (pathname === "/") return NextResponse.rewrite(new URL("/tutorial", req.url));
    if (pathname === "/tutorial") return NextResponse.redirect(new URL("/", req.url));
    if (pathname.startsWith("/admin") || pathname.startsWith("/interno") || pathname.startsWith("/api/")) {
      return new NextResponse("Não encontrado", { status: 404 });
    }
    return NextResponse.next();
  }

  const protegido =
    (pathname.startsWith("/admin") && pathname !== "/admin/login") ||
    (pathname.startsWith("/api/interno/") && pathname !== "/api/interno/login" && pathname !== "/api/interno/logout") ||
    pathname.startsWith("/api/drive/");
  if (!protegido) return NextResponse.next();

  const usuario = await lerSessao(req.cookies.get(COOKIE_ADMIN)?.value);
  if (usuario) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ erro: "Sessão expirada. Entre de novo com o Google." }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/admin/login", req.url));
}

export const config = {
  // Tudo, menos arquivos estáticos do Next e da pasta public.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|anti-logo.svg).*)"],
};
