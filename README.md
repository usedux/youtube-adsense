# youtube-adsense · Avaliação de Canal ANTI

MVP da DUX para antecipação de receita do YouTube. O criador entra por um link do time comercial, informa seus dados e canais, responde 3 perguntas e, num passo a passo animado, dá **acesso temporário de leitura** ao YouTube Studio para `vault@wearedux.com`. A equipe acompanha os envios e registra os testes de acesso num painel interno.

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

## Painel interno (`/interno`)

Protegido por senha (`PAINEL_SENHA`) com cookie assinado (`PAINEL_SEGREDO`, 12 h).

- Lista de envios com detalhes, respostas e status (Aguardando convite, Convite recebido, Acesso confirmado, Sem acesso, Proposta enviada).
- Registro de **teste de acesso do vault@** com 5 checagens: convite no Gmail, convite aceito, aba Receita visível, histórico e relatórios, sem poder de administrar. Teste aprovado ou reprovado atualiza o status do envio.

> Aprendizado de 30/11/2026: em Gerente de conteúdo (CMS), convite aceito **não garante** que a receita aparece. Sempre confira a aba Receita no Analytics.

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
3. **Criar as tabelas** (uma vez, e de novo se o `db/schema.sql` mudar):
   ```bash
   npx vercel env pull .env.local   # traz a DATABASE_URL
   node --env-file=.env.local scripts/migrate.mjs
   ```
4. **Variáveis de ambiente** (Settings › Environment Variables):

   | Variável | Obrigatória | Para quê |
   |---|---|---|
   | `DATABASE_URL` | sim (criada pela integração Neon) | Postgres |
   | `PAINEL_SENHA` | sim | senha do painel interno |
   | `PAINEL_SEGREDO` | sim | assina o cookie do painel (`openssl rand -hex 32`) |
   | `YOUTUBE_API_KEY` | recomendada | busca de canais (YouTube Data API v3) |
   | `NEXT_PUBLIC_VAULT_EMAIL` | não | e-mail convidado (padrão `vault@wearedux.com`) |
   | `NETWORKS_CONHECIDAS` | não | sugestões de network, separadas por vírgula. Aparecem para quem digita no formulário público. |

5. **Deploy** e, depois, **domínio**: Settings › Domains › adicionar o endereço paralelo (ex.: `avaliacao.sejaanti.com.br`) e criar o CNAME indicado pela Vercel no DNS.

### Chave da YouTube Data API

Google Cloud Console › crie/escolha um projeto › APIs e serviços › Biblioteca › **YouTube Data API v3** › Ativar › Credenciais › Criar chave de API › restrinja a chave a essa API. A busca usa `search.list` (100 unidades por busca) e `channels.list`; a cota padrão é 10.000 unidades/dia, e as respostas ficam em cache por 1 h.

## Estrutura

```
app/
  page.tsx                  fluxo do criador
  interno/                  painel (login + página)
  api/canais                busca no YouTube
  api/networks              sugestões de network
  api/solicitacoes          grava o envio
  api/interno/*             login, logout, status, testes (protegidas pelo middleware)
components/fluxo/           Fluxo.tsx (telas) e StudioMock.tsx (ilustrações animadas)
components/interno/         Painel.tsx
lib/                        store (Postgres/memória), auth, validação, YouTube
db/schema.sql               tabelas: solicitacoes, canais, testes
scripts/migrate.mjs         aplica o schema
```

## Próximos passos

- E-mails transacionais (dados recebidos, acesso confirmado, sem acesso em 24 h): ainda não enviados pelo app.
- Monitor da caixa do vault@ (Gmail API) para casar convites com envios automaticamente.
- Extração do histórico do canal (exportação/relatórios do Studio ou API do YouTube Analytics) e armazenamento para os dashboards.
- Proteção extra do formulário público (captcha ou limite por IP) se houver abuso.
