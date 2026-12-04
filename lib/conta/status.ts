export const STATUS_CONTA = ["Em preenchimento", "Enviado para análise", "Em análise", "Pendências", "Conta aberta", "Recusado"] as const;
export type StatusConta = (typeof STATUS_CONTA)[number];
