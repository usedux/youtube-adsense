---
name: video-demo
description: Record a demo, tutorial or walkthrough video of this app (the ANTI channel evaluation flow, the standalone /tutorial, the /cnpj-forms-account portal) in the ANTI brand — a scripted Playwright take of the real app, edited in HyperFrames with an ANTI intro/outro, highlight cards and sound effects. Use when someone asks to "gravar um vídeo", "fazer um tutorial em vídeo", "vídeo demo para o comercial", "record a walkthrough", or to re-cut, re-time or re-brand one.
---

# ANTI video demo

The first cut (2026-12-17) is `anti-avaliacao-de-canal-demo-pt.mp4`: 1:41 at 1080p60, PT-BR, sound effects only. It shows the creator flow at `/?ref=comercial` from cover to "Dados recebidos", made for the sales team. Everything that made it is in `kit/`.

## 1. Ask first

Settle these with the person before you record (AskUserQuestion), then restate the plan in one line:

- **Which screens:** the full form (`/`), the standalone tutorial (`/tutorial`), the account-opening portal (`/cnpj-forms-account`), or a part of one. Never record `/admin` or anything with real creator data.
- **Who watches it:** sales team, creators, social media. This sets the length and how much text goes on screen.
- **Language:** PT-BR by default. The app UI only exists in PT-BR.
- **Format:** 16:9 1080p by default. 9:16 needs its own camera plan.
- **Sound:** sound effects only (no music) by default; music only when asked.
- **Demo data:** fictional people and channels only (the kit uses Marina Duarte, "Marina na Cozinha"). Never use a real creator's name or channel.

## 2. Build it

```bash
.claude/skills/video-demo/kit/setup.sh ../youtube-adsense-demo   # once: copies the kit, installs Playwright, fonts and the ANTI logo intro
npm run dev -- -p 3070                                           # in another terminal, from this repo; no .env needed (in-memory store)
cd ../youtube-adsense-demo
TMPDIR=$HOME/.cache/pw-cap-tmp npm run dry                      # screenshots per mark in capture/dry/
TMPDIR=$HOME/.cache/pw-cap-tmp npm run take                     # records assets/take.mp4 + assets/marks.json
npm run build && npm run check                                   # index.html + assets/sfx-mix.wav
npx hyperframes@0.9.67 snapshot --at 5,20,60,95 --no-end         # look before rendering
npx hyperframes@0.9.67 render --fps 60 --video-frame-format png -o renders/<name>.mp4
```

- `capture/take.mjs` drives the app in one run. It mocks `/api/canais` with fictional channels, injects a cursor, records with the CDP screencast, and logs `mark(name)` times plus every click and keystroke.
- `build.py` holds the edit: segments `(id, src_in, src_out, rate)` written as `S(mark, offset)`, the camera moves, the numbered highlight cards (`CHIPS`) and the sound cues. Every logged click and keystroke inside a kept segment gets a synthesized click or key sound. Change the timing here, never in `index.html`.
- `compositions/intro.html` and `outro.html` hold the brand scenes. Their copy is in the composition variables.

## 3. Pointers

- Brand: [references/brand.md](references/brand.md)
- Product context and demo data: [references/context.md](references/context.md)
- Tools, capture rig and its known problems: [references/tools.md](references/tools.md)
- HyperFrames rules: load `/hyperframes` before editing compositions, and `/hyperframes-cli` for check, snapshot and render.
