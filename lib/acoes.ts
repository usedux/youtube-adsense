import { VAULT_EMAIL } from "./vault";
import { avisarAcessoConfirmado, avisarNovoAcesso, alvoDe } from "./notificar";
import { getStore } from "./store";
import { avisarSlack, linkAdmin } from "./slack";
import type { Status } from "./types";

/** Depois de um envio do formulário: registra no histórico e avisa a equipe por e-mail. */
export async function aoReceberEnvio(id: string) {
  const store = getStore();
  const s = await store.obterSolicitacao(id);
  if (!s) return;
  await store.criarEvento({ solicitacaoId: id, tipo: "novo_envio", descricao: `Formulário enviado: ${s.nome} convidou ${VAULT_EMAIL} em ${alvoDe(s)}` });
  const [ok] = await Promise.all([
    avisarNovoAcesso(s, VAULT_EMAIL),
    avisarSlack({
      titulo: `🔑 Novo acesso concedido ao ${VAULT_EMAIL}`,
      texto: `${s.nome} concluiu o passo a passo e convidou o ${VAULT_EMAIL}. Confira o convite no Gmail do vault@ e registre o teste.`,
      campos: [
        [s.tipo === "network" ? "Network" : "Canais", alvoDe(s)],
        ["Solicitante", `${s.nome} · ${s.email}`],
        ["Empresa", s.empresa],
        ["Protocolo", s.protocolo],
        ["Network de afiliados", s.afiliados ?? "—"],
        ["Indicação (ref)", s.ref ?? "—"],
      ],
      link: linkAdmin("/admin"),
    }),
  ]);
  await store.criarEvento({ solicitacaoId: id, tipo: "aviso_email", descricao: ok ? "Aviso de novo acesso enviado por e-mail" : "Aviso de novo acesso não enviado (e-mail não configurado ou falhou)" });
}

/** Muda o status, registra quem mudou e, se virou "Acesso confirmado", avisa por e-mail. */
export async function mudarStatus(id: string, status: Status, autor: string | null, origem?: string) {
  const store = getStore();
  const antes = await store.obterSolicitacao(id);
  if (!antes) return false;
  const anterior = antes.status;
  if (anterior === status) return true;
  await store.definirStatus(id, status);
  await store.criarEvento({ solicitacaoId: id, tipo: "status", descricao: `Status: ${anterior} → ${status}${origem ? ` (${origem})` : ""}`, autor });
  if (status === "Acesso confirmado") {
    const [ok] = await Promise.all([
      avisarAcessoConfirmado({ ...antes, status }, VAULT_EMAIL, autor),
      avisarSlack({
        titulo: `✅ Acesso confirmado no ${VAULT_EMAIL}`,
        texto: `O ${VAULT_EMAIL} já enxerga a receita de ${alvoDe(antes)}.`,
        campos: [["Protocolo", antes.protocolo], ["Empresa", antes.empresa], ["Confirmado por", autor ?? "—"]],
        link: linkAdmin("/admin"),
      }),
    ]);
    await store.criarEvento({ solicitacaoId: id, tipo: "aviso_email", descricao: ok ? "Aviso de acesso confirmado enviado por e-mail" : "Aviso de acesso confirmado não enviado (e-mail não configurado ou falhou)" });
  }
  return true;
}
