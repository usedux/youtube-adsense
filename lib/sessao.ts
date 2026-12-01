import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { ehAdmin } from "./admins";
import { COOKIE_ADMIN, lerSessao } from "./auth";

/**
 * E-mail de quem está logado no /admin, ou null. O middleware só confere o cookie;
 * aqui também conferimos se a pessoa ainda está na equipe (acesso removido vale na hora).
 */
export async function usuarioDe(req: NextRequest) {
  const email = await lerSessao(req.cookies.get(COOKIE_ADMIN)?.value);
  return (await ehAdmin(email)) ? email : null;
}

/** O mesmo, para páginas (server components). */
export async function usuarioDaPagina() {
  const email = await lerSessao((await cookies()).get(COOKIE_ADMIN)?.value);
  return (await ehAdmin(email)) ? email : null;
}
