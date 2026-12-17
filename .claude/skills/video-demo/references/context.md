# Product context

Read the repo `README.md` first. In short: ANTI advances YouTube revenue. The creator opens a link from the sales team, fills in their details and channels, answers 3 questions, and follows an animated step-by-step to give `vault@wearedux.com` temporary **Leitor** (read) access in YouTube Studio. The team checks access in `/admin`.

## Screens worth filming

| Route | What it shows | Code |
|---|---|---|
| `/?ref=<name>` | cover → welcome ("you got this link from the sales team") → details → channels (YouTube search, Principal/Cortes tags) → 3 questions → 4 animated Studio steps per channel → confirmation → affiliate network → "Dados recebidos" with protocol | `components/fluxo/Fluxo.tsx`, `StudioMock.tsx`, `passos.ts` |
| `/tutorial` | only the 4 invite steps, nothing saved | `components/fluxo/Tutorial.tsx` |
| `/cnpj-forms-account` | company account opening, autosave, documents to Drive | `components/conta/*` (needs Drive config; mock it before filming) |

Each `StudioMock` illustration loops for 7 s, so hold a tutorial step about 7 s to show its whole animation.

## Demo data in the kit

- Person: Marina Duarte, `marina@exemplo.com.br`, Duarte Produções Ltda.
- Channels (served by the mocked `/api/canais`): Marina na Cozinha (1.2 mi subscribers, Principal), Marina na Cozinha Cortes (386 mil, tagged Cortes automatically), Marina Viaja (54 mil, not added).
- Without `DATABASE_URL` the app uses an in-memory store, so submissions vanish when the server restarts.

## The first cut's story (chips)

01 O link vem do comercial · 02 Canais direto do YouTube · 03 Três perguntas rápidas · 04 Passo a passo animado · 05 Repete para cada canal · 06 Dados recebidos (acesso confirmado em até 24 h).
