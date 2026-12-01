import type { Solicitacao } from "./types";

/**
 * Avisos por e-mail para a equipe, enviados pela API do Resend (sem dependência extra).
 * Sem RESEND_API_KEY o app segue funcionando e só registra no log que não avisou.
 */
const PADRAO_DESTINO = "lucashenning@wearedux.com";

export function emailConfigurado() {
  return !!process.env.RESEND_API_KEY;
}

function destinatarios(): string[] {
  return (process.env.NOTIFICAR_EMAILS || PADRAO_DESTINO)
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function alvoDe(s: Pick<Solicitacao, "tipo" | "network" | "canais">) {
  return s.tipo === "network" ? `${s.network ?? "network"} (network)` : s.canais.map((c) => c.nome).join(", ");
}

async function enviar(assunto: string, linhas: [string, string][], chamada: string): Promise<boolean> {
  const chave = process.env.RESEND_API_KEY;
  if (!chave) {
    console.warn(`Aviso por e-mail não enviado (RESEND_API_KEY ausente): ${assunto}`);
    return false;
  }
  const base = process.env.ADMIN_URL?.replace(/\/$/, "");
  const tabela = linhas.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v || "—")}</b></td></tr>`).join("");
  const html = `<div style="font-family:Inter,Arial,sans-serif;font-size:14px;color:#111">
<p>${esc(chamada)}</p><table>${tabela}</table>
${base ? `<p><a href="${esc(base)}/admin">Abrir a área administrativa</a></p>` : ""}
<p style="color:#888;font-size:12px">Aviso automático da Avaliação de Canal ANTI.</p></div>`;
  const texto = `${chamada}\n\n${linhas.map(([k, v]) => `${k}: ${v || "—"}`).join("\n")}${base ? `\n\n${base}/admin` : ""}`;

  try {
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_REMETENTE || "ANTI Avaliação <onboarding@resend.dev>",
        to: destinatarios(),
        subject: assunto,
        html,
        text: texto,
      }),
      cache: "no-store",
    });
    if (!r.ok) {
      console.error("Falha ao enviar aviso por e-mail", r.status, (await r.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (e) {
    console.error("Falha ao enviar aviso por e-mail", e);
    return false;
  }
}

function linhasDe(s: Solicitacao): [string, string][] {
  return [
    ["Protocolo", s.protocolo],
    [s.tipo === "network" ? "Network" : "Canais", alvoDe(s)],
    ["Solicitante", `${s.nome} · ${s.email}`],
    ["Empresa", s.empresa],
    ["Network de afiliados", s.afiliados ?? "—"],
    ["Indicação (ref)", s.ref ?? "—"],
  ];
}

/** O criador concluiu o passo a passo e diz que convidou o vault@. */
export function avisarNovoAcesso(s: Solicitacao, vault: string) {
  return enviar(`Novo acesso concedido ao ${vault}: ${alvoDe(s)}`, linhasDe(s), `${s.nome} concluiu o passo a passo e convidou ${vault}. Confira o convite no Gmail do vault@ e registre o teste.`);
}

/** A equipe confirmou que o vault@ enxerga a receita (status "Acesso confirmado"). */
export function avisarAcessoConfirmado(s: Solicitacao, vault: string, autor: string | null) {
  return enviar(`Acesso confirmado no ${vault}: ${alvoDe(s)}`, [...linhasDe(s), ["Confirmado por", autor ?? "—"]], `O acesso de ${vault} a ${alvoDe(s)} foi confirmado.`);
}
