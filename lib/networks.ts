/**
 * Networks sugeridas no passo de network. O YouTube não tem busca pública de networks
 * (Gerentes de conteúdo), então a lista é nossa e vem da variável NETWORKS_CONHECIDAS
 * (nomes separados por vírgula). Fica fora do código para não expor parceiros no repositório.
 * Atenção: a lista aparece como sugestão para quem digita no formulário público.
 * Se a network não estiver na lista, o criador segue com o nome digitado.
 */
export function networksConhecidas(): string[] {
  return (process.env.NETWORKS_CONHECIDAS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 200);
}
