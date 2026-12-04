import { segredoAuth } from "./auth";

/** AES-GCM com chave derivada do AUTH_SECRET, para guardar o token do Google Drive no banco. */
async function chave() {
  const s = segredoAuth();
  if (!s) throw new Error("AUTH_SECRET não configurado.");
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`drive:${s}`));
  return crypto.subtle.importKey("raw", h, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export async function cifrar(texto: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await chave(), new TextEncoder().encode(texto)));
  return `${Buffer.from(iv).toString("base64url")}.${Buffer.from(c).toString("base64url")}`;
}

export async function decifrar(v: string) {
  const [iv, c] = v.split(".");
  const p = await crypto.subtle.decrypt({ name: "AES-GCM", iv: Buffer.from(iv, "base64url") }, await chave(), Buffer.from(c, "base64url"));
  return new TextDecoder().decode(p);
}

export async function hashToken(token: string) {
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  return Buffer.from(h).toString("hex");
}

export function tokenAleatorio() {
  return Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString("base64url");
}
