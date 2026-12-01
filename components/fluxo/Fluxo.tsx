"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Topo } from "../Topo";
import { StudioMock, type TipoMock } from "./StudioMock";
import { Avatar, IconDot, IconInfo, IconNo, IconOk, IconSearch, IconSpin, IconTick, IconWarn, VAULT, corDe } from "../icons";

/* ---------------- tipos e estado ---------------- */
type Tela = "boasvindas" | "dados" | "canais" | "perguntas" | "tutorial" | "confirmar" | "afiliados" | "recebido";
type TipoCanal = "Principal" | "Cortes" | "Outro";
type Canal = { channelId: string | null; nome: string; handle: string | null; thumb: string | null; inscritos: number | null; videos: number | null; tipo: TipoCanal };
type Busca = { carregando: boolean; itens: Omit<Canal, "tipo">[]; indisponivel: boolean; erro: string };
type Envio = { estado: "parado" | "enviando" | "ok" | "erro"; protocolo: string; erro: string };

const ORDEM: Tela[] = ["boasvindas", "dados", "canais", "perguntas", "tutorial", "confirmar", "afiliados", "recebido"];

function fmtNum(n: number | null): string {
  if (n == null) return "";
  if (n >= 1e6) return (n / 1e6).toFixed(n >= 1e7 ? 0 : 1).replace(".", ",") + " mi";
  if (n >= 1e3) return Math.round(n / 1e3) + " mil";
  return String(n);
}

type Passo = { k: TipoMock; t: string; d: string; cf: string; abrir?: boolean; copiar?: boolean; aviso?: string };
function passosDe(modo: "canais" | "network", nome: string): Passo[] {
  if (modo === "network")
    return [
      { k: "sw", t: "Abra o YouTube Studio e troque para o Gerente de conteúdo", d: `Entre em studio.youtube.com com uma conta administradora. Clique na foto do perfil › Trocar de conta › escolha a conta da ${nome}.`, cf: "Já estou no Gerente de conteúdo", abrir: true },
      { k: "set", t: "Vá em Configurações › Permissões", d: "No menu da esquerda, lá embaixo, clique em Configurações. Depois em Permissões e em Convidar.", cf: "Já cliquei em Convidar" },
      { k: "inv", t: "Convide este e-mail", d: "Cole o e-mail da DUX no campo de e-mail.", cf: `Colei ${VAULT}`, copiar: true },
      { k: "pm", t: "Escolha um papel com acesso à receita, sem administrar", d: "O papel precisa incluir ver análises e ver receita e relatórios financeiros. Deixe desmarcado o que gerencia canais, direitos ou pagamentos. Depois clique em Convidar.", cf: "Escolhi um papel com receita e enviei o convite", aviso: "Sem a permissão de receita, a gente só vê visualizações e não consegue fazer a proposta. Os nomes dos papéis variam; na dúvida, fale com o time comercial." },
    ];
  return [
    { k: "open", t: "Abra o YouTube Studio", d: `Entre em studio.youtube.com com a conta dona do canal ${nome}. Pode ser também uma conta com papel de Proprietário.`, cf: `Já abri o Studio do canal ${nome}`, abrir: true },
    { k: "set", t: "Vá em Configurações › Permissões", d: "No menu da esquerda, lá embaixo, clique em Configurações. Na janela que abrir, clique em Permissões e depois em Convidar.", cf: "Já cliquei em Convidar", aviso: "Não vê “Permissões”? Ela só aparece para o Proprietário do canal. Peça para quem é o dono fazer este passo." },
    { k: "inv", t: "Convide este e-mail", d: "Na janela Convidar, cole o e-mail da DUX no campo de e-mail.", cf: `Colei ${VAULT}`, copiar: true },
    { k: "role", t: "Em Acesso, escolha “Leitor” e salve", d: "É o nível que só vê e mostra a receita. Depois clique em Concluído e em Salvar.", cf: "Escolhi Leitor e salvei", aviso: "Não escolha “Leitor (limitado)”: ele esconde a receita, e sem ela a gente não consegue fazer a proposta." },
  ];
}

/* ---------------- peças ---------------- */
function Eyebrow({ passo, total, texto }: { passo: number; total: number; texto: string }) {
  return <div className="eyebrow">Passo {passo} de {total} · {texto}</div>;
}
function Radio({ marcado, onClick, children }: { marcado: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className="radio" type="button" role="radio" aria-checked={marcado} onClick={onClick}>
      <i />
      {children}
    </button>
  );
}
function Confirmacao({ marcado, onClick, children }: { marcado: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button className="confirm" type="button" role="checkbox" aria-checked={marcado} onClick={onClick}>
      <span className="box"><IconTick /></span>
      <span>{children}</span>
    </button>
  );
}
function Campo(props: { id: string; rotulo: string; valor: string; onChange: (v: string) => void; tipo?: string; placeholder?: string; dica?: string; erro?: string; icone?: React.ReactNode; autoComplete?: string }) {
  return (
    <div className={`field${props.erro ? " bad" : ""}`}>
      <label className="lbl" htmlFor={props.id}>{props.rotulo}</label>
      <div className="inp">
        {props.icone}
        <input id={props.id} type={props.tipo ?? "text"} value={props.valor} placeholder={props.placeholder} autoComplete={props.autoComplete ?? "off"} onChange={(e) => props.onChange(e.target.value)} />
      </div>
      {props.erro ? <div className="err">{props.erro}</div> : props.dica ? <div className="hint">{props.dica}</div> : null}
    </div>
  );
}
function Botoes({ onVoltar, onAvancar, rotulo, desativado, extra }: { onVoltar?: () => void; onAvancar: () => void; rotulo: string; desativado?: boolean; extra?: React.ReactNode }) {
  return (
    <div className="btns">
      {onVoltar && <button className="btn s" type="button" onClick={onVoltar}>Voltar</button>}
      <button className="btn p" type="button" onClick={onAvancar} disabled={desativado}>{rotulo}</button>
      {extra}
    </div>
  );
}

function Pergunta({ n, t, children }: { n: number; t: string; children: React.ReactNode }) {
  return (
    <div className="card q">
      <div className="qh"><span className="qn">{n}/3</span><b>{t}</b></div>
      {children}
    </div>
  );
}

/* ---------------- componente ---------------- */
export function Fluxo({ referencia }: { referencia: string | null }) {
  const [tela, setTela] = useState<Tela>("boasvindas");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [empresa, setEmpresa] = useState("");
  const [modo, setModo] = useState<"canais" | "network">("canais");
  const [q, setQ] = useState("");
  const [busca, setBusca] = useState<Busca>({ carregando: false, itens: [], indisponivel: false, erro: "" });
  const [canais, setCanais] = useState<Canal[]>([]);
  const [netQ, setNetQ] = useState("");
  const [netSug, setNetSug] = useState<string[]>([]);
  const [network, setNetwork] = useState("");
  const [resp, setResp] = useState({ q1: "", pct: "20%", q2: "", novo: "", q3: "", evento: "" });
  const [ch, setCh] = useState(0);
  const [ts, setTs] = useState(0);
  const [feitos, setFeitos] = useState<Record<string, boolean>>({});
  const [chk, setChk] = useState({ a: false, b: false, c: false });
  const [aff, setAff] = useState<"" | "sim" | "nao">("");
  const [affFeito, setAffFeito] = useState(false);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [envio, setEnvio] = useState<Envio>({ estado: "parado", protocolo: "", erro: "" });
  const [copiado, setCopiado] = useState(false);
  const [isca, setIsca] = useState("");
  const vaultRef = useRef<HTMLElement>(null);

  const total = modo === "network" ? 8 : 9;
  const unidades = useMemo(
    () => (modo === "network" ? [{ nome: network || "sua network", handle: "Gerente de conteúdo (CMS)", thumb: null as string | null, cor: "#3a4f8a", tipo: "" }] : canais.map((c) => ({ nome: c.nome, handle: c.handle, thumb: c.thumb, cor: corDe(c.nome), tipo: c.tipo }))),
    [modo, network, canais],
  );

  const passoAtual = (() => {
    const m: Partial<Record<Tela, number>> = { dados: 1, canais: 2, perguntas: 3, tutorial: 4 + ts, confirmar: 8, afiliados: 9 };
    return m[tela] ?? 0;
  })();
  const progresso = tela === "recebido" ? 100 : Math.round((100 * passoAtual) / total);

  function ir(t: Tela) {
    setErros({});
    setTela(t);
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function avancar() {
    let n = ORDEM[ORDEM.indexOf(tela) + 1];
    if (n === "afiliados" && modo === "network") n = "recebido";
    if (n === "tutorial") {
      setCh(0);
      setTs(0);
    }
    if (n === "recebido") void enviar();
    ir(n);
  }
  function voltar() {
    let p = ORDEM[ORDEM.indexOf(tela) - 1];
    if (p === "afiliados" && modo === "network") p = "confirmar";
    if (p === "tutorial") {
      setCh(Math.max(0, unidades.length - 1));
      setTs(3);
    }
    ir(p ?? "boasvindas");
  }

  /* busca de canais (debounce) */
  useEffect(() => {
    if (modo !== "canais") return;
    const termo = q.trim();
    if (termo.length < 2) {
      setBusca((b) => ({ ...b, carregando: false, itens: [], erro: "" }));
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setBusca((b) => ({ ...b, carregando: true, erro: "" }));
      try {
        const r = await fetch(`/api/canais?q=${encodeURIComponent(termo)}`, { signal: ctrl.signal });
        const d = (await r.json()) as { canais?: { channelId: string; nome: string; handle: string | null; thumb: string | null; inscritos: number | null; videos: number | null }[]; indisponivel?: boolean; erro?: string };
        setBusca({ carregando: false, itens: d.canais ?? [], indisponivel: !!d.indisponivel, erro: d.erro ?? "" });
      } catch (e) {
        if ((e as Error).name !== "AbortError") setBusca({ carregando: false, itens: [], indisponivel: false, erro: "A busca não respondeu. Tente de novo ou cole o link do canal." });
      }
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [q, modo]);

  /* sugestões de network */
  useEffect(() => {
    if (modo !== "network") return;
    const termo = netQ.trim();
    if (termo.length < 2) {
      setNetSug([]);
      return;
    }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        const r = await fetch(`/api/networks?q=${encodeURIComponent(termo)}`, { signal: ctrl.signal });
        const d = (await r.json()) as { networks?: string[] };
        setNetSug(d.networks ?? []);
      } catch {
        /* sem sugestões: segue com o nome digitado */
      }
    }, 250);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [netQ, modo]);

  function adicionar(c: Omit<Canal, "tipo">) {
    setCanais((cs) => {
      if (cs.some((x) => (c.channelId && x.channelId === c.channelId) || (!c.channelId && x.nome === c.nome))) return cs;
      const tipo: TipoCanal = /cortes?/i.test(c.nome) ? "Cortes" : cs.length ? "Outro" : "Principal";
      return [...cs, { ...c, tipo }];
    });
    setFeitos({});
  }
  function adicionarManual() {
    const t = q.trim();
    if (!t) return;
    const h = t.match(/@([\w.\-]{3,30})/);
    adicionar({ channelId: null, nome: h ? h[1] : t.replace(/^https?:\/\/(www\.)?youtube\.com\//, ""), handle: h ? "@" + h[1] : null, thumb: null, inscritos: null, videos: null });
    setQ("");
  }

  async function enviar() {
    setEnvio({ estado: "enviando", protocolo: "", erro: "" });
    const rotQ2: Record<string, string> = { mais: "Vai postar mais", mesma: "Mesma regularidade", menos: "Vai postar menos" };
    const payload = {
      site: isca,
      nome,
      email,
      empresa,
      tipo: modo,
      network: modo === "network" ? network : null,
      ref: referencia,
      canais: modo === "canais" ? canais.map((c) => ({ channelId: c.channelId, nome: c.nome, handle: c.handle, tipo: c.tipo, inscritos: c.inscritos })) : [],
      respostas: {
        disponivel: resp.q1 === "sim" ? "Sim, toda" : resp.q1 === "nao" ? `Mantém ${resp.pct}` : "",
        regularidade: rotQ2[resp.q2] ?? "",
        conteudoNovo: resp.novo,
        eventoSazonal: resp.q3 === "sim" ? resp.evento || "Sim" : resp.q3 === "nao" ? "Não" : "",
      },
      afiliados: aff === "sim" ? (affFeito ? "Sim · convidou no CMS" : "Sim · ainda não convidou") : aff === "nao" ? "Não" : null,
    };
    try {
      const r = await fetch("/api/solicitacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = (await r.json().catch(() => ({}))) as { protocolo?: string; erro?: string };
      if (!r.ok) throw new Error(d.erro || "Não conseguimos registrar o envio.");
      setEnvio({ estado: "ok", protocolo: d.protocolo ?? "", erro: "" });
    } catch (e) {
      setEnvio({ estado: "erro", protocolo: "", erro: (e as Error).message });
    }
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

  /* ---------------- telas ---------------- */
  let corpo: React.ReactNode = null;

  if (tela === "boasvindas") {
    corpo = (
      <>
        {referencia && (
          <div className="now" style={{ alignSelf: "flex-start", borderRadius: 99 }}>
            <span className="small" style={{ color: "var(--mut2)" }}>Você recebeu este link do time comercial da DUX</span>
          </div>
        )}
        <h1>Vamos entender a receita do seu canal</h1>
        <p className="lead">Para montar sua proposta, a DUX precisa de acesso temporário de leitura ao seu canal no YouTube Studio. É rápido, e a gente te guia passo a passo.</p>
        <div className="card">
          <div className="lbl">O que vamos ler</div>
          <ul className="list">
            {["Receita estimada, mês a mês (até 36 meses)", "Fontes de receita: anúncios, YouTube Premium, membros", "Visualizações, horas assistidas e RPM", "Inscritos e crescimento", "Frequência de publicação", "Principais países da audiência"].map((x) => (
              <li key={x}><IconOk /><span>{x}</span></li>
            ))}
          </ul>
        </div>
        <div className="note"><IconNo /><span>Não alteramos nada, não publicamos e não temos acesso a pagamentos ou saques.</span></div>
        <div className="btns">
          <button className="btn p" type="button" onClick={avancar}>Começar</button>
          <span className="small">Leva uns 5 minutos</span>
        </div>
      </>
    );
  }

  if (tela === "dados") {
    const validar = () => {
      const e: Record<string, string> = {};
      if (nome.trim().split(/\s+/).length < 2) e.nome = "Escreva o nome completo.";
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) e.email = "Confira o e-mail: ele precisa ter @ e domínio.";
      if (!empresa.trim()) e.empresa = "Diga a empresa ou o grupo (ou o seu nome).";
      setErros(e);
      if (!Object.keys(e).length) avancar();
    };
    corpo = (
      <>
        <Eyebrow passo={1} total={total} texto="Seus dados" />
        <h1>Quem está pedindo a avaliação?</h1>
        <Campo id="nome" rotulo="Nome completo" valor={nome} onChange={setNome} placeholder="Seu nome e sobrenome" autoComplete="name" erro={erros.nome} />
        <Campo id="email" tipo="email" rotulo="E-mail" valor={email} onChange={setEmail} placeholder="voce@empresa.com.br" autoComplete="email" erro={erros.email} dica="É por aqui que você recebe a confirmação do acesso e os próximos passos." />
        <Campo id="empresa" rotulo="Empresa ou grupo que você representa" valor={empresa} onChange={setEmpresa} placeholder="Ex.: Minha Produtora Ltda." erro={erros.empresa} dica="Campo aberto. Se for pessoa física, pode repetir o seu nome." />
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="site">Site</label>
          <input id="site" tabIndex={-1} autoComplete="off" value={isca} onChange={(e) => setIsca(e.target.value)} />
        </div>
        <Botoes onVoltar={voltar} onAvancar={validar} rotulo="Continuar" />
      </>
    );
  }

  if (tela === "canais") {
    const ids = new Set(canais.map((c) => c.channelId).filter(Boolean));
    const somaInscritos = canais.reduce((a, c) => a + (c.inscritos ?? 0), 0);
    const pareceLink = /youtube\.com|@/.test(q);
    const validar = () => {
      if (modo === "canais" && !canais.length) return setErros({ canais: "Adicione pelo menos um canal." });
      if (modo === "network" && !network.trim()) return setErros({ canais: "Escolha uma network ou use o nome digitado." });
      avancar();
    };
    corpo = (
      <>
        <Eyebrow passo={2} total={total} texto="Canais" />
        <h1>Quais canais vamos avaliar?</h1>
        <div className="seg" role="group" aria-label="Tipo">
          <button type="button" aria-pressed={modo === "canais"} onClick={() => { setModo("canais"); setErros({}); setFeitos({}); }}>
            <b>Canais individuais</b><span>Sou dono de um ou mais canais</span>
          </button>
          <button type="button" aria-pressed={modo === "network"} onClick={() => { setModo("network"); setErros({}); setFeitos({}); }}>
            <b>Network</b><span>Meus canais fazem parte de uma network</span>
          </button>
        </div>
        {modo === "canais" ? (
          <>
            <p className="p">Adicione os seus maiores canais. Se você tiver canais de cortes, inclua também: eles somam na receita.</p>
            <Campo id="q" rotulo="Buscar no YouTube" valor={q} onChange={setQ} placeholder="Nome do canal, @ ou link" icone={<IconSearch />} />
            {q.trim().length >= 2 && (
              busca.carregando ? (
                <div className="hint">Buscando…</div>
              ) : busca.itens.length ? (
                <div className="results">
                  {busca.itens.map((c) => (
                    <div className="res" key={c.channelId ?? c.nome}>
                      <Avatar nome={c.nome} thumb={c.thumb} />
                      <div className="meta">
                        <b>{c.nome}</b>
                        <span>{[c.handle, c.inscritos != null ? `${fmtNum(c.inscritos)} inscritos` : null, c.videos != null ? `${c.videos.toLocaleString("pt-BR")} vídeos` : null].filter(Boolean).join(" · ")}</span>
                      </div>
                      {c.channelId && ids.has(c.channelId) ? <span className="chip g">Adicionado</span> : <button className="link" type="button" onClick={() => adicionar(c)}>+ Adicionar</button>}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="note">
                  <IconInfo />
                  <span>
                    {busca.erro || (busca.indisponivel ? "A busca automática está desligada. Cole o link do canal (youtube.com/@seucanal) e adicione." : "Nenhum canal encontrado. Confira o nome ou cole o link do canal.")}{" "}
                    {(busca.indisponivel || pareceLink) && <button className="link" type="button" onClick={adicionarManual}>Adicionar “{q.trim()}”</button>}
                  </span>
                </div>
              )
            )}
            {canais.length > 0 && (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                  <span className="lbl">Canais adicionados · {canais.length}</span>
                  {somaInscritos > 0 && <span className="small" style={{ fontFamily: "var(--f-mono)" }}>Total: {fmtNum(somaInscritos)} inscritos</span>}
                </div>
                <div className="added">
                  {canais.map((c, i) => (
                    <div className="res" key={(c.channelId ?? "") + c.nome}>
                      <Avatar nome={c.nome} thumb={c.thumb} />
                      <div className="meta">
                        <b>{c.nome}</b>
                        <span>{[c.handle, c.inscritos != null ? `${fmtNum(c.inscritos)} inscritos` : null].filter(Boolean).join(" · ")}</span>
                      </div>
                      <label className="sr-only" htmlFor={`tag${i}`}>Tipo do canal</label>
                      <select className="tagsel" id={`tag${i}`} value={c.tipo} onChange={(e) => setCanais((cs) => cs.map((x, j) => (j === i ? { ...x, tipo: e.target.value as TipoCanal } : x)))}>
                        <option>Principal</option><option>Cortes</option><option>Outro</option>
                      </select>
                      <button className="x" type="button" aria-label={`Remover ${c.nome}`} onClick={() => { setCanais((cs) => cs.filter((_, j) => j !== i)); setFeitos({}); }}>×</button>
                    </div>
                  ))}
                </div>
              </>
            )}
            {erros.canais && <div className="err">{erros.canais}</div>}
            <div className="note"><IconInfo /><span>Você vai dar acesso em cada canal. No tutorial, a gente repete o passo a passo para cada um.</span></div>
          </>
        ) : (
          <>
            <p className="p">Qual network você trabalha? É só para a gente identificar.</p>
            <Campo id="netQ" rotulo="Nome da network" valor={netQ} onChange={(v) => { setNetQ(v); setNetwork(""); }} placeholder="Digite o nome" icone={<IconSearch />} />
            {netQ.trim().length >= 2 && (
              <div className="results">
                {netSug.map((n) => (
                  <button key={n} className="res" type="button" style={{ width: "100%", background: network === n ? "var(--lime-bg)" : "none", border: 0, textAlign: "left", cursor: "pointer" }} onClick={() => setNetwork(n)}>
                    <div className="meta"><b>{n}</b><span>Na base DUX</span></div>
                    {network === n && <span className="chip">Selecionada</span>}
                  </button>
                ))}
                <button className="res" type="button" style={{ width: "100%", background: network === netQ.trim() && !netSug.includes(netQ.trim()) ? "var(--lime-bg)" : "none", border: 0, textAlign: "left", cursor: "pointer" }} onClick={() => setNetwork(netQ.trim())}>
                  <div className="meta"><b style={{ color: "var(--lime)" }}>Usar “{netQ.trim()}” como nome da network</b><span>Não achou? Seguimos só com o nome</span></div>
                </button>
              </div>
            )}
            {erros.canais && <div className="err">{erros.canais}</div>}
            <div className="note"><IconInfo /><span>O YouTube não tem busca pública de networks. As sugestões vêm da nossa base; se não estiver lá, seguimos com o nome digitado.</span></div>
          </>
        )}
        <Botoes onVoltar={voltar} onAvancar={validar} rotulo="Continuar" />
      </>
    );
  }

  if (tela === "perguntas") {
    const validar = () => {
      if (!resp.q1 || !resp.q2 || !resp.q3) return setErros({ q: "Responda as 3 perguntas para continuar." });
      avancar();
    };
    corpo = (
      <>
        <Eyebrow passo={3} total={total} texto="Próximos meses" />
        <h1>Três perguntas rápidas</h1>
        <p className="lead">Antes do acesso, queremos entender seus planos. Isso ajuda na proposta.</p>
        <Pergunta n={1} t="A receita do canal está toda disponível para uma operação financeira?">
          <div className="radios" role="radiogroup">
            <Radio marcado={resp.q1 === "sim"} onClick={() => setResp({ ...resp, q1: "sim" })}>Sim, toda</Radio>
            <Radio marcado={resp.q1 === "nao"} onClick={() => setResp({ ...resp, q1: "nao" })}>Não, preciso manter uma parte</Radio>
          </div>
          {resp.q1 === "nao" && (
            <div className="field">
              <label className="lbl" htmlFor="pct">Quanto você precisa manter para a sua estrutura?</label>
              <div className="inp">
                <select id="pct" value={resp.pct} onChange={(e) => setResp({ ...resp, pct: e.target.value })}>
                  {["10%", "20%", "30%", "40%", "50% ou mais"].map((x) => <option key={x}>{x}</option>)}
                </select>
              </div>
            </div>
          )}
        </Pergunta>
        <Pergunta n={2} t="Nos próximos 6 meses, você vai manter a mesma regularidade de postagens?">
          <div className="radios" role="radiogroup">
            <Radio marcado={resp.q2 === "mais"} onClick={() => setResp({ ...resp, q2: "mais" })}>Postar mais</Radio>
            <Radio marcado={resp.q2 === "mesma"} onClick={() => setResp({ ...resp, q2: "mesma" })}>A mesma</Radio>
            <Radio marcado={resp.q2 === "menos"} onClick={() => setResp({ ...resp, q2: "menos" })}>Postar menos</Radio>
          </div>
          <Campo id="novo" rotulo="Vai ter conteúdo novo? (opcional)" valor={resp.novo} onChange={(v) => setResp({ ...resp, novo: v })} placeholder="Ex.: série semanal a partir de janeiro" />
        </Pergunta>
        <Pergunta n={3} t="Tem algum evento sazonal forte no seu nicho nos próximos 6 meses que você vai cobrir?">
          <div className="radios" role="radiogroup">
            <Radio marcado={resp.q3 === "sim"} onClick={() => setResp({ ...resp, q3: "sim" })}>Sim</Radio>
            <Radio marcado={resp.q3 === "nao"} onClick={() => setResp({ ...resp, q3: "nao" })}>Não</Radio>
          </div>
          {resp.q3 === "sim" && <Campo id="evento" rotulo="Qual?" valor={resp.evento} onChange={(v) => setResp({ ...resp, evento: v })} placeholder="Ex.: estaduais e janela de transferências" />}
        </Pergunta>
        {erros.q && <div className="err">{erros.q}</div>}
        <Botoes onVoltar={voltar} onAvancar={validar} rotulo="Continuar" />
      </>
    );
  }

  if (tela === "tutorial" && unidades.length) {
    const u = unidades[Math.min(ch, unidades.length - 1)];
    const passos = passosDe(modo, u.nome);
    const p = passos[ts];
    const chave = `${ch}-${ts}`;
    const feito = !!feitos[chave];
    const ultimoPasso = ts === 3;
    const ultimaUnidade = ch === unidades.length - 1;
    const proximo = () => {
      if (!ultimoPasso) setTs(ts + 1);
      else if (!ultimaUnidade) {
        setCh(ch + 1);
        setTs(0);
      } else return ir("confirmar");
      window.scrollTo({ top: 0, behavior: "smooth" });
    };
    corpo = (
      <>
        <Eyebrow passo={4 + ts} total={total} texto={modo === "network" ? "Acesso no Gerente de conteúdo" : "Acesso de leitura"} />
        <div className="now">
          <Avatar nome={u.nome} thumb={u.thumb} size={26} cor={u.cor} />
          <b style={{ fontSize: 14 }}>Agora: {u.nome}</b>
          {unidades.length > 1 && <span className="small">canal {ch + 1} de {unidades.length}{ch > 0 ? ` · ${unidades[ch - 1].nome} pronto` : ""}</span>}
          <span style={{ flex: 1 }} />
          <span className="dots" aria-label={`Passo ${ts + 1} de 4 deste canal`}>
            {[0, 1, 2, 3].map((i) => <i key={i} className={feitos[`${ch}-${i}`] ? "done" : i === ts ? "on" : ""} />)}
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
        <StudioMock tipo={p.k} nome={u.nome} cor={u.cor} pessoa={nome} />
        {p.aviso && <div className="note warn"><IconWarn /><span>{p.aviso}</span></div>}
        <Confirmacao marcado={feito} onClick={() => setFeitos({ ...feitos, [chave]: !feito })}>{p.cf}</Confirmacao>
        <Botoes
          onVoltar={() => {
            if (ts > 0) setTs(ts - 1);
            else if (ch > 0) { setCh(ch - 1); setTs(3); }
            else voltar();
          }}
          onAvancar={proximo}
          desativado={!feito}
          rotulo={ultimoPasso ? (ultimaUnidade ? "Concluir passo a passo" : `Próximo canal: ${unidades[ch + 1].nome}`) : "Continuar"}
        />
      </>
    );
  }

  if (tela === "confirmar") {
    corpo = (
      <>
        <Eyebrow passo={8} total={total} texto="Confirmação" />
        <h1>{modo === "network" ? "O convite foi enviado na network?" : "O convite foi enviado em cada canal?"}</h1>
        <p className="lead">Confira antes de enviar. Se faltar algum, refaça o passo a passo só para ele.</p>
        <div className="added">
          {unidades.map((u, i) => {
            const ok = [0, 1, 2, 3].every((s) => feitos[`${i}-${s}`]);
            return (
              <div className="res" key={u.nome + i} style={{ borderColor: ok ? "var(--green)" : "var(--line)" }}>
                <Avatar nome={u.nome} thumb={u.thumb} cor={u.cor} />
                <div className="meta"><b>{u.nome}</b><span>{[u.handle, u.tipo].filter(Boolean).join(" · ")}</span></div>
                {ok ? <span className="chip g">Convite enviado</span> : <span className="chip a">Pendente</span>}
                <button className="link" type="button" onClick={() => {
                  setCh(i);
                  setTs(0);
                  setFeitos((f) => { const n = { ...f }; for (let s = 0; s < 4; s++) delete n[`${i}-${s}`]; return n; });
                  ir("tutorial");
                }}>Refazer</button>
              </div>
            );
          })}
        </div>
        <Confirmacao marcado={chk.a} onClick={() => setChk({ ...chk, a: !chk.a })}>Usei o e-mail {VAULT}</Confirmacao>
        <Confirmacao marcado={chk.b} onClick={() => setChk({ ...chk, b: !chk.b })}>{modo === "network" ? "Escolhi um papel com acesso à receita, sem administrar" : "Escolhi “Leitor” (sem limites) em todos"}</Confirmacao>
        <Confirmacao marcado={chk.c} onClick={() => setChk({ ...chk, c: !chk.c })}>{modo === "network" ? "Enviei o convite" : "Cliquei em Concluído e em Salvar"}</Confirmacao>
        <div className="card dark">
          <div className="lbl">Acesso temporário</div>
          <p className="p" style={{ fontSize: 14 }}>Depois que você receber a proposta, pode remover a DUX das permissões quando quiser. Se preferir manter, isso agiliza negociações futuras e atualizações da proposta.</p>
        </div>
        <Botoes onVoltar={voltar} onAvancar={avancar} rotulo={modo === "network" ? "Enviar" : "Continuar"} desativado={!(chk.a && chk.b && chk.c)} />
      </>
    );
  }

  if (tela === "afiliados") {
    corpo = (
      <>
        <Eyebrow passo={9} total={total} texto="Network de afiliados" />
        <h1>Você também tem uma network de afiliados?</h1>
        <p className="lead">Se você administra um Gerente de conteúdo (CMS) com canais afiliados, dê o mesmo acesso de leitura por lá. Assim a gente vê a receita de todos de uma vez.</p>
        <div className="radios" role="radiogroup">
          <Radio marcado={aff === "sim"} onClick={() => setAff("sim")}>Sim, tenho</Radio>
          <Radio marcado={aff === "nao"} onClick={() => setAff("nao")}>Não tenho</Radio>
        </div>
        {aff === "sim" && (
          <div className="card">
            <div className="lbl" style={{ color: "var(--lime)" }}>Repita o procedimento no Gerente de conteúdo</div>
            <div className="steps">
              {[
                ["Abra o YouTube Studio e troque para o Gerente de conteúdo", "Foto do perfil › Trocar de conta › escolha a conta da network."],
                ["Vá em Configurações › Permissões › Convidar", ""],
                [`Cole ${VAULT}`, ""],
                ["Escolha um papel com acesso à receita e aos relatórios financeiros", "Sem administrar canais, direitos ou pagamentos. Sem a permissão de receita, a gente só vê visualizações."],
              ].map(([t, d], i) => (
                <div className="step" key={t}><span className="num">{i + 1}</span><div><b>{t}</b>{d && <span>{d}</span>}</div></div>
              ))}
            </div>
            <StudioMock tipo="pm" nome="sua network" />
            <Confirmacao marcado={affFeito} onClick={() => setAffFeito(!affFeito)}>Convidei {VAULT} no Gerente de conteúdo</Confirmacao>
          </div>
        )}
        <Botoes onVoltar={voltar} onAvancar={avancar} rotulo="Enviar" desativado={!(aff === "nao" || (aff === "sim" && affFeito))} />
      </>
    );
  }

  if (tela === "recebido") {
    corpo =
      envio.estado === "erro" ? (
        <>
          <div className="note warn"><IconWarn /><span>{envio.erro} Seus dados continuam aqui; tente enviar de novo.</span></div>
          <div className="btns">
            <button className="btn p" type="button" onClick={() => void enviar()}>Tentar de novo</button>
            <button className="btn s" type="button" onClick={voltar}>Voltar</button>
          </div>
        </>
      ) : envio.estado === "enviando" ? (
        <div className="card" style={{ alignItems: "flex-start" }}><IconSpin size={32} /><p className="p">Enviando…</p></div>
      ) : (
        <>
          <div className="ok">
            <IconOk size={44} />
            <h1>Dados recebidos com sucesso</h1>
            <p className="p" style={{ color: "var(--fg)", fontSize: 16 }}>
              Agora a gente confirma o convite do lado de cá. Assim que o acesso for confirmado, você recebe um e-mail em <b>{email}</b>. Normalmente leva algumas horas, no máximo 24 h.
            </p>
          </div>
          <div className="card">
            <div className="lbl">O que acontece agora</div>
            <div className="tl">
              <div><IconOk /><span>Dados recebidos · agora</span></div>
              <div><IconSpin /><span>Confirmação do acesso · até 24 h</span></div>
              <div><IconDot /><span style={{ color: "var(--mut2)" }}>Análise do canal pela DUX</span></div>
              <div><IconDot /><span style={{ color: "var(--mut2)" }}>Proposta enviada pelo time comercial</span></div>
            </div>
          </div>
          <div className="card" style={{ gap: 0 }}>
            <div className="lbl" style={{ marginBottom: 6 }}>Resumo</div>
            {[
              ["Protocolo", envio.protocolo || "—"],
              ["Solicitante", nome],
              ["Empresa", empresa],
              [modo === "network" ? "Network" : "Canais", unidades.map((u) => u.nome).join(", ")],
              ["Acesso", (modo === "network" ? "Leitura no CMS" : "Leitor") + (aff === "sim" && affFeito ? " + CMS de afiliados" : "")],
            ].map(([k, v]) => (
              <div className="kv" key={k}><span className="small">{k}</span><span>{v}</span></div>
            ))}
          </div>
          <p className="small">Pode fechar esta página. Se em 24 h a gente ainda não tiver acesso, mandamos um e-mail com o que conferir.</p>
        </>
      );
  }

  const chip = tela === "boasvindas" ? null : tela === "recebido" ? <span className="chip g">Concluído</span> : <span className="chip">Passo {passoAtual} de {total}</span>;

  return (
    <>
      <Topo chip={chip} progresso={progresso} />
      <main>
        <div className="col" aria-live="polite">{corpo}</div>
      </main>
    </>
  );
}
