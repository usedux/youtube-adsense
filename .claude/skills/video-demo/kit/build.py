#!/usr/bin/env python3
import array
import json
import math
import random
import wave

TAKE = "assets/take.mp4"
_m = json.load(open("assets/marks.json"))
M = {k: v + _m["offset"] for k, v in _m["marks"].items()}
EVENTS = _m["events"]
SR = 48000


def S(name, d=0.0):
    return round(M[name] + d, 3)


def clicks_before(name, k):
    return round([t for kind, t in EVENTS if kind == "click" and t < M[name]][-k] + _m["offset"], 3)


INTRO = 6.0
OUTRO = 5.4
OUTRO_OVERLAP = 0.6
XF = 0.22

SEGMENTS = [
    ("capa", S("start", 0.7), S("dados", -0.2), 1.5),
    ("dados", S("dados", -0.2), S("canais", -0.2), 1.8),
    ("canais", S("canais", -0.2), S("perguntas", -0.2), 1.7),
    ("perguntas", S("perguntas", -0.2), S("c1p1", -0.15), 2.1),
    ("c1p1", S("c1p1", -0.15), S("c1p1mock", 3.4), 1.45),
    ("c1p1b", clicks_before("c1p2", 2) - 0.9, S("c1p2", -0.15), 1.45),
    ("c1p2", S("c1p2", -0.15), S("c1p2mock", 4.4), 1.45),
    ("c1p2b", clicks_before("c1p3", 2) - 0.9, S("c1p3", -0.15), 1.45),
    ("c1p3", S("c1p3", -0.15), S("c1p3mock", 3.0), 1.45),
    ("c1p3b", clicks_before("c1p4", 2) - 0.9, S("c1p4", -0.15), 1.45),
    ("c1p4", S("c1p4", -0.15), S("c1p4mock", 4.6), 1.45),
    ("c1p4b", clicks_before("c2p1", 2) - 0.9, S("c2p1", -0.15), 1.45),
    ("c2", S("c2p1", -0.15), S("confirmar", -0.2), 4.2),
    ("confirmar", S("confirmar", -0.2), S("afiliados", -0.2), 1.5),
    ("afiliados", S("afiliados", -0.2), S("recebido", -0.25), 1.5),
    ("recebido", S("recebido", -0.25), S("end", 0.2), 1.2),
]
assert all(a < b <= SEGMENTS[i + 1][1] for i, (_, a, b, _r) in enumerate(SEGMENTS[:-1])), "segments overlap"

timeline = {}
t = INTRO - 0.7
for i, (sid, a, b, rate) in enumerate(SEGMENTS):
    dur = (b - a) / rate
    last = i == len(SEGMENTS) - 1
    timeline[sid] = dict(start=round(t, 3), src=a, srcOut=b, rate=rate, dur=round(dur + (OUTRO_OVERLAP if last else XF), 3))
    t += dur
OUTRO_START = round(t - OUTRO_OVERLAP, 3)
TOTAL = round(OUTRO_START + OUTRO, 2)


def at(sid, src):
    s = timeline[sid]
    return round(s["start"] + (src - s["src"]) / s["rate"], 3)


def out_time(src):
    for sid, a, b, _r in SEGMENTS:
        if a <= src < b:
            return at(sid, src)
    return None


CAMERA = [
    (at("capa", S("capa", -0.4)), 1.18, 960, 560, 0.9, "power2.inOut"),
    (at("capa", S("boasvindas", -0.3)), 1.0, 960, 540, 0.5, "power2.inOut"),
    (at("capa", S("boasvindas", 1.0)), 1.25, 960, 470, 0.7, "power3.inOut"),
    (at("capa", S("dados", -1.6)), 1.0, 960, 540, 0.5, "power2.inOut"),
    (at("dados", S("dados", 0.4)), 1.3, 960, 360, 0.6, "power3.inOut"),
    (at("dados", S("dados-ok", 0.3)), 1.0, 960, 540, 0.5, "power2.inOut"),
    (at("canais", S("busca", -0.6)), 1.3, 960, 720, 0.6, "power3.inOut"),
    (at("canais", S("adicionados", 2.4)), 1.0, 960, 540, 0.5, "power2.inOut"),
    (at("c1p3", S("c1copiar", -0.9)), 1.35, 960, 330, 0.5, "power3.inOut"),
    (at("c1p3", S("c1p3mock", -0.6)), 1.0, 960, 540, 0.5, "power2.inOut"),
    (at("confirmar", S("confirmar", 0.6)), 1.22, 960, 640, 0.6, "power3.inOut"),
    (at("confirmar", S("afiliados", -0.9)), 1.0, 960, 540, 0.4, "power2.inOut"),
    (at("recebido", S("recebido", 0.4)), 1.28, 960, 300, 0.7, "power3.inOut"),
    (at("recebido", S("timeline", -0.5)), 1.28, 960, 520, 0.7, "power3.inOut"),
    (at("recebido", S("resumo", -0.6)), 1.25, 960, 860, 0.8, "power3.inOut"),
]

CHIPS = [
    ("chip1", "01", "O link vem do comercial", "Cada envio fica com o nome de quem mandou", at("capa", S("boasvindas", 0.4)), 3.4),
    ("chip2", "02", "Canais direto do YouTube", "Principal e cortes, juntos na avaliação", at("canais", S("busca", 0.2)), 3.6),
    ("chip3", "03", "Três perguntas rápidas", "Os planos do criador para os próximos meses", at("perguntas", S("perguntas", 1.0)), 3.2),
    ("chip4", "04", "Passo a passo animado", "Acesso de Leitor no YouTube Studio", at("c1p1", S("c1p1", 1.2)), 3.4),
    ("chip5", "05", "Repete para cada canal", "O criador nunca perde o fio", at("c2", S("c2p1", 1.0)), 3.0),
    ("chip6", "06", "Dados recebidos", "Acesso confirmado em até 24 h", at("recebido", S("recebido", 0.3)), 2.6),
]

INTRO_COPY = {"eyebrow": "Avaliação de canal", "title": "Receita do YouTube, proposta da ANTI", "line": "O passo a passo do criador"}
OUTRO_COPY = {"line": "Antecipamos o que já é seu.", "sub": "A fintech da economia criativa"}


def read_wav(path):
    with wave.open(path) as w:
        assert w.getframerate() == SR and w.getnchannels() == 2 and w.getsampwidth() == 2, path
        a = array.array("h")
        a.frombytes(w.readframes(w.getnframes()))
        return a


def synth(seconds, fn):
    n = int(SR * seconds)
    a = array.array("h", [0] * (2 * n))
    for i in range(n):
        v = int(max(-1.0, min(1.0, fn(i / SR))) * 32767)
        a[2 * i] = a[2 * i + 1] = v
    return a


rnd = random.Random(7)
NOISE = [rnd.uniform(-1, 1) for _ in range(SR // 10)]
CLICK = synth(0.06, lambda t: 0.55 * math.exp(-t * 160) * math.sin(2 * math.pi * 1900 * t) + 0.35 * math.exp(-t * 420) * NOISE[int(t * SR)])
KEY = synth(0.035, lambda t: 0.3 * math.exp(-t * 300) * NOISE[int(t * SR) + 3000] + 0.12 * math.exp(-t * 220) * math.sin(2 * math.pi * 3100 * t))
LIB = {k: read_wav(f"assets/sfx/{k}.wav") for k in ["whoosh-a", "whoosh-b", "whoosh-c", "lockon", "present", "burst", "insert"]}
GLITCHES = [(0.27 + 0.045 * k + rnd.uniform(-0.012, 0.012), rnd.choice([220, 330, 440, 660, 880]), rnd.uniform(0.012, 0.03)) for k in range(12)]


def sting(t):
    v = 0.25 * min(1.0, t / 0.3) * math.exp(-max(0.0, t - 0.3) * 9) * NOISE[int(t * SR) % len(NOISE)] * (0.4 + 0.6 * math.sin(2 * math.pi * 3 * t) ** 2)
    for g0, f, d in GLITCHES:
        if g0 <= t < g0 + d:
            v += 0.32 * (1 if math.sin(2 * math.pi * f * (t - g0)) > 0 else -1) * (1 - (t - g0) / d)
    if t >= 0.67:
        u = t - 0.67
        v += 0.35 * math.exp(-u * 30) * math.sin(2 * math.pi * (1200 - 500 * u) * u)
    if t >= 0.9:
        u = t - 0.9
        v += 0.8 * math.exp(-u * 7) * math.sin(2 * math.pi * (62 + 40 * math.exp(-u * 25)) * u) + 0.25 * math.exp(-u * 200) * NOISE[int(u * SR) % len(NOISE)]
    return v


LIB["anti-intro"] = synth(1.9, sting)
LIB["click"] = CLICK
LIB["key"] = KEY

cues = [("anti-intro", 0.0, 0.3), ("whoosh-a", INTRO - 0.85, 0.9)]
for kind, src in EVENTS:
    o = out_time(src)
    if o is not None:
        cues.append(("click", o, 0.5) if kind == "click" else ("key", o, 0.35))
for _cid, _i, _t, _l, st, _h in CHIPS:
    cues.append(("present", st - 0.05, 0.35))
cues += [
    ("lockon", at("c1p3", S("c1copiar", -0.02)), 0.8),
    ("whoosh-b", timeline["c2"]["start"] - 0.15, 0.6),
    ("lockon", at("recebido", S("recebido", 0.0)), 1.0),
    ("insert", at("recebido", S("recebido", 0.05)), 0.5),
    ("whoosh-c", OUTRO_START - 0.1, 1.0),
    ("burst", OUTRO_START + 1.1, 0.4),
]

mix = array.array("i", [0] * (2 * int(SR * (TOTAL + 1))))
for name, st, vol in cues:
    src = LIB[name]
    o = 2 * int(st * SR)
    for i in range(min(len(src), len(mix) - o)):
        mix[o + i] += int(src[i] * vol)
peak = max(1, max(abs(v) for v in mix))
gain = 0.89 * 32767 / peak
with wave.open("assets/sfx-mix.wav", "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(array.array("h", (int(v * gain) for v in mix)).tobytes())

videos = "\n".join(
    f'      <video id="v-{sid}" class="clip take" src="{TAKE}" muted playsinline data-start="{s["start"]}" data-duration="{s["dur"]}" data-media-start="{s["src"]}" data-playback-rate="{s["rate"]}" data-track-index="{2 + i % 2}" style="z-index:{1 + i}"></video>'
    for i, (sid, s) in enumerate(timeline.items())
)

chips_html = "\n".join(
    f'''    <div id="{cid}" class="clip chip" data-start="{round(st, 3)}" data-duration="{hold}" data-track-index="10">
      <div class="chip-in">
        <span class="chip-idx">{idx}</span>
        <span class="chip-title" data-var-text="{cid}-title">{title}</span>
        <span class="chip-line" data-var-text="{cid}-line">{line}</span>
      </div>
    </div>'''
    for cid, idx, title, line, st, hold in CHIPS
)


def attr_json(v):
    return json.dumps(v, ensure_ascii=False).replace("'", "&#39;")


variables = []
for cid, idx, title, line, *_r in CHIPS:
    variables.append({"id": f"{cid}-title", "type": "string", "label": f"Destaque {idx} · título", "default": title})
    variables.append({"id": f"{cid}-line", "type": "string", "label": f"Destaque {idx} · linha", "default": line})

FONTS = "\n".join(
    f'      @font-face {{ font-family: "{fam}"; src: url("assets/fonts/{file}-latin-{w}-normal.woff2") format("woff2"); font-weight: {w}; }}'
    for fam, file, weights in [("IBM Plex Sans", "ibm-plex-sans", [400, 500, 600, 700]), ("Inter", "inter", [400, 500, 600, 700]), ("Roboto Mono", "roboto-mono", [400, 500])]
    for w in weights
)

html = f'''<!doctype html>
<html lang="pt-BR" data-composition-variables='{attr_json(variables)}'>
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=1920, height=1080" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
{FONTS}
      :root {{ --anti-green: #e9fc00; --anti-red: #f61f3e; --anti-black: #191919; --anti-bg: #f3f3f3; }}
      * {{ margin: 0; padding: 0; box-sizing: border-box; }}
      html, body {{ width: 1920px; height: 1080px; overflow: hidden; background: #000; }}
      #root {{ position: relative; width: 1920px; height: 1080px; overflow: hidden; }}
      #cam {{ position: absolute; inset: 0; transform-origin: 50% 50%; will-change: transform; }}
      .take {{ position: absolute; left: 0; top: 0; width: 1920px; height: 1080px; object-fit: cover; }}
      #logo-ground {{ position: absolute; inset: 0; background: #151314; z-index: 40; }}
      #logo-wrap {{ position: absolute; left: 545px; top: 0; width: 831px; height: 1080px; z-index: 41;
        -webkit-mask: radial-gradient(closest-side, #000 72%, transparent 100%); mask: radial-gradient(closest-side, #000 72%, transparent 100%); }}
      #logo {{ width: 100%; height: 100%; object-fit: cover; }}
      .chip {{ position: absolute; left: 120px; bottom: 96px; z-index: 20; }}
      .chip-in {{
        display: grid; grid-template-columns: auto 1fr; column-gap: 22px; row-gap: 6px; align-items: baseline;
        padding: 22px 34px 24px 24px; background: var(--anti-black); border-radius: 12px;
        border-left: 6px solid var(--anti-green); box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
      }}
      .chip-idx {{ grid-row: span 2; font: 500 30px/1 "Roboto Mono", monospace; color: var(--anti-green); letter-spacing: 0.1em; }}
      .chip-title {{ font: 600 44px/1.05 "IBM Plex Sans", sans-serif; color: #fff; letter-spacing: -0.01em; white-space: nowrap; }}
      .chip-line {{ font: 400 29px/1.3 "Inter", sans-serif; color: rgba(243, 243, 243, 0.78); white-space: nowrap; }}
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1920" data-height="1080">
    <div id="cam">
{videos}
    </div>
{chips_html}
    <div id="logo-ground" class="clip" data-start="0" data-duration="{INTRO}" data-track-index="0"></div>
    <div id="logo-wrap"><video id="logo" class="clip" src="assets/brand/anti-logo-intro.mp4" muted playsinline data-start="0" data-duration="{INTRO}" data-track-index="1"></video></div>
    <div id="intro" data-composition-id="intro" data-composition-src="compositions/intro.html" data-variable-values='{attr_json(INTRO_COPY)}' data-start="0" data-duration="{INTRO}" data-track-index="11" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:42"></div>
    <div id="outro" data-composition-id="outro" data-composition-src="compositions/outro.html" data-variable-values='{attr_json(OUTRO_COPY)}' data-start="{OUTRO_START}" data-duration="{OUTRO}" data-track-index="12" data-track-kind="graphics" data-width="1920" data-height="1080" style="z-index:50"></div>
    <audio id="sfx" src="assets/sfx-mix.wav" data-start="0" data-duration="{TOTAL}" data-volume="1" data-track-index="20"></audio>
    </div>
    <script>
      const CAMERA = {json.dumps(CAMERA)};
      const CHIPS = {json.dumps([[c[0], round(c[4], 3), c[5]] for c in CHIPS])};
      const CUTS = {json.dumps([s["start"] for s in list(timeline.values())[1:]])};
      const xy = (s, fx, fy) => [
        Math.max(-(s - 1) * 960, Math.min((s - 1) * 960, -(fx - 960) * s)),
        Math.max(-(s - 1) * 540, Math.min((s - 1) * 540, -(fy - 540) * s)),
      ];
      const tl = gsap.timeline({{ paused: true }});
      tl.set("#cam", {{ scale: 1, x: 0, y: 0 }}, 0);
      for (const [t, s, fx, fy, d, ease] of CAMERA) {{
        const [x, y] = xy(s, fx, fy);
        tl.to("#cam", {{ scale: s, x, y, duration: d, ease }}, t);
      }}
      document.querySelectorAll(".take").forEach((v, i) => {{
        if (i) tl.fromTo(v, {{ opacity: 0 }}, {{ opacity: 1, duration: {XF}, ease: "none" }}, CUTS[i - 1]);
      }});

      tl.set("#logo-wrap", {{ scale: 1, y: 0, opacity: 1 }}, 0);
      tl.to("#logo-wrap", {{ scale: 0.5, y: -250, duration: 0.7, ease: "power3.inOut" }}, 2.55);
      tl.to("#logo-wrap", {{ opacity: 0, scale: 0.46, duration: 0.4, ease: "power2.in" }}, {INTRO - 1.0});
      tl.fromTo("#logo-ground", {{ opacity: 1 }}, {{ opacity: 0, duration: 0.5, ease: "power2.inOut" }}, {INTRO - 0.7});

      for (const [id, t, hold] of CHIPS) {{
        const el = "#" + id + " .chip-in";
        tl.fromTo(el, {{ opacity: 0, x: -40 }}, {{ opacity: 1, x: 0, duration: 0.34, ease: "expo.out" }}, t);
        tl.to(el, {{ opacity: 0, x: -20, duration: 0.22, ease: "power2.in" }}, t + hold - 0.26);
      }}

      window.__timelines = window.__timelines || {{}};
      window.__timelines["main"] = tl;
    </script>
  </body>
</html>
'''

open("index.html", "w").write(html)
print(json.dumps({"total": TOTAL, "outroStart": OUTRO_START, "cues": len(cues), "segments": {k: [v["start"], v["dur"]] for k, v in timeline.items()}}, indent=1))
