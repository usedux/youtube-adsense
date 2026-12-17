# Tools

## HyperFrames (the editor)

HTML compositions rendered to MP4 by seeking a paused GSAP timeline. The CLI is pinned: `npx hyperframes@0.9.67`. Load these skills before working:

- `/hyperframes`: the render contract (clips, `data-start`/`data-duration`, `window.__timelines`, no CSS filters on footage).
- `/hyperframes-cli`: `check`, `snapshot --review`, `preview`, `render`.
- `/hyperframes-animation`, `/hyperframes-keyframes`: eases, punch-ins, holds.
- `/hyperframes-audio`, `/media-use`: placed sound and media treatments.

The HyperFrames desktop app opens the same project for hand edits (`npx hyperframes@0.9.67 preview`).

## Remotion

Not used here. HyperFrames covers this kind of film. If someone brings Remotion code, `/remotion-to-hyperframes` converts it.

## Capture rig (Playwright)

- Headless `chromium` channel, viewport 1920×1080, DSF 1, and `body{zoom:1.25}` so the 720px app column fills a 1080p frame.
- The CDP `Page.startScreencast` only sends frames when the page changes. `take.mjs` stretches each frame to the next timestamp, and `tpad` holds the last frame.
- Set `TMPDIR=$HOME/.cache/pw-cap-tmp`. A small `/tmp` quota crashes Chromium ("Target crashed", font_data_service "Disk quota exceeded").
- The cursor is a DOM overlay added by the init script, so moves are gliding `page.mouse.move` steps. `reveal()` scrolls smoothly before every move.
- Hide the Next dev badge (`nextjs-portal{display:none}`), which the init script already does.

## Sound

- No music by default. `build.py` mixes one `assets/sfx-mix.wav` with Python's standard library only: the logo sting, clicks, keystrokes, a soft "present" under each card, "lockon" on Copiar and on Dados recebidos, and whooshes at the intro, the second-channel jump and the outro.
- The WAVs in `kit/assets/sfx/` are short synthesized one-shots. Earshot (`earshot describe <wav>`) can check by ear what a sound reads as, if it is installed.
- Target: integrated loudness about −23 LUFS, true peak no higher than −1 dBTP. Measure with `ffmpeg -i out.mp4 -af ebur128=peak=true -f null -`.
