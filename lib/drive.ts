import { contaStore } from "./conta/store";
import { cifrar, decifrar } from "./cripto";

/**
 * Google Drive da conta vault@ (OAuth). A conexão é feita uma vez pelo /admin › Abertura de conta ›
 * Conectar Drive, entrando como vault@. O escopo é o Drive inteiro porque os cadastros vão para uma
 * pasta que já existe (DRIVE_PASTA_ID), criada fora do app; o app só lê e escreve dentro dela.
 */
export const CONTA_DRIVE = (process.env.DRIVE_CONTA || process.env.NEXT_PUBLIC_VAULT_EMAIL || "vault@wearedux.com").toLowerCase();
export const ESCOPO_DRIVE = "https://www.googleapis.com/auth/drive";
/** Pasta dos cadastros de clientes no Drive (pode ser trocada pela variável DRIVE_PASTA_ID). */
export const PASTA_CLIENTES = process.env.DRIVE_PASTA_ID || "1pUAh9d9Eo1x92EPlzkygNSfoPpxexJCF";
const NOME_RAIZ = process.env.DRIVE_PASTA_RAIZ || "ANTI · Abertura de conta";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3";

export const linkPasta = (id: string) => `https://drive.google.com/drive/folders/${id}`;
export const linkArquivo = (id: string) => `https://drive.google.com/file/d/${id}/view`;

let tokenCache: { valor: string; expira: number } | null = null;

export async function salvarConexao(refreshToken: string) {
  await contaStore().setConfig("drive_refresh", await cifrar(refreshToken));
  tokenCache = null;
}

export async function driveConectado() {
  return !!(await contaStore().getConfig("drive_refresh"));
}

async function accessToken(): Promise<string | null> {
  if (tokenCache && tokenCache.expira > Date.now() + 60_000) return tokenCache.valor;
  const cifrado = await contaStore().getConfig("drive_refresh");
  if (!cifrado) return null;
  const r = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      refresh_token: await decifrar(cifrado),
      grant_type: "refresh_token",
    }),
    cache: "no-store",
  });
  if (!r.ok) {
    console.error("Drive: falha ao renovar o token", r.status, (await r.text()).slice(0, 200));
    return null;
  }
  const d = (await r.json()) as { access_token: string; expires_in: number };
  tokenCache = { valor: d.access_token, expira: Date.now() + d.expires_in * 1000 };
  return d.access_token;
}

async function api<T>(url: string, init: RequestInit = {}): Promise<T> {
  const t = await accessToken();
  if (!t) throw new Error("Drive não conectado.");
  const r = await fetch(url, { ...init, headers: { Authorization: `Bearer ${t}`, ...(init.headers ?? {}) }, cache: "no-store" });
  if (!r.ok) throw new Error(`Drive ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return (await r.json()) as T;
}

export async function criarPasta(nome: string, parent?: string) {
  const d = await api<{ id: string }>(`${API}/files?fields=id&supportsAllDrives=true`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: nome, mimeType: "application/vnd.google-apps.folder", ...(parent ? { parents: [parent] } : {}) }),
  });
  return d.id;
}

/** Pasta onde ficam os cadastros (uma subpasta por CNPJ/CPF). Sem DRIVE_PASTA_ID, cria "ANTI · Abertura de conta". */
export async function pastaRaiz() {
  if (PASTA_CLIENTES) return PASTA_CLIENTES;
  const store = contaStore();
  const id = await store.getConfig("drive_raiz");
  if (id) return id;
  const nova = await criarPasta(NOME_RAIZ);
  await store.setConfig("drive_raiz", nova);
  return nova;
}

/** Confere se a conta conectada enxerga e pode escrever na pasta dos clientes. */
export async function conferirPasta() {
  const id = await pastaRaiz();
  const m = await api<{ id: string; name: string; capabilities?: { canAddChildren?: boolean } }>(`${API}/files/${id}?fields=id,name,capabilities(canAddChildren)&supportsAllDrives=true`);
  return { id: m.id, nome: m.name, podeEscrever: !!m.capabilities?.canAddChildren };
}

export async function renomear(id: string, nome: string) {
  await api(`${API}/files/${id}?fields=id&supportsAllDrives=true`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: nome }) });
}

/** Cria ou atualiza um arquivo de texto (README.md, dados.json). Devolve o id. */
export async function gravarTexto(o: { id?: string | null; nome: string; mime: string; conteudo: string; parent: string }) {
  const limite = "anti" + Math.random().toString(36).slice(2);
  const meta = o.id ? { name: o.nome } : { name: o.nome, parents: [o.parent], mimeType: o.mime };
  const corpo = `--${limite}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${limite}\r\nContent-Type: ${o.mime}; charset=UTF-8\r\n\r\n${o.conteudo}\r\n--${limite}--`;
  const url = o.id ? `${UPLOAD}/files/${o.id}?uploadType=multipart&fields=id&supportsAllDrives=true` : `${UPLOAD}/files?uploadType=multipart&fields=id&supportsAllDrives=true`;
  const d = await api<{ id: string }>(url, { method: o.id ? "PATCH" : "POST", headers: { "Content-Type": `multipart/related; boundary=${limite}` }, body: corpo });
  return d.id;
}

/**
 * Sessão de upload direto do navegador para o Drive (resumable). O arquivo não passa pelo servidor,
 * então o limite de 4,5 MB das funções da Vercel não se aplica.
 */
export async function sessaoUpload(o: { parent: string; nome: string; mime: string; tamanho: number; origem: string }) {
  const t = await accessToken();
  if (!t) throw new Error("Drive não conectado.");
  const r = await fetch(`${UPLOAD}/files?uploadType=resumable&fields=id,name,size,parents,mimeType&supportsAllDrives=true`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${t}`,
      "Content-Type": "application/json; charset=UTF-8",
      "X-Upload-Content-Type": o.mime,
      "X-Upload-Content-Length": String(o.tamanho),
      Origin: o.origem,
    },
    body: JSON.stringify({ name: o.nome, parents: [o.parent] }),
    cache: "no-store",
  });
  const url = r.headers.get("location");
  if (!r.ok || !url) throw new Error(`Drive ${r.status}: não abriu a sessão de upload`);
  return url;
}

export async function metadados(id: string) {
  return api<{ id: string; name: string; size?: string; mimeType: string; parents?: string[] }>(`${API}/files/${id}?fields=id,name,size,mimeType,parents&supportsAllDrives=true`);
}

export async function excluirArquivo(id: string) {
  const t = await accessToken();
  if (!t) return;
  await fetch(`${API}/files/${id}?supportsAllDrives=true`, { method: "DELETE", headers: { Authorization: `Bearer ${t}` } });
}

/** Compartilha a pasta raiz com alguém do time (leitura ou edição). */
export async function compartilhar(id: string, email: string, papel: "reader" | "writer" = "writer") {
  await api(`${API}/files/${id}/permissions?sendNotificationEmail=true&fields=id&supportsAllDrives=true`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ type: "user", role: papel, emailAddress: email }),
  });
}
