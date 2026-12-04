import type { NextRequest } from "next/server";
import { hashToken } from "../cripto";
import { contaStore } from "./store";

/** Endereço do link pessoal: /cnpj-forms-account/c/<token> (ou /c/<token> num host próprio, HOST_CONTA). */
export function linkCadastro(req: NextRequest, token: string) {
  const host = (process.env.HOST_CONTA ?? "").split(",")[0]?.trim();
  return host ? `https://${host}/c/${token}` : `${process.env.URL_CONTA?.replace(/\/$/, "") || `${req.nextUrl.origin}/cnpj-forms-account`}/c/${token}`;
}

export async function cadastroDoToken(token: string) {
  if (!/^[\w-]{30,60}$/.test(token)) return null;
  return contaStore().porToken(await hashToken(token));
}
