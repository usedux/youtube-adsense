/**
 * Campos, documentos e listas do cadastro para abertura de conta.
 * Espelham o cadastro da plataforma parceira (PJ e PF): mesmos campos, opções, instruções
 * e regras, para que o que a pessoa envia aqui sirva direto na abertura da conta.
 */

export type TipoCadastro = "pj" | "pf";

export type TipoCampo = "texto" | "textarea" | "email" | "telefone" | "data" | "mesAno" | "moeda" | "cpf" | "cnpj" | "ein" | "cep" | "uf" | "rg" | "numero" | "percentual" | "select" | "multi" | "simnao" | "paises";

export type Campo = {
  id: string;
  rotulo: string;
  tipo: TipoCampo;
  dica?: string;
  placeholder?: string;
  opcoes?: string[];
  /** Mostra o campo só quando outro campo tem este valor. */
  seCampo?: { id: string; valor: string };
  opcional?: boolean;
  largo?: boolean;
};

export type Secao = { id: string; titulo: string; descricao: string; campos: Campo[] };

export type SlotDocumento = {
  id: string;
  titulo: string;
  descricao: string;
  /** "pessoa": um arquivo por sócio/administrador. */
  porPessoa?: boolean;
  /** Só imagem (selfie). */
  imagem?: boolean;
  opcional?: boolean;
};

/* ---------------- listas ---------------- */
export const SIM_NAO = ["Sim", "Não"];

export const SETORES_EMPRESA = [
  "Comércio varejista e atacadista", "Indústria", "Tecnologia e software", "Logística e transporte", "Serviços jurídicos e profissionais",
  "Agronegócio", "E-commerce e marketplaces", "Serviços financeiros", "Automotivo", "Carteiras de criptoativos", "Cassinos e apostas",
  "Construção e mercado imobiliário", "Corretoras de criptoativos (exchanges)", "Criptoativos e blockchain", "Custódia de criptoativos",
  "Educação e treinamento", "Energia e utilidades públicas", "Entretenimento e mídia", "Finanças descentralizadas (DeFi)",
  "Financiamento coletivo (crowdfunding)", "Hotelaria e turismo", "Jogos e e-sports", "Mineração de criptoativos",
  "Mineração e recursos naturais", "Organizações sem fins lucrativos", "Plataformas de metaverso", "Plataformas de NFT",
  "Processamento de pagamentos em cripto", "Redes sociais", "RegTech (tecnologia regulatória)", "Remessas e serviços de pagamento",
  "Saúde e farmacêutico", "Seguros", "Telecomunicações", "Venture capital e private equity", "Outro",
];
export const RECEITA_ANUAL = ["Até US$ 100 mil", "US$ 100 mil a 1 milhão", "US$ 1 a 10 milhões", "US$ 10 a 50 milhões", "US$ 50 a 250 milhões", "Acima de US$ 250 milhões"];
export const FINALIDADE_PJ = ["Recebimento de receitas", "Pagamento de despesas", "Pagamentos a terceiros (payouts)", "Vendas de e-commerce", "Gestão de tesouraria", "Intermediação de pagamentos", "Investimentos", "Planejamento tributário", "Proteção de ativos", "Outra"];
export const VOLUME_PJ = ["US$ 10 a 25 mil", "US$ 25 a 50 mil", "US$ 50 a 100 mil", "US$ 100 a 250 mil", "US$ 250 a 500 mil", "Acima de US$ 500 mil"];
export const TRANSACOES_PJ = ["Menos de 10", "10 a 25", "25 a 50", "50 a 100", "Mais de 100"];
export const ORIGEM_PJ = ["Receita operacional", "Capital dos sócios", "Venture capital ou private equity", "Venda de ativos", "Oferta de tokens (ICO)", "Atividade com criptoativos", "Empréstimo ou financiamento", "Outra"];

export const FINALIDADE_PF = ["Investimentos", "Pagamentos a familiares, amigos ou terceiros", "Compra de ativos digitais", "Compras online de bens e serviços", "Trading"];
export const SITUACAO_PF = ["Empregado(a)", "Autônomo(a) ou empresário(a)", "Aposentado(a)", "Estudante", "Sem ocupação"];
export const SETOR_PF = ["Agropecuária", "Alta gestão (diretoria)", "Artes e entretenimento", "Comércio", "Construção civil", "Educação", "Empresário(a)", "Finanças e serviços financeiros", "Indústria", "Mercado imobiliário", "Saúde", "Serviços jurídicos", "Setor público", "Tecnologia", "Outro"];
export const PATRIMONIO_PF = ["Até US$ 25 mil", "US$ 25 a 50 mil", "US$ 50 a 100 mil", "US$ 100 a 300 mil", "US$ 300 a 500 mil", "US$ 500 mil a 1 milhão", "Acima de US$ 1 milhão"];
export const ORIGEM_PF = ["Salário", "Poupança", "Investimentos", "Negociação de cripto", "Outra"];
export const TRANSACOES_PF = ["Menos de 5", "5 a 10", "Mais de 10"];
export const VOLUME_PF = ["Até US$ 500", "US$ 500 a 2.000", "Acima de US$ 2.000"];
export const ESTADO_CIVIL = ["Solteiro(a)", "Casado(a)", "União estável", "Divorciado(a)", "Viúvo(a)"];

export const PAISES = [
  "Brasil", "Estados Unidos", "Argentina", "Chile", "Colômbia", "México", "Paraguai", "Peru", "Uruguai", "Canadá",
  "Portugal", "Espanha", "Reino Unido", "França", "Alemanha", "Itália", "Holanda", "Suíça", "Irlanda", "Bélgica",
  "China", "Hong Kong", "Japão", "Coreia do Sul", "Singapura", "Índia", "Emirados Árabes Unidos", "Israel", "Austrália", "África do Sul",
];

/* ---------------- endereço e PEP (compartilhados) ---------------- */
const endereco = (titulo: string, descricao: string): Secao => ({
  id: "endereco",
  titulo,
  descricao,
  campos: [
    { id: "cep", rotulo: "CEP", tipo: "cep", placeholder: "00000-000" },
    { id: "logradouro", rotulo: "Logradouro", tipo: "texto", largo: true },
    { id: "numero", rotulo: "Número", tipo: "numero", dica: "Use o número do endereço ou S/N." },
    { id: "complemento", rotulo: "Complemento", tipo: "texto", opcional: true },
    { id: "bairro", rotulo: "Bairro", tipo: "texto" },
    { id: "cidade", rotulo: "Cidade", tipo: "texto" },
    { id: "uf", rotulo: "UF", tipo: "uf", placeholder: "SP" },
    { id: "pais", rotulo: "País", tipo: "texto", placeholder: "Brasil" },
  ],
});

const pep = (pergunta: string): Campo[] => [
  { id: "pep", rotulo: pergunta, tipo: "simnao", dica: "Cargo público relevante nos últimos 5 anos, ou parente próximo de quem ocupou.", opcoes: SIM_NAO, largo: true },
  { id: "pepNome", rotulo: "Nome de quem ocupa ou ocupou o cargo", tipo: "texto", seCampo: { id: "pep", valor: "Sim" } },
  { id: "pepRelacao", rotulo: "Relação com você ou com a empresa", tipo: "texto", placeholder: "Ex.: cônjuge, filho, sócio", seCampo: { id: "pep", valor: "Sim" } },
  { id: "pepCargo", rotulo: "Cargo", tipo: "texto", placeholder: "Ex.: vereador, secretário municipal", seCampo: { id: "pep", valor: "Sim" } },
  { id: "pepOrgao", rotulo: "Órgão", tipo: "texto", placeholder: "Ex.: Câmara Municipal de Campinas", seCampo: { id: "pep", valor: "Sim" } },
  { id: "pepInicio", rotulo: "Início no cargo", tipo: "mesAno", placeholder: "mm/aaaa", seCampo: { id: "pep", valor: "Sim" } },
  { id: "pepFim", rotulo: "Fim no cargo (se já saiu)", tipo: "mesAno", placeholder: "mm/aaaa", seCampo: { id: "pep", valor: "Sim" }, opcional: true },
];

/* ---------------- Pessoa Jurídica ---------------- */
export const SECOES_PJ: Secao[] = [
  {
    id: "empresa",
    titulo: "Empresa",
    descricao: "Dados do contrato social e do perfil da empresa",
    campos: [
      { id: "razaoSocial", rotulo: "Razão social", tipo: "texto", largo: true },
      { id: "cnpj", rotulo: "CNPJ", tipo: "cnpj", placeholder: "00.000.000/0000-00" },
      { id: "naturezaJuridica", rotulo: "Natureza jurídica", tipo: "texto", placeholder: "Ex.: Sociedade Empresária Limitada" },
      { id: "dataConstituicao", rotulo: "Data de constituição", tipo: "data", placeholder: "dd/mm/aaaa" },
      { id: "capitalSocial", rotulo: "Capital social", tipo: "moeda", placeholder: "R$ 0,00" },
      { id: "nire", rotulo: "NIRE", tipo: "texto", opcional: true },
      { id: "objetoSocial", rotulo: "Objeto social", tipo: "textarea", largo: true },
      { id: "emailEmpresa", rotulo: "E-mail da empresa", tipo: "email", placeholder: "financeiro@empresa.com.br", dica: "Avisos do cadastro e das operações." },
      { id: "telefoneEmpresa", rotulo: "Telefone da empresa", tipo: "telefone", placeholder: "(11) 0000-0000", dica: "Comercial, com DDD." },
      { id: "site", rotulo: "Site", tipo: "texto", placeholder: "https://", dica: "Sem site, informe uma rede social da empresa.", largo: true },
    ],
  },
  {
    id: "perfil",
    titulo: "Perfil e operações",
    descricao: "Questionário exigido pela regulação de câmbio e pelo parceiro de verificação",
    campos: [
      { id: "setor", rotulo: "Setor de atuação", tipo: "select", opcoes: SETORES_EMPRESA },
      { id: "modeloNegocio", rotulo: "Modelo de negócio e perfil dos clientes", tipo: "textarea", placeholder: "O que a empresa vende, para quem e como", largo: true },
      { id: "paises", rotulo: "Países onde a empresa opera", tipo: "paises", dica: "Escolha da lista. O cadastro vai para o parceiro que atende cada país.", largo: true },
      { id: "licenca", rotulo: "Possui licença ou registro regulatório?", tipo: "simnao", opcoes: SIM_NAO },
      { id: "licencas", rotulo: "Quais licenças ou registros?", tipo: "texto", placeholder: "Ex.: autorização do Banco Central como IP", seCampo: { id: "licenca", valor: "Sim" }, largo: true },
      { id: "pldft", rotulo: "É obrigada a manter programa de PLD-FT?", tipo: "simnao", opcoes: SIM_NAO },
      { id: "receitaAnual", rotulo: "Receita anual estimada", tipo: "select", opcoes: RECEITA_ANUAL },
      { id: "finalidade", rotulo: "Finalidade do uso", tipo: "multi", opcoes: FINALIDADE_PJ, largo: true },
      { id: "volumeMensal", rotulo: "Volume mensal estimado", tipo: "select", opcoes: VOLUME_PJ },
      { id: "transacoesMes", rotulo: "Transações por mês", tipo: "select", opcoes: TRANSACOES_PJ },
      { id: "enviaPorClientes", rotulo: "Envia recursos em nome de clientes?", tipo: "simnao", opcoes: SIM_NAO },
      { id: "comoEnvia", rotulo: "Como envia recursos em nome de clientes?", tipo: "textarea", placeholder: "Para quem envia, de que países e com que finalidade", seCampo: { id: "enviaPorClientes", valor: "Sim" }, largo: true },
      { id: "origemRecursos", rotulo: "Origem dos recursos", tipo: "select", opcoes: ORIGEM_PJ, dica: "De onde vem o dinheiro das operações de câmbio." },
      { id: "origemDetalhes", rotulo: "Detalhes da origem dos recursos", tipo: "textarea", placeholder: "Ex.: receita de exportação de máquinas, recebida em conta no Itaú", largo: true },
      { id: "recursosClientes", rotulo: "Como a empresa lida com recursos de clientes", tipo: "textarea", placeholder: "Ex.: não recebe recursos de clientes; ou os mantém em conta separada", largo: true },
    ],
  },
  endereco("Endereço da sede", "Como está no comprovante de endereço da empresa"),
  {
    id: "declaracoes",
    titulo: "Declarações",
    descricao: "Pessoa exposta politicamente",
    campos: pep("Algum sócio, administrador ou beneficiário final é pessoa exposta politicamente (PEP)?"),
  },
];

/** Campos de cada sócio ou administrador (a seção é uma lista). */
export const TIPOS_SOCIO = ["Pessoa física", "Empresa brasileira", "Empresa americana"] as const;
export type TipoSocio = (typeof TIPOS_SOCIO)[number];

export const CAMPOS_SOCIO: Record<TipoSocio, Campo[]> = {
  "Pessoa física": [
    { id: "nome", rotulo: "Nome completo", tipo: "texto", largo: true },
    { id: "cpf", rotulo: "CPF", tipo: "cpf", placeholder: "000.000.000-00" },
    { id: "rg", rotulo: "RG", tipo: "rg" },
    { id: "nascimento", rotulo: "Data de nascimento", tipo: "data", placeholder: "dd/mm/aaaa" },
    { id: "nacionalidade", rotulo: "Nacionalidade", tipo: "texto", placeholder: "Brasileira" },
    { id: "estadoCivil", rotulo: "Estado civil", tipo: "select", opcoes: ESTADO_CIVIL },
    { id: "participacao", rotulo: "Participação", tipo: "percentual", placeholder: "0%", dica: "Zero para quem é só administrador." },
    { id: "papel", rotulo: "Papel", tipo: "multi", opcoes: ["Sócio(a)", "Administrador(a)", "Representante legal"], largo: true },
    { id: "email", rotulo: "E-mail", tipo: "email", placeholder: "nome@email.com" },
    { id: "celular", rotulo: "Celular", tipo: "telefone", placeholder: "(11) 90000-0000" },
  ],
  "Empresa brasileira": [
    { id: "razaoSocial", rotulo: "Razão social", tipo: "texto", largo: true },
    { id: "cnpj", rotulo: "CNPJ", tipo: "cnpj", placeholder: "00.000.000/0000-00" },
    { id: "participacao", rotulo: "Participação", tipo: "percentual", placeholder: "0%" },
  ],
  "Empresa americana": [
    { id: "razaoSocial", rotulo: "Razão social", tipo: "texto", largo: true },
    { id: "ein", rotulo: "EIN", tipo: "ein", placeholder: "00-0000000" },
    { id: "participacao", rotulo: "Participação", tipo: "percentual", placeholder: "0%" },
  ],
};

export const DOCS_PJ: SlotDocumento[] = [
  { id: "contratoSocial", titulo: "Contrato social", descricao: "Consolidado e registrado na Junta Comercial. Traz empresa, endereço e quadro societário." },
  { id: "cartaoCnpj", titulo: "Cartão CNPJ", descricao: "Comprovante de inscrição na Receita Federal.", opcional: true },
  { id: "enderecoEmpresa", titulo: "Comprovante de endereço da empresa", descricao: "Conta de consumo ou extrato dos últimos 90 dias, ou o contrato de locação, coworking ou escritório virtual em vigor. Confirma o endereço da sede." },
  { id: "enderecoSocio", titulo: "Comprovante de endereço dos sócios", descricao: "Um por sócio e administrador: conta de consumo ou extrato dos últimos 90 dias em nome da pessoa.", porPessoa: true },
  { id: "cnhSocio", titulo: "e-CNH dos sócios e administradores", descricao: "Uma por pessoa. Confirma nome, CPF e data de nascimento.", porPessoa: true },
  { id: "capacidadeFinanceira", titulo: "Capacidade financeira da empresa", descricao: "DRE, balancete, balanço ou relatório de faturamento. Mostra a receita anual estimada." },
  { id: "selfieSocio", titulo: "Selfie dos sócios com 25% ou mais de participação", descricao: "Uma foto nítida do rosto por pessoa, em JPG ou PNG. Se não enviar agora, pedimos depois.", porPessoa: true, imagem: true, opcional: true },
];

/* ---------------- Pessoa Física ---------------- */
export const SECOES_PF: Secao[] = [
  {
    id: "pessoais",
    titulo: "Dados pessoais",
    descricao: "Como estão no seu documento de identificação",
    campos: [
      { id: "nome", rotulo: "Nome completo", tipo: "texto", largo: true },
      { id: "cpf", rotulo: "CPF", tipo: "cpf", placeholder: "000.000.000-00" },
      { id: "nascimento", rotulo: "Data de nascimento", tipo: "data", placeholder: "dd/mm/aaaa" },
      { id: "rg", rotulo: "RG", tipo: "rg" },
      { id: "nacionalidade", rotulo: "Nacionalidade", tipo: "texto", placeholder: "Brasileira" },
      { id: "filiacao", rotulo: "Filiação", tipo: "texto", placeholder: "Nome da mãe e do pai", largo: true },
      { id: "registroCnh", rotulo: "Registro da CNH", tipo: "texto", opcional: true },
      { id: "email", rotulo: "E-mail", tipo: "email", placeholder: "nome@email.com", dica: "Avisos e verificação de identidade." },
      { id: "celular", rotulo: "Celular", tipo: "telefone", placeholder: "(11) 90000-0000" },
    ],
  },
  {
    id: "perfil",
    titulo: "Perfil financeiro",
    descricao: "Questionário exigido pela regulação de câmbio e pelo parceiro de verificação",
    campos: [
      { id: "finalidade", rotulo: "Para que vai usar a conta?", tipo: "multi", opcoes: FINALIDADE_PF, largo: true },
      { id: "situacao", rotulo: "Situação profissional", tipo: "select", opcoes: SITUACAO_PF },
      { id: "setor", rotulo: "Setor em que trabalha", tipo: "select", opcoes: SETOR_PF },
      { id: "renda", rotulo: "Renda bruta anual", tipo: "moeda", placeholder: "R$ 0,00", dica: "Valor anual aproximado (12× o salário mensal)." },
      { id: "patrimonio", rotulo: "Patrimônio aproximado", tipo: "select", opcoes: PATRIMONIO_PF },
      { id: "origemPatrimonio", rotulo: "Origem do patrimônio", tipo: "select", opcoes: ORIGEM_PF },
      { id: "transacoesMes", rotulo: "Transações por mês", tipo: "select", opcoes: TRANSACOES_PF },
      { id: "volumeMensal", rotulo: "Volume mensal estimado", tipo: "select", opcoes: VOLUME_PF },
      ...pep("Você é pessoa exposta politicamente (PEP)?"),
    ],
  },
  endereco("Endereço residencial", "Como está no seu comprovante de endereço"),
];

export const DOCS_PF: SlotDocumento[] = [
  { id: "cnh", titulo: "e-CNH", descricao: "Carteira digital exportada do app ou foto nítida. Traz nome, CPF, RG, nascimento e filiação." },
  { id: "renda", titulo: "Comprovante de renda", descricao: "Declaração de IR ou extratos dos últimos 3 meses." },
  { id: "endereco", titulo: "Comprovante de endereço", descricao: "Conta de consumo ou extrato dos últimos 90 dias em seu nome." },
  { id: "selfie", titulo: "Selfie", descricao: "Foto nítida do rosto do titular, em JPG ou PNG. Se não enviar agora, pedimos depois.", imagem: true, opcional: true },
];

export const secoesDe = (t: TipoCadastro) => (t === "pj" ? SECOES_PJ : SECOES_PF);
export const docsDe = (t: TipoCadastro) => (t === "pj" ? DOCS_PJ : DOCS_PF);

export const LIMITE_ARQUIVO = 20 * 1024 * 1024;
export const TIPOS_ARQUIVO = ["application/pdf", "image/jpeg", "image/png"];
