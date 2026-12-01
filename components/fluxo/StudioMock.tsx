/**
 * Ilustrações animadas do YouTube Studio (CSS puro, ver .an-* em globals.css).
 * O HTML é montado como string porque os elementos são posicionados em % sobre a mesma
 * grade que o cursor animado percorre. Todo texto vindo de fora passa por esc().
 */
import { VAULT, iniciais } from "../icons";

export type TipoMock = "open" | "set" | "inv" | "role" | "sw" | "pm";

function esc(s: string) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

const CURSOR =
  '<svg class="cur" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2l15 9.2-6.6 1.5 3.8 7.3-2.6 1.3-3.8-7.3L4 18.6z" fill="#fff" stroke="#000" stroke-width="1.2" stroke-linejoin="round"/></svg>';

function menu(hl?: "cfg") {
  return (
    '<div class="side"></div>' +
    ["Painel", "Conteúdo", "Análises", "Comunidade", "Monetização"]
      .map((x, i) => `<span class="a" style="left:3%;top:${10 + i * 9}%;padding:.35em .6em">${x}</span>`)
      .join("") +
    `<span class="a${hl === "cfg" ? " hl cfg" : ""}" style="left:3%;top:83%;padding:.35em .6em">Configurações</span>`
  );
}

function html(kind: TipoMock, nome: string, cor: string, pessoa: string) {
  const n = esc(nome);
  switch (kind) {
    case "open":
      return (
        '<div class="bar"></div><div class="url"><span class="typ">studio.youtube.com</span></div>' +
        '<div class="content" style="position:absolute;inset:12% 0 0 0"><div class="side"></div>' +
        ["Painel", "Conteúdo", "Análises", "Comunidade", "Monetização"]
          .map((x, i) => `<span class="a${i === 0 ? " hl painel" : ""}" style="left:3%;top:${6 + i * 11}%;padding:.35em .6em">${x}</span>`)
          .join("") +
        '<span class="a" style="left:26%;top:7%;font-weight:600;font-size:1.3em">Painel do canal</span>' +
        `<span class="a" style="left:26%;top:20%;display:flex;align-items:center;gap:.5em"><span class="av" style="background:${cor};width:2em;height:2em;font-size:.8em">${esc(iniciais(nome))}</span>${n}</span>` +
        '<div class="ph" style="left:26%;top:36%;width:32%;height:46%"></div><div class="ph" style="left:62%;top:36%;width:32%;height:46%"></div></div>'
      );
    case "set":
      return (
        menu("cfg") +
        '<span class="a" style="left:26%;top:8%;font-weight:600;font-size:1.25em">Painel do canal</span><div class="ph" style="left:26%;top:22%;width:32%;height:55%"></div><div class="ph" style="left:62%;top:22%;width:32%;height:55%"></div>' +
        '<div class="modal" style="position:absolute;inset:0"><div class="dim"></div><div class="dlg" style="left:20%;top:8%;width:72%;height:84%"></div>' +
        '<span class="a" style="left:23%;top:12%;font-weight:600;font-size:1.15em">Configurações</span>' +
        ["Geral", "Canal", "Envio padrão", "Permissões", "Comunidade"]
          .map((x, i) => `<span class="a${i === 3 ? " hl perm" : ""}" style="left:22%;top:${22 + i * 9.5}%;padding:.35em .6em">${x}</span>`)
          .join("") +
        '<div class="panel" style="position:absolute;inset:0"><span class="a" style="left:43%;top:12.5%;font-weight:600">Permissões</span><span class="a pill inv" style="left:77%;top:11%;width:12%;height:8%">CONVIDAR</span>' +
        '<span class="a" style="left:43%;top:28%;color:var(--st-sub)">Nome</span><span class="a" style="left:76%;top:28%;color:var(--st-sub)">Acesso</span><span class="a" style="left:43%;top:38%">Você</span><span class="a" style="left:76%;top:38%">Proprietário</span></div></div>'
      );
    case "inv":
      return (
        menu() +
        '<div class="dim"></div><div class="dlg" style="left:22%;top:10%;width:56%;height:80%"></div>' +
        '<span class="a" style="left:26%;top:16%;font-weight:600;font-size:1.15em">Convidar</span>' +
        `<div class="a box em" style="left:26%;top:27%;width:48%;height:15%;padding:.4em .7em;display:flex;flex-direction:column;justify-content:center"><span style="color:var(--st-sub);font-size:.85em">E-mail</span><span><span class="typ">${esc(VAULT)}</span></span></div>` +
        '<div class="a box" style="left:26%;top:46%;width:48%;height:13%;padding:.4em .7em;display:flex;align-items:center;color:var(--st-sub)">Acesso: escolha no próximo passo</div>' +
        '<span class="a" style="left:52%;top:79%;color:var(--st-sub)">Cancelar</span><span class="a pill" style="left:63%;top:77%;width:11%;height:8%">Concluído</span>'
      );
    case "role":
      return (
        menu() +
        '<div class="bar" style="height:12%;background:var(--st-bg)"></div><span class="a pill save" style="left:83%;top:3%;width:10%;height:7%">SALVAR</span>' +
        '<div class="dim"></div><div class="dlg" style="left:22%;top:14%;width:56%;height:82%"></div>' +
        `<span class="a" style="left:26%;top:20%;font-weight:600">Convidar · ${esc(VAULT)}</span><span class="a" style="left:26%;top:30%;color:var(--st-sub)">Acesso</span>` +
        '<div style="position:absolute;left:26%;top:36%;width:48%;height:42%;background:var(--st-field);border-radius:4px"></div>' +
        ([["Gerente", 0], ["Editor", 0], ["Editor (limitado)", 0], ["Leitor", 1], ["Leitor (limitado)", 2]] as const)
          .map(
            ([r, k], i) =>
              `<span class="a${k === 1 ? " hl leitor" : ""}" style="left:27%;top:${38 + i * 8}%;width:46%;padding:.3em .6em;display:flex;justify-content:space-between;align-items:center;${k === 2 ? "color:var(--st-sub)" : ""}">${r}${k === 2 ? '<span class="tag">esconde a receita</span>' : ""}${k === 1 ? '<span class="tagok">escolha este</span>' : ""}</span>`,
          )
          .join("") +
        '<span class="a pill done" style="left:64%;top:84%;width:10%;height:7.5%">Concluído</span>'
      );
    case "sw":
      return (
        menu() +
        '<span class="a" style="left:26%;top:8%;font-weight:600;font-size:1.2em">Painel do canal</span><div class="ph" style="left:26%;top:22%;width:60%;height:55%"></div>' +
        `<span class="a av" style="left:90%;top:3%;width:6%;height:auto;aspect-ratio:1;background:#7a3cff;font-size:.9em">${esc(iniciais(pessoa || "Você"))}</span>` +
        '<div class="menu" style="position:absolute;inset:0"><div class="dlg" style="left:60%;top:14%;width:36%;height:42%"></div><span class="a" style="left:63%;top:19%;color:var(--st-sub)">Seu canal</span><span class="a hl" style="left:62%;top:27%;padding:.3em .6em">Trocar de conta</span><span class="a" style="left:63%;top:37%;color:var(--st-sub)">Configurações</span></div>' +
        `<div class="accts" style="position:absolute;inset:0"><div class="dlg" style="left:60%;top:14%;width:36%;height:42%"></div><span class="a" style="left:63%;top:19%;color:var(--st-sub)">Contas</span><span class="a" style="left:63%;top:27%">Conta pessoal</span><span class="a hl net" style="left:62%;top:36%;padding:.3em .6em">${n} · CMS</span></div>`
      );
    case "pm":
      return (
        menu() +
        `<div class="dim"></div><div class="dlg" style="left:22%;top:10%;width:62%;height:84%"></div><span class="a" style="left:26%;top:16%;font-weight:600">Convidar usuário · ${esc(VAULT)}</span>` +
        ([["Ver análises", "c1"], ["Ver receita e relatórios financeiros", "c2"], ["Gerenciar canais e conteúdo", ""], ["Direitos e Content ID", ""], ["Pagamentos", ""]] as const)
          .map(
            ([r, c], i) =>
              `<span class="a" style="left:27%;top:${27 + i * 10}%;display:flex;align-items:center;gap:.6em;${c ? "" : "color:var(--st-sub)"}"><span class="${c}" style="width:1.1em;height:1.1em;border-radius:2px;border:1.5px solid ${c ? "var(--lime)" : "#666"};display:inline-block"></span>${r}</span>`,
          )
          .join("") +
        '<span class="a pill go" style="left:73%;top:84%;width:10%;height:7.5%">Convidar</span>'
      );
  }
}

const CLASSE: Record<TipoMock, string> = { open: "an-open", set: "an-set", inv: "an-inv", role: "an-role", sw: "an-sw", pm: "an-pm" };

export function StudioMock({ tipo, nome, cor = "#ff0033", pessoa = "" }: { tipo: TipoMock; nome: string; cor?: string; pessoa?: string }) {
  return (
    <div className="mockwrap">
      <div className="mockhead">
        <span className="lbl">Como aparece no YouTube Studio</span>
        <span className="small">Ilustração animada</span>
      </div>
      <div
        className={`studio ${CLASSE[tipo]}`}
        role="img"
        aria-label="Ilustração do passo no YouTube Studio"
        dangerouslySetInnerHTML={{ __html: html(tipo, nome, cor, pessoa) + CURSOR + '<span class="ring"></span>' }}
      />
    </div>
  );
}
