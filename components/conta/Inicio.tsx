"use client";

import { useState } from "react";
import { IconInfo, IconOk, IconTick, IconWarn } from "../icons";
import { mascarar } from "./Mascaras";

/** Começo do cadastro: tipo, CNPJ/CPF, nome e e-mail. O link para continuar vai por e-mail. */
export function Inicio() {
  const [tipo, setTipo] = useState<"pj" | "pf">("pj");
  const [documento, setDocumento] = useState("");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [aceite, setAceite] = useState(false);
  const [verDados, setVerDados] = useState(false);
  const [isca, setIsca] = useState("");
  const [estado, setEstado] = useState<{ fase: "parado" | "enviando" | "ok" | "erro"; msg: string }>({ fase: "parado", msg: "" });

  async function comecar(e: React.FormEvent) {
    e.preventDefault();
    setEstado({ fase: "enviando", msg: "" });
    const r = await fetch("/api/conta/iniciar", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo, documento, nome, email, aceite, site: isca }) });
    const d = (await r.json().catch(() => ({}))) as { erro?: string; link?: string };
    if (!r.ok) return setEstado({ fase: "erro", msg: d.erro || "Não foi possível começar. Tente de novo." });
    if (d.link) {
      window.location.href = d.link;
      return;
    }
    setEstado({ fase: "ok", msg: "" });
  }

  if (estado.fase === "ok") {
    return (
      <div className="col">
        <div className="ok">
          <IconOk size={44} />
          <h1>Confira o seu e-mail</h1>
          <p className="p" style={{ color: "var(--fg)", fontSize: 16 }}>
            Você já tinha começado um cadastro com esse {tipo === "pj" ? "CNPJ" : "CPF"} e esse e-mail. Mandamos para <b>{email}</b> um link novo para continuar de onde parou. O link anterior deixa de valer.
          </p>
        </div>
        <div className="note"><IconInfo /><span>Não chegou em alguns minutos? Veja o spam ou peça de novo.</span></div>
        <div className="btns"><button className="btn s" type="button" onClick={() => setEstado({ fase: "parado", msg: "" })}>Voltar</button></div>
      </div>
    );
  }

  return (
    <form className="col" onSubmit={comecar}>
      <div className="eyebrow">Abertura de conta</div>
      <h1>Cadastro para abertura da sua conta</h1>
      <p className="lead">Comece pelo {tipo === "pj" ? "CNPJ da empresa" : "seu CPF"}. Dá para salvar e voltar depois: o link para continuar fica no seu e-mail.</p>

      <div className="seg" role="group" aria-label="Tipo de cadastro">
        <button type="button" aria-pressed={tipo === "pj"} onClick={() => { setTipo("pj"); setDocumento(""); }}>
          <b>Pessoa jurídica</b><span>Empresa com CNPJ</span>
        </button>
        <button type="button" aria-pressed={tipo === "pf"} onClick={() => { setTipo("pf"); setDocumento(""); }}>
          <b>Pessoa física</b><span>Em seu próprio nome</span>
        </button>
      </div>

      <div className="field">
        <label className="lbl" htmlFor="doc">{tipo === "pj" ? "CNPJ da empresa" : "Seu CPF"}</label>
        <div className="inp"><input id="doc" inputMode="numeric" value={documento} onChange={(e) => setDocumento(mascarar(tipo === "pj" ? "cnpj" : "cpf", e.target.value))} placeholder={tipo === "pj" ? "00.000.000/0000-00" : "000.000.000-00"} required /></div>
      </div>
      <div className="field">
        <label className="lbl" htmlFor="nome">Seu nome</label>
        <div className="inp"><input id="nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome e sobrenome" autoComplete="name" /></div>
      </div>
      <div className="field">
        <label className="lbl" htmlFor="email">Seu e-mail</label>
        <div className="inp"><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com.br" autoComplete="email" required /></div>
        <div className="hint">É para cá que vai o link para continuar o cadastro.</div>
      </div>
      <div className="sr-only" aria-hidden="true"><label htmlFor="site">Site</label><input id="site" tabIndex={-1} autoComplete="off" value={isca} onChange={(e) => setIsca(e.target.value)} /></div>

      <button className="confirm" type="button" role="checkbox" aria-checked={aceite} onClick={() => setAceite(!aceite)}>
        <span className="box"><IconTick /></span>
        <span>Concordo com o tratamento dos meus dados para a abertura e a manutenção da conta. <a className="link" href="#dados" onClick={(e) => { e.preventDefault(); e.stopPropagation(); setVerDados(!verDados); }}>Como tratamos seus dados</a></span>
      </button>
      {verDados && (
        <div className="card" id="dados">
          <div className="lbl">Como tratamos seus dados</div>
          <ul className="list" style={{ fontSize: 14 }}>
            <li><span><b>O que coletamos:</b> dados de identificação, endereço, quadro societário e beneficiários finais, informações financeiras declaradas e os documentos que você envia.</span></li>
            <li><span><b>Para quê:</b> abrir e manter a sua conta, cumprir as obrigações de identificação de clientes e de prevenção à lavagem de dinheiro, e habilitar operações de câmbio com instituições parceiras autorizadas.</span></li>
            <li><span><b>Com quem:</b> só com a equipe da ANTI responsável pela abertura de conta e com as instituições parceiras necessárias para abrir e operar a conta.</span></li>
            <li><span><b>Por quanto tempo:</b> pelo prazo exigido pela regulação.</span></li>
            <li><span><b>Seus direitos:</b> acessar, corrigir e pedir a exclusão dos seus dados, e retirar este consentimento quando quiser.</span></li>
          </ul>
        </div>
      )}

      {estado.fase === "erro" && <div className="note warn"><IconWarn /><span>{estado.msg}</span></div>}
      <div className="btns">
        <button className="btn p" type="submit" disabled={estado.fase === "enviando" || !aceite || !documento || !email}>{estado.fase === "enviando" ? "Começando…" : "Começar cadastro"}</button>
        <span className="small">Já começou? Use o mesmo {tipo === "pj" ? "CNPJ" : "CPF"} e e-mail para receber o link de novo.</span>
      </div>
    </form>
  );
}
