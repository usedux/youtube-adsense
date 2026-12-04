import type { Solicitacao } from "./types";

/**
 * Avisos por e-mail para a equipe, pela API do SendGrid (SENDGRID_API_KEY) ou do Resend
 * (RESEND_API_KEY), sem dependência extra. Sem nenhuma das duas, o app segue funcionando
 * e só registra no log que não avisou.
 */
const PADRAO_DESTINO = "lucashenning@wearedux.com";

export function emailConfigurado() {
  return !!(process.env.SENDGRID_API_KEY || process.env.RESEND_API_KEY);
}

/** "Nome <email@dominio>" ou só "email@dominio". */
function remetente(padrao: string) {
  const v = (process.env.EMAIL_REMETENTE || padrao).trim();
  const m = v.match(/^(.*)<([^>]+)>$/);
  return m ? { name: m[1].trim().replace(/^"|"$/g, ""), email: m[2].trim() } : { email: v };
}

async function viaSendgrid(chave: string, para: string[], assunto: string, html: string, texto: string) {
  const de = remetente("");
  if (!de.email) {
    console.error("SendGrid: defina EMAIL_REMETENTE com um remetente verificado no SendGrid.");
    return false;
  }
  const r = await fetch("https://api.sendgrid.com/v3/mail/send", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      personalizations: [{ to: para.map((email) => ({ email })) }],
      from: de,
      subject: assunto,
      content: [
        { type: "text/plain", value: texto },
        { type: "text/html", value: html },
      ],
    }),
    cache: "no-store",
  });
  if (!r.ok) console.error("Falha ao enviar aviso pelo SendGrid", r.status, (await r.text()).slice(0, 300));
  return r.ok;
}

async function viaResend(chave: string, para: string[], assunto: string, html: string, texto: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_REMETENTE || "ANTI Avaliação <onboarding@resend.dev>",
      to: para,
      subject: assunto,
      html,
      text: texto,
    }),
    cache: "no-store",
  });
  if (!r.ok) console.error("Falha ao enviar aviso pelo Resend", r.status, (await r.text()).slice(0, 300));
  return r.ok;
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

async function enviar(assunto: string, linhas: [string, string][], chamada: string, para: string[] = destinatarios(), rotuloLink = "Abrir a área administrativa", caminho = "/admin"): Promise<boolean> {
  const sendgrid = process.env.SENDGRID_API_KEY;
  const resend = process.env.RESEND_API_KEY;
  if (!sendgrid && !resend) {
    console.warn(`Aviso por e-mail não enviado (SENDGRID_API_KEY/RESEND_API_KEY ausentes): ${assunto}`);
    return false;
  }
  const base = process.env.ADMIN_URL?.replace(/\/$/, "");
  const href = caminho.startsWith("http") ? caminho : base ? `${base}${caminho}` : null;
  const tabela = linhas.map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#666">${esc(k)}</td><td style="padding:4px 0"><b>${esc(v || "—")}</b></td></tr>`).join("");
  const html = `<div style="font-family:Inter,Arial,sans-serif;font-size:14px;color:#111">
<p>${esc(chamada)}</p><table>${tabela}</table>
${href ? `<p><a href="${esc(href)}">${esc(rotuloLink)}</a></p>` : ""}
<p style="color:#888;font-size:12px">Aviso automático da Avaliação de Canal ANTI.</p></div>`;
  const texto = `${chamada}\n\n${linhas.map(([k, v]) => `${k}: ${v || "—"}`).join("\n")}${href ? `\n\n${href}` : ""}`;

  try {
    return sendgrid ? await viaSendgrid(sendgrid, para, assunto, html, texto) : await viaResend(resend!, para, assunto, html, texto);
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

/** Convite para a área administrativa. */
export function enviarConviteAdmin(email: string, por: string | null) {
  return enviar(
    "Você foi convidado para o admin da Avaliação de Canal ANTI",
    [["Convidado por", por ?? "—"], ["Entrar com", email]],
    `${por ?? "A equipe ANTI"} liberou seu acesso à área administrativa da Avaliação de Canal ANTI. Entre com a sua conta Google ${email}.`,
    [email],
    "Entrar no admin",
    "/admin/login",
  );
}

/** Link pessoal para a pessoa continuar o cadastro de abertura de conta. */
export function enviarLinkCadastro(email: string, link: string, documento: string, novo: boolean) {
  return enviar(
    novo ? "Seu cadastro de abertura de conta na ANTI" : "Seu link para continuar o cadastro na ANTI",
    [["Cadastro", documento]],
    novo
      ? "Seu cadastro foi criado. Use o link abaixo para preencher e enviar os documentos: dá para salvar e voltar quando quiser. Não compartilhe este link."
      : "Aqui está o link para continuar o seu cadastro. O link anterior deixou de valer. Não compartilhe este link.",
    [email],
    "Continuar o cadastro",
    link,
  );
}

/** Aviso para a equipe quando alguém envia o cadastro para análise. */
export function avisarCadastroEnviado(documento: string, nome: string, pct: number, pasta: string | null) {
  return enviar(
    `Cadastro de abertura de conta enviado: ${nome || documento}`,
    [["Documento", documento], ["Nome", nome || "—"], ["Preenchido", `${pct}%`], ["Pasta no Drive", pasta ?? "Drive não conectado"]],
    "Um cadastro de abertura de conta foi enviado para análise.",
    undefined,
    "Abrir no admin",
    "/admin/conta",
  );
}
