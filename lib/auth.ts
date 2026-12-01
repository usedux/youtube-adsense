/**
 * Sessão da área /admin: login com Google, liberado só para contas do domínio da DUX.
 * Cookie assinado com HMAC-SHA256 (Web Crypto, roda no Edge e no Node).
 * Formato: "<email-base64url>.<expira-em-ms>.<assinatura-base64url>".
 */
export const COOKIE_ADMIN = "anti_admin";
export const COOKIE_ESTADO = "anti_oauth_estado";
const DURACAO_MS = 1000 * 60 * 60 * 12; // 12 horas

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function deB64url(s: string): string {
  const b = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(b, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

async function assinar(valor: string, segredo: string) {
  const chave = await crypto.subtle.importKey("raw", enc.encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(new Uint8Array(await crypto.subtle.sign("HMAC", chave, enc.encode(valor))));
}

export function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

/** Segredo que assina os cookies. AUTH_SECRET; PAINEL_SEGREDO segue aceito por compatibilidade. */
export function segredoAuth(): string | null {
  const s = process.env.AUTH_SECRET || process.env.PAINEL_SEGREDO;
  return s && s.length >= 16 ? s : null;
}

/** Domínios do Google Workspace que podem entrar (separados por vírgula). Padrão: wearedux.com. */
export function dominiosPermitidos(): string[] {
  return (process.env.ADMIN_DOMINIOS || "wearedux.com")
    .split(",")
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean);
}

export function emailPermitido(email: string): boolean {
  const dom = email.toLowerCase().split("@")[1] ?? "";
  return dominiosPermitidos().includes(dom);
}

export async function criarSessao(email: string): Promise<{ valor: string; maxAge: number } | null> {
  const segredo = segredoAuth();
  if (!segredo) return null;
  const corpo = `${b64url(enc.encode(email.toLowerCase()))}.${Date.now() + DURACAO_MS}`;
  return { valor: `${corpo}.${await assinar(corpo, segredo)}`, maxAge: DURACAO_MS / 1000 };
}

/** Devolve o e-mail da sessão, ou null se o cookie for inválido, vencido ou de fora do domínio. */
export async function lerSessao(cookie: string | undefined | null): Promise<string | null> {
  const segredo = segredoAuth();
  if (!segredo || !cookie) return null;
  const partes = cookie.split(".");
  if (partes.length !== 3) return null;
  const [em, exp, sig] = partes;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return null;
  if (!iguais(sig, await assinar(`${em}.${exp}`, segredo))) return null;
  let email: string;
  try {
    email = deB64url(em);
  } catch {
    return null;
  }
  return emailPermitido(email) ? email : null;
}

export function estadoAleatorio(): string {
  return b64url(crypto.getRandomValues(new Uint8Array(24)));
}
