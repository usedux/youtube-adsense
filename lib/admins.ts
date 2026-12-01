import { emailPermitido } from "./auth";
import { getStore } from "./store";
import type { Admin } from "./types";

/**
 * Quem pode entrar no /admin: os donos (ADMIN_EMAILS, sempre liberados e não removíveis)
 * e quem foi convidado na aba Equipe. Todos precisam ser de um domínio permitido,
 * porque o login com Google é restrito ao Workspace da DUX.
 */
export function donos(): string[] {
  return (process.env.ADMIN_EMAILS || "lucashenning@wearedux.com")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function ehAdmin(email: string | null | undefined): Promise<boolean> {
  if (!email || !emailPermitido(email)) return false;
  const e = email.toLowerCase();
  if (donos().includes(e)) return true;
  return (await getStore().listarAdmins()).some((a) => a.email === e);
}

export async function listarEquipe(): Promise<Admin[]> {
  const banco = await getStore().listarAdmins();
  const porEmail = new Map(banco.map((a) => [a.email, a]));
  const lista: Admin[] = donos().map((email) => ({ ...(porEmail.get(email) ?? { email, criadoEm: null, convidadoPor: null, ultimoAcesso: null }), dono: true }));
  for (const a of banco) if (!donos().includes(a.email)) lista.push({ ...a, dono: false });
  return lista;
}
