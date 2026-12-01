import { dominiosPermitidos } from "./auth";

/**
 * Login com Google (OpenID Connect, fluxo de código). Só o servidor fala com o Google,
 * então o id_token chega direto do endpoint de token, por TLS, e pode ser lido sem
 * validar a assinatura (OIDC Core, 3.1.3.7). Mesmo assim conferimos iss, aud, exp,
 * e-mail verificado e o domínio do Workspace (hd).
 */
export function googleConfigurado() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function urlCallback(origem: string) {
  return `${process.env.ADMIN_URL?.replace(/\/$/, "") || origem}/api/auth/google/callback`;
}

export function urlAutorizacao(estado: string, redirectUri: string) {
  const dominios = dominiosPermitidos();
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID ?? "",
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: estado,
    prompt: "select_account",
  });
  // Sugere ao Google mostrar só contas do domínio (não é garantia: conferimos no callback).
  if (dominios.length === 1) p.set("hd", dominios[0]);
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

type Claims = { iss?: string; aud?: string; exp?: number; email?: string; email_verified?: boolean; hd?: string; name?: string };

export async function trocarCodigo(code: string, redirectUri: string): Promise<{ ok: true; email: string; nome: string } | { ok: false; erro: string }> {
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
    cache: "no-store",
  });
  if (!r.ok) return { ok: false, erro: "google" };
  const { id_token } = (await r.json()) as { id_token?: string };
  if (!id_token) return { ok: false, erro: "google" };

  let c: Claims;
  try {
    const parte = id_token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    c = JSON.parse(Buffer.from(parte, "base64").toString("utf8")) as Claims;
  } catch {
    return { ok: false, erro: "google" };
  }
  const issOk = c.iss === "https://accounts.google.com" || c.iss === "accounts.google.com";
  if (!issOk || c.aud !== process.env.GOOGLE_CLIENT_ID || !c.exp || c.exp * 1000 < Date.now()) return { ok: false, erro: "google" };
  const email = (c.email ?? "").toLowerCase();
  const dominio = email.split("@")[1] ?? "";
  if (!c.email_verified || !dominiosPermitidos().includes(dominio) || (c.hd ?? "").toLowerCase() !== dominio) {
    return { ok: false, erro: "dominio" };
  }
  return { ok: true, email, nome: c.name ?? email };
}
