import type { NextRequest } from "next/server";
import { COOKIE_ADMIN, lerSessao } from "./auth";

/** E-mail de quem está logado no /admin (o middleware já garante que existe). */
export function usuarioDe(req: NextRequest) {
  return lerSessao(req.cookies.get(COOKIE_ADMIN)?.value);
}
