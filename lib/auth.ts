/**
 * Sessão do painel interno: cookie assinado com HMAC-SHA256 (Web Crypto, roda no Edge e no Node).
 * Formato do cookie: "<expira-em-ms>.<assinatura-base64url>".
 */
export const COOKIE_PAINEL = "anti_painel";
const DURACAO_MS = 1000 * 60 * 60 * 12; // 12 horas

function b64url(buf: ArrayBuffer): string {
  let s = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function chave(segredo: string) {
  return crypto.subtle.importKey("raw", new TextEncoder().encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

async function assinar(valor: string, segredo: string) {
  const sig = await crypto.subtle.sign("HMAC", await chave(segredo), new TextEncoder().encode(valor));
  return b64url(sig);
}

function iguais(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function segredoPainel(): string | null {
  const s = process.env.PAINEL_SEGREDO;
  return s && s.length >= 16 ? s : null;
}

export async function criarSessao(): Promise<{ valor: string; maxAge: number } | null> {
  const segredo = segredoPainel();
  if (!segredo) return null;
  const exp = String(Date.now() + DURACAO_MS);
  return { valor: `${exp}.${await assinar(exp, segredo)}`, maxAge: DURACAO_MS / 1000 };
}

export async function sessaoValida(cookie: string | undefined | null): Promise<boolean> {
  const segredo = segredoPainel();
  if (!segredo || !cookie) return false;
  const [exp, sig] = cookie.split(".");
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return iguais(sig, await assinar(exp, segredo));
}

export function senhaConfere(digitada: string): boolean {
  const senha = process.env.PAINEL_SENHA;
  if (!senha) return false;
  return iguais(digitada, senha);
}
