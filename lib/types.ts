export type TipoSolicitacao = "canais" | "network";

export type CanalEnviado = {
  channelId?: string | null;
  nome: string;
  handle?: string | null;
  tipo?: string | null; // Principal, Cortes, Outro
  inscritos?: number | null;
};

export type Respostas = {
  disponivel?: string;
  regularidade?: string;
  conteudoNovo?: string;
  eventoSazonal?: string;
};

export type NovaSolicitacao = {
  nome: string;
  email: string;
  empresa: string;
  tipo: TipoSolicitacao;
  network?: string | null;
  ref?: string | null;
  respostas: Respostas;
  afiliados?: string | null;
  canais: CanalEnviado[];
};

export type Solicitacao = NovaSolicitacao & {
  id: string;
  protocolo: string;
  criadoEm: string;
  status: Status;
  statusAtualizadoEm: string | null;
};

export const STATUS = [
  "Recebido",
  "Aguardando convite",
  "Convite recebido",
  "Acesso confirmado",
  "Sem acesso",
  "Proposta enviada",
] as const;
export type Status = (typeof STATUS)[number];

export const ITENS_TESTE = [
  { key: "convite", label: "Convite chegou no Gmail do vault@" },
  { key: "aceito", label: "Convite aceito (aparece em Mudar de conta)" },
  { key: "receita", label: "Receita visível em Analytics › Receita" },
  { key: "historico", label: "Histórico e relatórios (Modo avançado, Resumo financeiro)" },
  { key: "semAdmin", label: "Sem poder de administrar (usuários, pagamentos)" },
] as const;
export type ItemTesteKey = (typeof ITENS_TESTE)[number]["key"];
export type EstadoItem = "ok" | "falha" | "pendente";
export type ResultadoTeste = "Aprovado" | "Reprovado" | "Pendente";

export type NovoTeste = {
  solicitacaoId?: string | null;
  alvo: string;
  tipo: string;
  itens: Record<ItemTesteKey, EstadoItem>;
  nota?: string | null;
};

export type Teste = NovoTeste & {
  id: string;
  criadoEm: string;
  resultado: ResultadoTeste;
};

export function resultadoDe(itens: Record<string, EstadoItem>): ResultadoTeste {
  const v = ITENS_TESTE.map((i) => itens[i.key] ?? "pendente");
  if (v.includes("falha")) return "Reprovado";
  if (v.every((x) => x === "ok")) return "Aprovado";
  return "Pendente";
}

/** Histórico de cada envio: criação, mudanças de status, testes e avisos por e-mail. */
export type TipoEvento = "novo_envio" | "status" | "teste" | "aviso_email";
export type NovoEvento = {
  solicitacaoId?: string | null;
  tipo: TipoEvento;
  descricao: string;
  autor?: string | null;
};
export type Evento = NovoEvento & { id: string; criadoEm: string };

/** Pessoa com acesso ao /admin. */
export type Admin = { email: string; criadoEm: string | null; convidadoPor: string | null; ultimoAcesso: string | null; dono: boolean };
