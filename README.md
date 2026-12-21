# youtube-adsense · Avaliação de Canal ANTI

MVP da DUX para antecipação de receita do YouTube. O criador entra por um link do time comercial, informa seus dados e canais, responde 3 perguntas e, num passo a passo animado, dá **acesso temporário de leitura** ao YouTube Studio para `vault@wearedux.com`. A equipe acompanha os envios e registra os testes de acesso na área administrativa (`/admin`, login com Google da DUX).

- Protótipo no Figma: página "Portal ANTI - Antecipação AdSense (YouTube)", seção MVP.
- Stack: Next.js 15 (App Router) + TypeScript, Postgres (Neon) via `@neondatabase/serverless`. Sem framework de CSS: os estilos estão em `app/globals.css`, com a identidade ANTI.

## Fluxo do criador (`/`)

1. Boas-vindas: o que vamos ler e o que não fazemos.
2. Seus dados: nome completo, e-mail e empresa/grupo.
3. Canais: chave entre **canais individuais** (busca na YouTube Data API, vários canais, marcação Principal/Cortes/Outro) e **network** (sugestões da base DUX ou o nome digitado).
4. Três perguntas sobre os próximos meses.
5. Passo a passo animado, repetido **para cada canal**: abrir o Studio › Configurações › Permissões › Convidar › colar `vault@wearedux.com` › escolher **Leitor** (não "Leitor (limitado)"). No caminho de network, o mesmo no Gerente de conteúdo, pedindo um papel **com acesso à receita**.
6. Confirmação canal a canal + network de afiliados (opcional).
7. "Dados recebidos": a confirmação do acesso é assíncrona (aceite interno do convite, por e-mail em até 24 h).

O parâmetro `?ref=` (ex.: `?ref=ana.souza`) identifica quem do comercial mandou o link e fica salvo no envio.

## Tutorial avulso (`/tutorial`)

Só o passo a passo do convite para `vault@wearedux.com`, sem formulário: escolha entre canal e network, nome opcional, os 4 passos animados e, no fim, o convite para repetir em outro canal, no Gerente de conteúdo e para preencher o formulário. Nada é gravado.

## Subdomínios

O mesmo deploy atende dois endereços:

| Endereço | O que mostra | Como configurar |
|---|---|---|
| Tutorial (ex.: `tutorial.seudominio.com.br`) | só o tutorial na raiz; `/admin` e as APIs dão 404 | `HOST_TUTORIAL` com o host |
| Formulário (ex.: `avaliacao.seudominio.com.br`) | o fluxo completo, como antes, e o `/admin` | nada; é o padrão |

Nos dois casos: Vercel › Settings › Domains › adicionar o domínio e criar o CNAME indicado no DNS. `URL_FORMULARIO` faz o botão do fim do tutorial apontar para o formulário.

## Abertura de conta (`/cnpj-forms-account`)

Portal para o cliente mandar os dados e documentos da abertura de conta. Os campos, as listas de opções, as instruções e as regras são as mesmas do cadastro da plataforma parceira (PJ e PF).

- **Só pessoa jurídica.** Começo: CNPJ, nome e e-mail. O cadastro é da dupla documento + e-mail.
- **Envio em partes:** salva sozinho a cada alteração; campos inválidos aparecem com erro e não são gravados. Para voltar, a pessoa pede de novo com o mesmo documento e e-mail e recebe um **link pessoal por e-mail** (o anterior deixa de valer). O CNPJ sozinho não dá acesso a nada.
- **Seções PJ:** Empresa, Perfil e operações, Endereço da sede, Sócios e administradores (lista, PF/empresa brasileira/empresa americana), Declarações (PEP), Documentos.
- O cadastro de PF continua no código (`lib/conta/campos.ts`), mas está desligado na API e na tela.
- **Documentos:** PDF, JPG ou PNG até 20 MB (selfie só imagem), um por sócio quando é o caso. O arquivo vai do navegador direto para o Drive (upload resumable), sem passar pela Vercel.
- **Google Drive do vault@:** dentro da pasta `DRIVE_PASTA_ID`, uma subpasta por cadastro com o nome `CNPJ - e-mail` (ex.: `12.345.678/0001-90 - marcos@empresa.com.br`) com `README.md` (o que foi enviado e o que falta), `dados.json` e os documentos. Tudo é reescrito a cada salvamento.
- **Enviar para análise:** só com tudo preenchido; avisa a equipe por e-mail.
- **Admin › Abertura de conta:** conectar o Drive (entrar como vault@), lista de cadastros com % preenchido, o que falta, link da pasta e status (Em preenchimento, Enviado para análise, Em análise, Pendências, Conta aberta, Recusado). "Pendências" reabre para a pessoa corrigir.

Configuração: adicione `https://<endereco-do-admin>/api/drive/callback` aos URIs de redirecionamento do ID do cliente OAuth, compartilhe a pasta do Drive com o vault@ como Editor, e clique em **Conectar Drive do vault@** no admin.

## Avisos no Slack

Com `SLACK_WEBHOOK_URL` (Incoming Webhook do canal **#alert-youtube-adsense-connection**), o app posta:

- 🔑 **Novo acesso concedido ao vault@**: o criador concluiu o passo a passo e enviou o formulário da avaliação.
- ✅ **Acesso confirmado no vault@**: status "Acesso confirmado" no admin (à mão ou por teste aprovado).
- 📝 **Novo cadastro de abertura de conta**: alguém começou o formulário em `/cnpj-forms-account`, qualquer que seja o status.
- 📨 **Cadastro de abertura de conta enviado para análise**.

Cada aviso traz os dados principais e o botão "Abrir no admin" (precisa de `ADMIN_URL`).

## Área administrativa (`/admin`)

Login com Google, só para contas `@wearedux.com` (configurável em `ADMIN_DOMINIOS`) **e só para quem tem acesso**: os donos (`ADMIN_EMAILS`, padrão `lucashenning@wearedux.com`) e quem foi convidado na sub-aba **Equipe** (`/admin/equipe`). O convite manda um e-mail com o link; remover o acesso vale na hora, mesmo com a sessão aberta. O app confere o domínio do Workspace (`hd`) e o e-mail verificado no retorno do Google; o cookie de sessão é assinado (`AUTH_SECRET`) e vale 12 h. `/interno` redireciona para cá.

- Contagem por status, lista de envios com detalhes, respostas e status (Aguardando convite, Convite recebido, Acesso confirmado, Sem acesso, Proposta enviada).
- **Histórico** de cada envio: envio do formulário, mudanças de status (com quem mudou), testes e avisos por e-mail.
- Registro de **teste de acesso do vault@** com 5 checagens. Teste aprovado ou reprovado atualiza o status do envio.
- **Adicionar sem formulário**: network ou canal que deu acesso por fora, com status e observação (não envia e-mail).
- **Excluir** envios e testes, com confirmação. Não dá para desfazer.

> Aprendizado de 30/11/2026: em Gerente de conteúdo (CMS), convite aceito **não garante** que a receita aparece. Sempre confira a aba Receita no Analytics.

### Avisos por e-mail

Enviados pelo SendGrid (`SENDGRID_API_KEY`) ou pelo [Resend](https://resend.com) (`RESEND_API_KEY`) para `NOTIFICAR_EMAILS` (padrão `lucashenning@wearedux.com`):

1. **Novo acesso concedido**: quando o criador conclui o passo a passo e envia o formulário (convidou o vault@).
2. **Acesso confirmado**: quando o status vira "Acesso confirmado", à mão ou por um teste aprovado.

Sem nenhuma das chaves, nada é enviado e o histórico registra isso. No SendGrid, `EMAIL_REMETENTE` precisa ser um remetente verificado (Settings › Sender Authentication). No Resend, o remetente de teste `onboarding@resend.dev` só entrega para o dono da conta.

## Rodar localmente

```bash
npm install
cp .env.example .env.local   # preencha o que tiver
npm run dev                  # http://localhost:3000
```

Sem `DATABASE_URL`, o app usa um banco **em memória** (só para desenvolvimento; some ao reiniciar). Sem `YOUTUBE_API_KEY`, a busca de canais pede o link do canal.

## Subir na Vercel

1. **Importar o repositório**: vercel.com › Add New › Project › escolha `usedux/youtube-adsense`. O framework é detectado como Next.js; não precisa mudar build nem output.
2. **Banco**: no projeto, Storage › Create Database › **Neon** (Postgres) › conectar ao projeto. A integração cria `DATABASE_URL` em todos os ambientes.
3. **Tabelas**: o app cria sozinho na primeira consulta (`lib/schema.ts`, idempotente). Para criar à mão, cole `db/schema.sql` em Storage › Query (desligue Read-only) e rode.
4. **Variáveis de ambiente** (Settings › Environment Variables):

   | Variável | Obrigatória | Para quê |
   |---|---|---|
   | `DATABASE_URL` | sim (criada pela integração Neon) | Postgres |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | sim | login do `/admin` |
   | `AUTH_SECRET` | sim | assina o cookie de sessão (`openssl rand -hex 32`) |
   | `ADMIN_URL` | recomendada | endereço do admin (callback do Google e links dos e-mails) |
   | `SENDGRID_API_KEY` (ou `RESEND_API_KEY`) | recomendada | avisos por e-mail |
   | `SLACK_WEBHOOK_URL` | recomendada | avisos no canal #alert-youtube-adsense-connection |
   | `EMAIL_REMETENTE`, `NOTIFICAR_EMAILS` | não | remetente e destinatários dos avisos |
   | `HOST_TUTORIAL`, `URL_FORMULARIO` | não | subdomínio do tutorial |
   | `URL_CONTA` | não | endereço do portal nos links por e-mail (padrão: o endereço de onde a pessoa abriu + `/cnpj-forms-account`) |
   | `HOST_CONTA` | não | host próprio para o portal, se um dia quiserem um subdomínio |
   | `DRIVE_PASTA_ID`, `DRIVE_CONTA` | não | pasta e conta do Drive dos cadastros (padrões no `.env.example`) |
   | `YOUTUBE_API_KEY` | recomendada | busca de canais (YouTube Data API v3) |
   | `ADMIN_DOMINIOS` | não | domínios liberados no admin (padrão `wearedux.com`) |
   | `ADMIN_EMAILS` | não | donos do admin, separados por vírgula (padrão `lucashenning@wearedux.com`) |
   | `NEXT_PUBLIC_VAULT_EMAIL` | não | e-mail convidado (padrão `vault@wearedux.com`) |
   | `NETWORKS_CONHECIDAS` | não | sugestões de network, separadas por vírgula |

   `PAINEL_SENHA` não é mais usada. `PAINEL_SEGREDO` ainda vale no lugar de `AUTH_SECRET`.

### Login com Google

Google Cloud Console › APIs e serviços › Tela de consentimento OAuth › tipo **Interno** (só contas da DUX, sem revisão do Google) › Credenciais › Criar credenciais › ID do cliente OAuth › **Aplicativo da Web**. Em "URIs de redirecionamento autorizados", inclua `https://<endereco-do-admin>/api/auth/google/callback` (e `http://localhost:3000/api/auth/google/callback` para testar localmente).

5. **Deploy** e, depois, **domínio**: Settings › Domains › adicionar o endereço paralelo (ex.: `avaliacao.sejaanti.com.br`) e criar o CNAME indicado pela Vercel no DNS.

### Chave da YouTube Data API

Google Cloud Console › crie/escolha um projeto › APIs e serviços › Biblioteca › **YouTube Data API v3** › Ativar › Credenciais › Criar chave de API › restrinja a chave a essa API. A busca usa `search.list` (100 unidades por busca) e `channels.list`; a cota padrão é 10.000 unidades/dia, e as respostas ficam em cache por 1 h.

## Estrutura

```
app/
  page.tsx                  fluxo do criador
  tutorial/                 tutorial avulso
  cnpj-forms-account/       abertura de conta (PJ)
  admin/                    área administrativa (login Google + página)
  interno/                  redireciona para /admin
  api/auth/*                login e logout com Google
  api/canais                busca no YouTube
  api/networks              sugestões de network
  api/solicitacoes          grava o envio
  api/interno/*             status e testes (protegidas pelo middleware)
components/fluxo/           Fluxo.tsx (formulário), Tutorial.tsx, passos.ts e StudioMock.tsx (ilustrações)
components/interno/         Painel.tsx
lib/                        store (Postgres/memória), auth, google, notificar, acoes, validação, YouTube
lib/schema.ts               tabelas: solicitacoes, canais, testes, eventos, admins (db/schema.sql é a cópia em SQL)
scripts/migrate.mjs         aplica o schema
```

## Próximos passos

- E-mails para o criador (dados recebidos, acesso confirmado, sem acesso em 24 h): ainda não enviados pelo app.
- Monitor da caixa do vault@ (Gmail API) para casar convites com envios automaticamente.
- Extração do histórico do canal (exportação/relatórios do Studio ou API do YouTube Analytics) e armazenamento para os dashboards.
- Proteção extra do formulário público (captcha ou limite por IP) se houver abuso.
