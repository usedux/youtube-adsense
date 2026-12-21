import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const MODE = process.argv[2] ?? "dry";
const APP = process.env.APP ?? "http://localhost:3070";
const HERE = new URL(".", import.meta.url).pathname;
const OUT = `${HERE}${MODE}/`;
const ASSETS = `${HERE}../assets/`;

const CANAIS = [
  { channelId: "UCdemo0000000000000000001", nome: "Marina na Cozinha", handle: "@marinanacozinha", thumb: null, inscritos: 1240000, videos: 612 },
  { channelId: "UCdemo0000000000000000002", nome: "Marina na Cozinha Cortes", handle: "@marinacortes", thumb: null, inscritos: 386000, videos: 1980 },
  { channelId: "UCdemo0000000000000000003", nome: "Marina Viaja", handle: "@marinaviaja", thumb: null, inscritos: 54000, videos: 88 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

rmSync(OUT, { recursive: true, force: true });
mkdirSync(`${OUT}frames`, { recursive: true });

const browser = await chromium.launch({ headless: true, channel: "chromium", args: ["--hide-scrollbars"] });
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1, locale: "pt-BR" });
await ctx.route("**/api/canais**", (route) => route.fulfill({ json: { canais: CANAIS } }));
await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: APP });
await ctx.addInitScript(() => {
  const style = () => {
    const s = document.createElement("style");
    s.textContent = "body{zoom:1.25} nextjs-portal{display:none!important} *{caret-color:transparent} #rec-cursor{position:fixed;left:0;top:0;width:26px;height:26px;margin:-4px 0 0 -4px;z-index:2147483647;pointer-events:none}";
    document.head.appendChild(s);
    const c = document.createElement("div");
    c.id = "rec-cursor";
    c.innerHTML = '<svg width="26" height="26" viewBox="0 0 26 26"><path d="M4 3 L4 21 L9 16.5 L12.5 24 L15.5 22.6 L12 15.2 L19 15.2 Z" fill="#fff" stroke="#000" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    const place = (x, y) => (c.style.transform = `translate(${x}px, ${y}px)`);
    place(-50, -50);
    addEventListener("mousemove", (e) => place(e.clientX, e.clientY), true);
    addEventListener("mousedown", () => (c.firstChild.style.transform = "scale(.86)"), true);
    addEventListener("mouseup", () => (c.firstChild.style.transform = ""), true);
  };
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", style);
  else style();
});

const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
let mouse = { x: 960, y: 540 };
let t0Wall = null;
const now = () => (t0Wall === null ? 0 : Math.round((Date.now() / 1000 - t0Wall) * 1000) / 1000);
const marks = {};
const events = [];

const mark = async (name) => {
  if (MODE === "dry") await page.screenshot({ path: `${OUT}${String(Object.keys(marks).length).padStart(2, "0")}-${name}.png` });
  marks[name] = now();
  console.log(`mark ${name} ${marks[name]}`);
};

async function glide(x, y, ms = 650) {
  const n = Math.max(1, Math.round(ms / 16));
  const from = mouse;
  for (let i = 1; i <= n; i++) {
    const k = i / n, e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    await page.mouse.move(from.x + (x - from.x) * e, from.y + (y - from.y) * e);
    await sleep(16);
  }
  mouse = { x, y };
}
async function reveal(locator, block = "center") {
  const off = await locator.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top < 70 || r.bottom > innerHeight - 10; });
  if (!off) return;
  await locator.evaluate((el, block) => el.scrollIntoView({ behavior: "smooth", block }), block);
  await sleep(750);
}
async function toTop() {
  await page.evaluate(() => scrollTo({ top: 0, behavior: "smooth" }));
  await sleep(650);
}
async function moveTo(locator, { dx = 0.5, dy = 0.5, ms } = {}) {
  await reveal(locator);
  await sleep(80);
  const b = await locator.boundingBox();
  if (!b) throw new Error("no box");
  await glide(b.x + b.width * dx, b.y + b.height * dy, ms);
  await sleep(140);
}
async function click(locator, opts) {
  await moveTo(locator, opts);
  events.push(["click", now()]);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
  await sleep(280);
}
async function typeSlow(text, ms = 95) {
  for (const ch of text) {
    events.push(["key", now()]);
    await page.keyboard.type(ch);
    await sleep(ms);
  }
}
const btn = (name) => page.getByRole("button", { name, exact: true });
const field = async (id, text) => {
  await click(page.locator(`#${id}`));
  await typeSlow(text);
  await sleep(350);
};

const frames = [];
let t0 = null;
cdp.on("Page.screencastFrame", async ({ data, metadata, sessionId }) => {
  await cdp.send("Page.screencastFrameAck", { sessionId });
  t0 ??= metadata.timestamp;
  const file = `${OUT}frames/${String(frames.length).padStart(6, "0")}.jpg`;
  writeFileSync(file, Buffer.from(data, "base64"));
  frames.push({ file, t: metadata.timestamp - t0 });
});

await page.goto(`${APP}/?ref=comercial`, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await sleep(1500);
await page.mouse.move(960, 760);
mouse = { x: 960, y: 760 };
if (MODE === "take") {
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1080, everyNthFrame: 1 });
  while (t0 === null) await sleep(20);
}
t0Wall = Date.now() / 1000;
await sleep(500);
await mark("start");

await sleep(1600);
await mark("capa");
await click(btn("Iniciar"));
await page.getByText("Vamos entender a receita do seu canal").waitFor();
await mark("boasvindas");
await sleep(1200);
await moveTo(page.getByText("O que vamos ler"), { dx: 0.2 });
await sleep(2600);
await moveTo(page.getByText("Não alteramos nada"), { dx: 0.3 });
await sleep(1800);
await click(btn("Começar"));

await page.getByText("Quem está pedindo a avaliação?").waitFor();
await mark("dados");
await sleep(900);
await field("nome", "Marina Duarte");
await field("email", "marina@exemplo.com.br");
await field("empresa", "Duarte Produções Ltda.");
await mark("dados-ok");
await sleep(700);
await click(btn("Continuar"));

await page.getByText("Quais canais vamos avaliar?").waitFor();
await mark("canais");
await sleep(1300);
await click(page.locator("#q"));
await typeSlow("Marina na Cozinha", 85);
await page.locator(".results").waitFor();
await sleep(500);
await mark("busca");
await sleep(1200);
const resRow = (nome) => page.locator(".results .res").filter({ has: page.getByText(nome, { exact: true }) });
await click(resRow("Marina na Cozinha").getByRole("button", { name: "+ Adicionar" }));
await sleep(700);
await click(resRow("Marina na Cozinha Cortes").getByRole("button", { name: "+ Adicionar" }));
await sleep(500);
const added = page.locator(".added");
await moveTo(added, { dx: 0.82, dy: 0.5 });
await mark("adicionados");
await sleep(2600);
await click(btn("Continuar"));

await page.getByText("Três perguntas rápidas").waitFor();
await mark("perguntas");
await sleep(1200);
await click(page.getByRole("radio", { name: "Sim, toda" }));
await sleep(500);
await click(page.getByRole("radio", { name: "A mesma" }));
await sleep(400);
await click(page.locator("#novo"));
await typeSlow("Série semanal a partir de janeiro", 70);
await sleep(400);
await click(page.getByRole("radio", { name: "Sim", exact: true }));
await page.locator("#evento").waitFor();
await click(page.locator("#evento"));
await typeSlow("Festas de fim de ano", 70);
await mark("perguntas-ok");
await sleep(900);
await click(btn("Continuar"));

for (const [ch, nome] of [[1, "Marina na Cozinha"], [2, "Marina na Cozinha Cortes"]]) {
  for (let s = 1; s <= 4; s++) {
    await page.locator(".studio").first().waitFor();
    await sleep(250);
    await toTop();
    await mark(`c${ch}p${s}`);
    if (ch === 1) await sleep(1300);
    const dwell = ch === 1 ? 7000 : 1800;
    if (s === 3) {
      await sleep(ch === 1 ? 900 : 300);
      await click(page.getByRole("button", { name: /^(Copiar|Copiado)$/ }));
      await mark(`c${ch}copiar`);
      if (ch === 1) {
        await sleep(900);
        await moveTo(page.locator(".studio").first(), { dx: 0.6, dy: 0.3 });
        await mark(`c${ch}p${s}mock`);
      }
      await sleep(dwell - 1200);
    } else {
      if (ch === 1) await moveTo(page.locator(".studio").first(), { dx: 0.92, dy: 0.12 });
      await mark(`c${ch}p${s}mock`);
      await sleep(dwell);
    }
    await click(page.getByRole("checkbox").first());
    await sleep(ch === 1 ? 600 : 300);
    const next = s < 4 ? "Continuar" : ch === 1 ? `Próximo canal: Marina na Cozinha Cortes` : "Concluir passo a passo";
    await click(btn(next));
    await sleep(400);
  }
}

await page.getByText("O convite foi enviado em cada canal?").waitFor();
await mark("confirmar");
await sleep(1500);
for (const cb of await page.getByRole("checkbox").all()) {
  await click(cb, { dx: 0.06 });
  await sleep(300);
}
await sleep(700);
await click(btn("Continuar"));

await page.getByText("Você também tem uma network de afiliados?").waitFor();
await mark("afiliados");
await sleep(1600);
await click(page.getByRole("radio", { name: "Não tenho" }));
await sleep(600);
await click(btn("Enviar"));

await page.getByText("Dados recebidos com sucesso").waitFor();
await sleep(300);
await mark("recebido");
await sleep(2400);
await moveTo(page.getByText("O que acontece agora"), { dx: 0.2 });
await mark("timeline");
await sleep(2600);
await moveTo(page.getByText("Resumo", { exact: true }), { dx: 0.1 });
await mark("resumo");
await sleep(3000);
await mark("end");
await sleep(600);

if (MODE !== "take") {
  writeFileSync(`${OUT}marks.json`, JSON.stringify({ marks, events }, null, 1));
  await browser.close();
  process.exit(0);
}
await cdp.send("Page.stopScreencast");
await browser.close();

const size = execFileSync("identify", ["-format", "%wx%h", frames[0].file]).toString();
if (size !== "1920x1080") throw new Error(`screencast frames are ${size}, not 1920x1080`);
const lines = [];
for (let i = 0; i < frames.length; i++) {
  const d = i + 1 < frames.length ? frames[i + 1].t - frames[i].t : 1 / 60;
  lines.push(`file '${frames[i].file}'`, `duration ${Math.max(d, 0.001).toFixed(4)}`);
}
lines.push(`file '${frames.at(-1).file}'`);
writeFileSync(`${OUT}frames.txt`, lines.join("\n"));
const take = `${ASSETS}take.mp4`;
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", `${OUT}frames.txt`, "-vf", "scale=1920:1080:flags=lanczos,fps=60,tpad=stop_mode=clone:stop_duration=5", "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", take]);
writeFileSync(`${ASSETS}marks.json`, JSON.stringify({ offset: 0, marks, events }, null, 1));
console.log(JSON.stringify({ take, frames: frames.length, seconds: frames.at(-1).t, marks }));
