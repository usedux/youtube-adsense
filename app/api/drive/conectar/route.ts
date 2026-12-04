import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ESTADO, estadoAleatorio } from "@/lib/auth";
import { CONTA_DRIVE, ESCOPO_DRIVE } from "@/lib/drive";
import { googleConfigurado } from "@/lib/google";
import { usuarioDe } from "@/lib/sessao";

/** Liga o Drive do vault@: abre o Google pedindo acesso só aos arquivos criados pelo app. */
export async function GET(req: NextRequest) {
  if (!(await usuarioDe(req))) return NextResponse.redirect(new URL("/admin/login", req.url));
  if (!googleConfigurado()) return NextResponse.redirect(new URL("/admin/conta?drive=config", req.url));
  const estado = estadoAleatorio();
  const base = process.env.ADMIN_URL?.replace(/\/$/, "") || req.nextUrl.origin;
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: `${base}/api/drive/callback`,
    response_type: "code",
    scope: `openid email ${ESCOPO_DRIVE}`,
    access_type: "offline",
    prompt: "consent select_account",
    login_hint: CONTA_DRIVE,
    state: estado,
  });
  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${p}`, 303);
  res.cookies.set(COOKIE_ESTADO, estado, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 600 });
  return res;
}
