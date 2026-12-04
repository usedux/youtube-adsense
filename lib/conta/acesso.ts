import type { NextRequest } from "next/server";
import { hashToken } from "../cripto";
import { contaStore } from "./store";

/** Endereço do link pessoal: no subdomínio da conta, /c/<token>; nos outros, /conta/c/<token>. */
export function linkCadastro(req: NextRequest, token: string) {
  const host = (process.env.HOST_CONTA ?? "").split(",")[0]?.trim();
  return host ? `https://${host}/c/${token}` : `${req.nextUrl.origin}/conta/c/${token}`;
}

export async function cadastroDoToken(token: string) {
  if (!/^[\w-]{30,60}$/.test(token)) return null;
  return contaStore().porToken(await hashToken(token));
}
