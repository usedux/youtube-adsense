import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ESTADO, iguais } from "@/lib/auth";
import { CONTA_DRIVE, conferirPasta, salvarConexao } from "@/lib/drive";
import { usuarioDe } from "@/lib/sessao";

export async function GET(req: NextRequest) {
  const { searchParams, origin } = req.nextUrl;
  const volta = (q: string) => {
    const res = NextResponse.redirect(new URL(`/admin/conta?drive=${q}`, origin), 303);
    res.cookies.delete(COOKIE_ESTADO);
    return res;
  };
  const admin = await usuarioDe(req);
  if (!admin) return NextResponse.redirect(new URL("/admin/login", origin));
  const estado = searchParams.get("state") ?? "";
  const guardado = req.cookies.get(COOKIE_ESTADO)?.value ?? "";
  if (!estado || !iguais(estado, guardado)) return volta("estado");
  const code = searchParams.get("code");
  if (!code) return volta("cancelado");

  const base = process.env.ADMIN_URL?.replace(/\/$/, "") || origin;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: process.env.GOOGLE_CLIENT_ID ?? "", client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "", redirect_uri: `${base}/api/drive/callback`, grant_type: "authorization_code" }),
    cache: "no-store",
  });
  if (!r.ok) return volta("google");
  const d = (await r.json()) as { refresh_token?: string; id_token?: string; scope?: string };
  let email = "";
  try {
    email = String(JSON.parse(Buffer.from((d.id_token ?? "").split(".")[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString("utf8")).email ?? "").toLowerCase();
  } catch {
    return volta("google");
  }
  if (email !== CONTA_DRIVE) return volta("conta");
  if (!d.refresh_token || !/auth\/drive(\s|$)/.test(d.scope ?? "")) return volta("escopo");
  await salvarConexao(d.refresh_token);
  try {
    const p = await conferirPasta();
    if (!p.podeEscrever) return volta("semescrita");
  } catch (e) {
    console.error("Falha ao abrir a pasta dos clientes", e);
    return volta("pasta");
  }
  return volta("ok");
}
