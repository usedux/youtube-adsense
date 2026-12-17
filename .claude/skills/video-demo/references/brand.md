# ANTI brand for video

Source of truth: the ANTI brandbook, https://brandbook.sejaanti.com.br (repo `usedux/anti-brandbook`; tokens in `brand-tokens.md`, logos in `assets/logo/`, logo intro in `anti_sign_intro/`). This app already follows it: `app/globals.css`, `public/anti-logo.svg`.

## Tokens

| Token | Value | Use |
|---|---|---|
| Green | `#E9FC00` | CTAs, highlights, impact backgrounds |
| Red | `#F61F3E` | accent, energy |
| Black | `#191919` | dark backgrounds, text on green |
| Off-white | `#F3F3F3` | light background |

Approved pairs: green text on black, black text on green, red on green, white on red, red on white.

- Display: **IBM Plex Sans** (titles). Text: **Inter**. Labels and data: **Roboto Mono**, uppercase, letter-spacing .1em.
- Radius 12px on cards, 8px on smaller elements.
- Brand lines: "A fintech da economia criativa", "Antecipamos o que já é seu."
- Tone: direct, anti-system, no corporate filler. Say "não" plainly.

## How the demo applies it

- **Intro:** the official ANTI logo animation (smile, globe, glitching lettering, red on `#151314`), rendered frame by frame from `anti_sign_intro/index.html` by `kit/tools/render-logo-intro.mjs`. The logo then shrinks up and the title appears: green Roboto Mono eyebrow, white IBM Plex title. The embedded sound in that page is silent, so `build.py` synthesizes the sting: a swell, glitch stutters, a pop when the globe appears and a low thump when the logo settles.
- **Highlight cards:** black `#191919` card, 12px radius, green left border, green Roboto Mono index, white IBM Plex title, Inter line.
- **Outro:** full green panel wipes up, black horizontal logo (`antibank-logohorizontal-nov25.svg`), "Antecipamos o que já é seu." in IBM Plex Sans 700, a red bar, "A fintech da economia criativa" in Roboto Mono.
- Text stays at least 28 px, and every line stays on screen for at least 0.5 s + 0.3 s per word (`hyperframes check` enforces both).
