import type { TipoMock } from "./StudioMock";
import { VAULT } from "../icons";

/** Passo a passo do convite no YouTube Studio. Usado no formulário e no tutorial avulso. */
export type Passo = { k: TipoMock; t: string; d: string; cf: string; abrir?: boolean; copiar?: boolean; aviso?: string };
export function passosDe(modo: "canais" | "network", nome: string): Passo[] {
  if (modo === "network")
    return [
      { k: "sw", t: "Abra o YouTube Studio e troque para o Gerente de conteúdo", d: `Entre em studio.youtube.com com uma conta administradora. Clique na foto do perfil › Trocar de conta › escolha a conta da ${nome}.`, cf: "Já estou no Gerente de conteúdo", abrir: true },
      { k: "set", t: "Vá em Configurações › Permissões", d: "No menu da esquerda, lá embaixo, clique em Configurações. Depois em Permissões e em Convidar.", cf: "Já cliquei em Convidar" },
      { k: "inv", t: "Convide este e-mail", d: "Cole o e-mail da ANTI no campo de e-mail.", cf: `Colei ${VAULT}`, copiar: true },
      { k: "pm", t: "Escolha um papel com acesso à receita, sem administrar", d: "O papel precisa incluir ver análises e ver receita e relatórios financeiros. Deixe desmarcado o que gerencia canais, direitos ou pagamentos. Depois clique em Convidar.", cf: "Escolhi um papel com receita e enviei o convite", aviso: "Sem a permissão de receita, a gente só vê visualizações e não consegue fazer a proposta. Os nomes dos papéis variam; na dúvida, fale com o time comercial." },
    ];
  return [
    { k: "open", t: "Abra o YouTube Studio", d: `Entre em studio.youtube.com com a conta dona do canal ${nome}. Pode ser também uma conta com papel de Proprietário.`, cf: `Já abri o Studio do canal ${nome}`, abrir: true },
    { k: "set", t: "Vá em Configurações › Permissões", d: "No menu da esquerda, lá embaixo, clique em Configurações. Na janela que abrir, clique em Permissões e depois em Convidar.", cf: "Já cliquei em Convidar", aviso: "Não vê “Permissões”? Ela só aparece para o Proprietário do canal. Peça para quem é o dono fazer este passo." },
    { k: "inv", t: "Convide este e-mail", d: "Na janela Convidar, cole o e-mail da ANTI no campo de e-mail.", cf: `Colei ${VAULT}`, copiar: true },
    { k: "role", t: "Em Acesso, escolha “Leitor” e salve", d: "É o nível que só vê e mostra a receita. Depois clique em Concluído e em Salvar.", cf: "Escolhi Leitor e salvei", aviso: "Não escolha “Leitor (limitado)”: ele esconde a receita, e sem ela a gente não consegue fazer a proposta." },
  ];
}
