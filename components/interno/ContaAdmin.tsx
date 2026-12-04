"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { STATUS_CONTA } from "@/lib/conta/status";
import { IconInfo, IconOk, IconWarn } from "../icons";

type Item = { id: string; tipo: string; documento: string; nome: string; email: string; status: string; pct: number; faltando: string[]; docs: number; atualizadoEm: string; pasta: string | null };

const RETORNO: Record<string, [boolean, string]> = {
  ok: [true, "Drive conectado. O app consegue escrever na pasta dos clientes."],
  semescrita: [false, "Conectou, mas o vault@ não tem permissão de edição na pasta dos clientes. Compartilhe a pasta com o vault@ como Editor e reconecte."],
  conta: [false, "Entre com a conta do vault@ para conectar o Drive."],
  escopo: [false, "O Google não devolveu a permissão de arquivos. Tente de novo e aceite o acesso ao Drive."],
  estado: [false, "A conexão expirou. Tente de novo."],
  cancelado: [false, "Conexão cancelada."],
  google: [false, "O Google não confirmou a conexão. Tente de novo."],
  pasta: [false, "Conectou, mas o vault@ não enxerga a pasta dos clientes. Compartilhe a pasta com o vault@ como Editor e reconecte."],
  config: [false, "Login Google não configurado (GOOGLE_CLIENT_ID e GOOGLE_CLIENT_SECRET)."],
};

const data = (iso: string) => new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
const cor = (s: string) => (s === "Conta aberta" ? "g" : s === "Recusado" ? "r" : s === "Em preenchimento" ? "m" : "a");

export function ContaAdmin({ cadastros, driveConectado, contaDrive, pastaRaiz, retornoDrive }: { cadastros: Item[]; driveConectado: boolean; contaDrive: string; pastaRaiz: string | null; retornoDrive: string | null }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [sel, setSel] = useState<string | null>(cadastros[0]?.id ?? null);
  const [emailComp, setEmailComp] = useState("");
  const [msg, setMsg] = useState("");
  const s = cadastros.find((x) => x.id === sel);
  const ret = retornoDrive ? RETORNO[retornoDrive] : null;

  async function status(id: string, st: string) {
    await fetch("/api/interno/conta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status: st }) });
    startTransition(() => router.refresh());
  }
  async function compartilhar(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/interno/conta", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ acao: "compartilhar", email: emailComp }) });
    const d = (await r.json().catch(() => ({}))) as { erro?: string };
    setMsg(r.ok ? `Pasta compartilhada com ${emailComp}.` : d.erro || "Não foi possível compartilhar.");
    if (r.ok) setEmailComp("");
  }

  return (
    <>
      <div>
        <h1>Abertura de conta</h1>
        <p className="p">Cadastros do portal de abertura de conta, salvos no Google Drive do {contaDrive}: uma pasta por CNPJ/CPF, com README do que foi enviado e do que falta.</p>
      </div>

      {ret && <div className={ret[0] ? "note" : "note warn"}>{ret[0] ? <IconOk /> : <IconWarn />}<span>{ret[1]}</span></div>}

      <div className="card">
        <div className="ph-head" style={{ alignItems: "center" }}>
          <div>
            <div className="lbl" style={{ color: "var(--lime)" }}>Google Drive</div>
            <p className="p" style={{ fontSize: 14, marginTop: 6 }}>
              {driveConectado ? <>Conectado ao Drive do {contaDrive}.</> : <>Não conectado. Sem o Drive, os dados ficam salvos, mas ninguém consegue anexar documentos.</>}
            </p>
          </div>
          <div className="btns">
            {pastaRaiz && <a className="btn s" href={pastaRaiz} target="_blank" rel="noopener noreferrer">Abrir pasta no Drive ↗</a>}
            <a className="btn p" href="/api/drive/conectar">{driveConectado ? "Reconectar Drive" : "Conectar Drive do vault@"}</a>
          </div>
        </div>
        {!driveConectado && <div className="note"><IconInfo /><span>Ao clicar, entre com a conta {contaDrive}. O app só lê e grava dentro da pasta dos clientes.</span></div>}
        {driveConectado && (
          <form className="btns" onSubmit={compartilhar}>
            <div className="inp" style={{ flex: 1, minWidth: 220 }}><input type="email" value={emailComp} onChange={(e) => setEmailComp(e.target.value)} placeholder="nome@wearedux.com" aria-label="E-mail para compartilhar a pasta" /></div>
            <button className="btn s" type="submit" disabled={!emailComp}>Compartilhar a pasta com alguém do time</button>
          </form>
        )}
        {msg && <div className="note"><span>{msg}</span></div>}
      </div>

      <div className="grid2">
        <div className="card" style={{ gap: 10 }}>
          <div className="lbl">Cadastros · {cadastros.length}</div>
          {cadastros.length ? (
            <div className="scroll">
              <table className="tbl">
                <thead><tr><th>Documento</th><th>Nome</th><th>Preenchido</th><th>Atualizado</th><th>Status</th></tr></thead>
                <tbody>
                  {cadastros.map((x) => (
                    <tr key={x.id} className={`row${x.id === sel ? " sel" : ""}`} onClick={() => setSel(x.id)}>
                      <td className="mono">{x.documento}</td>
                      <td><b>{x.nome}</b><br /><span className="small">{x.email}</span></td>
                      <td className="mono">{x.pct}%</td>
                      <td className="mono">{data(x.atualizadoEm)}</td>
                      <td><span className={`chip ${cor(x.status)}`}>{x.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">Nenhum cadastro ainda.</div>
          )}
        </div>
        <div className="card">
          {s ? (
            <>
              <div className="lbl">{s.tipo.toUpperCase()} · {s.documento}</div>
              <h2 style={{ margin: 0, fontSize: 22 }}>{s.nome}</h2>
              <div className="kv"><span className="small">Contato</span><span>{s.email}</span></div>
              <div className="kv"><span className="small">Preenchido</span><span>{s.pct}% · {s.docs} arquivo(s)</span></div>
              {s.pasta ? <a className="btn s" href={s.pasta} target="_blank" rel="noopener noreferrer">Abrir pasta no Drive ↗</a> : <span className="small">Sem pasta no Drive (Drive não conectado quando o cadastro foi salvo).</span>}
              <div className="field">
                <label className="lbl" htmlFor="cstatus">Status</label>
                <div className="inp"><select id="cstatus" value={s.status} onChange={(e) => status(s.id, e.target.value)}>{STATUS_CONTA.map((x) => <option key={x}>{x}</option>)}</select></div>
                <span className="hint">"Pendências" reabre o cadastro para a pessoa corrigir pelo mesmo link.</span>
              </div>
              <div className="lbl">O que falta</div>
              {s.faltando.length ? <ul className="list falta">{s.faltando.slice(0, 20).map((f) => <li key={f}><span>{f}</span></li>)}</ul> : <span className="small">Nada. Cadastro completo.</span>}
            </>
          ) : (
            <div className="empty"><IconInfo /> Selecione um cadastro.</div>
          )}
        </div>
      </div>
    </>
  );
}
