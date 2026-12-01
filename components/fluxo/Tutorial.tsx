"use client";

import { useRef, useState } from "react";
import { Topo } from "../Topo";
import { StudioMock } from "./StudioMock";
import { passosDe } from "./passos";
import { IconInfo, IconNo, IconOk, IconTick, IconWarn, VAULT, corDe } from "../icons";

/**
 * Tutorial avulso: só o passo a passo para dar acesso de leitura ao vault@,
 * sem formulário. Serve para mandar a quem já preencheu os dados ou só quer ver como é.
 */
type Modo = "canais" | "network";
type Tela = "inicio" | "passo" | "fim";

export function Tutorial({ urlFormulario }: { urlFormulario: string | null }) {
  const [tela, setTela] = useState<Tela>("inicio");
  const [modo, setModo] = useState<Modo>("canais");
  const [nome, setNome] = useState("");
  const [i, setI] = useState(0);
  const [feitos, setFeitos] = useState<boolean[]>([false, false, false, false]);
  const [copiado, setCopiado] = useState(false);
  const vaultRef = useRef<HTMLElement>(null);

  const alvo = nome.trim() || (modo === "network" ? "sua network" : "seu canal");
  const passos = passosDe(modo, alvo);
  const p = passos[i];
  const progresso = tela === "inicio" ? 0 : tela === "fim" ? 100 : Math.round((100 * (i + 1)) / (passos.length + 1));

  function topo() {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function comecar() {
    setI(0);
    setFeitos([false, false, false, false]);
    setTela("passo");
    topo();
  }
  async function copiar() {
    try {
      await navigator.clipboard.writeText(VAULT);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      const n = vaultRef.current;
      if (n) {
        const r = document.createRange();
        r.selectNodeContents(n);
        const s = window.getSelection();
        s?.removeAllRanges();
        s?.addRange(r);
      }
    }
  }

  let corpo: React.ReactNode = null;

  if (tela === "inicio") {
    corpo = (
      <>
        <div className="eyebrow">Tutorial · Acesso de leitura</div>
        <h1>Como dar acesso de leitura à ANTI no seu YouTube Studio</h1>
        <p className="lead">São 4 passos, uns 2 minutos por canal. Você convida o e-mail <b>{VAULT}</b> com um papel que só vê os dados.</p>
        <div className="seg" role="group" aria-label="Onde dar o acesso">
          <button type="button" aria-pressed={modo === "canais"} onClick={() => setModo("canais")}>
            <b>Canal</b><span>Sou dono do canal</span>
          </button>
          <button type="button" aria-pressed={modo === "network"} onClick={() => setModo("network")}>
            <b>Network</b><span>Administro um Gerente de conteúdo (CMS)</span>
          </button>
        </div>
        <div className="field">
          <label className="lbl" htmlFor="alvo">{modo === "network" ? "Nome da network (opcional)" : "Nome do canal (opcional)"}</label>
          <div className="inp"><input id="alvo" value={nome} onChange={(e) => setNome(e.target.value)} placeholder={modo === "network" ? "Ex.: Minha Network" : "Ex.: Meu Canal"} autoComplete="off" /></div>
          <div className="hint">Só para o passo a passo ficar com o nome certo. Nada é enviado.</div>
        </div>
        <div className="note"><IconNo /><span>A ANTI não altera nada, não publica e não tem acesso a pagamentos ou saques.</span></div>
        <div className="btns">
          <button className="btn p" type="button" onClick={comecar}>Começar o passo a passo</button>
        </div>
      </>
    );
  }

  if (tela === "passo") {
    const ultimo = i === passos.length - 1;
    corpo = (
      <>
        <div className="eyebrow">Passo {i + 1} de {passos.length} · {modo === "network" ? "Gerente de conteúdo" : "Acesso de leitura"}</div>
        <div className="now">
          <span className="av" style={{ background: corDe(alvo), width: 26, height: 26, fontSize: 10 }}>{alvo.slice(0, 2).toUpperCase()}</span>
          <b style={{ fontSize: 14 }}>{alvo}</b>
          <span style={{ flex: 1 }} />
          <span className="dots" aria-label={`Passo ${i + 1} de ${passos.length}`}>
            {passos.map((_, j) => <i key={j} className={feitos[j] ? "done" : j === i ? "on" : ""} />)}
          </span>
        </div>
        <h1>{p.t}</h1>
        <p className="lead">{p.d}</p>
        {p.abrir && (
          <div className="btns">
            <a className="btn p" href="https://studio.youtube.com" target="_blank" rel="noopener noreferrer">Abrir o YouTube Studio ↗</a>
            <span className="small">Abre em outra aba. Volte aqui a cada passo.</span>
          </div>
        )}
        {p.copiar && (
          <div className="copy">
            <code ref={vaultRef}>{VAULT}</code>
            <button className="btn p" type="button" onClick={copiar}>{copiado ? "Copiado" : "Copiar"}</button>
          </div>
        )}
        <StudioMock tipo={p.k} nome={alvo} cor={corDe(alvo)} />
        {p.aviso && <div className="note warn"><IconWarn /><span>{p.aviso}</span></div>}
        <button className="confirm" type="button" role="checkbox" aria-checked={feitos[i]} onClick={() => setFeitos(feitos.map((v, j) => (j === i ? !v : v)))}>
          <span className="box"><IconTick /></span>
          <span>{p.cf}</span>
        </button>
        <div className="btns">
          <button className="btn s" type="button" onClick={() => { if (i > 0) setI(i - 1); else setTela("inicio"); topo(); }}>Voltar</button>
          <button className="btn p" type="button" disabled={!feitos[i]} onClick={() => { if (ultimo) setTela("fim"); else setI(i + 1); topo(); }}>
            {ultimo ? "Concluir" : "Continuar"}
          </button>
        </div>
      </>
    );
  }

  if (tela === "fim") {
    corpo = (
      <>
        <div className="ok">
          <IconOk size={44} />
          <h1>Convite enviado para {alvo}</h1>
          <p className="p" style={{ color: "var(--fg)", fontSize: 16 }}>
            Agora a ANTI aceita o convite do lado de cá. Normalmente leva algumas horas, no máximo 24 h.
          </p>
        </div>
        <div className="card">
          <div className="lbl">E agora?</div>
          <div className="steps">
            <div className="step"><span className="num">1</span><div><b>Tem outros canais?</b><span>Repita o passo a passo em cada um, inclusive nos canais de cortes.</span></div></div>
            <div className="step"><span className="num">2</span><div><b>Tem uma network de afiliados?</b><span>Faça também no Gerente de conteúdo, escolhendo um papel com acesso à receita.</span></div></div>
            {urlFormulario && <div className="step"><span className="num">3</span><div><b>Ainda não mandou seus dados?</b><span>Preencha o formulário para a ANTI saber de quem é o convite e montar a proposta.</span></div></div>}
          </div>
        </div>
        <div className="btns">
          <button className="btn s" type="button" onClick={() => { setNome(""); setModo("canais"); setTela("inicio"); topo(); }}>Fazer em outro canal</button>
          <button className="btn s" type="button" onClick={() => { setNome(""); setModo("network"); setTela("inicio"); topo(); }}>Fazer no Gerente de conteúdo</button>
          {urlFormulario && <a className="btn p" href={urlFormulario}>Preencher o formulário</a>}
        </div>
        <div className="note"><IconInfo /><span>Depois da proposta, você pode remover a ANTI das permissões quando quiser.</span></div>
      </>
    );
  }

  const chip = tela === "inicio" ? <span className="chip">Tutorial</span> : tela === "fim" ? <span className="chip g">Concluído</span> : <span className="chip">Passo {i + 1} de {passos.length}</span>;

  return (
    <>
      <Topo chip={chip} progresso={progresso} />
      <main>
        <div className="col" aria-live="polite">{corpo}</div>
      </main>
    </>
  );
}
