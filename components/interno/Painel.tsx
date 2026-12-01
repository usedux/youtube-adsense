"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IconInfo, IconWarn, VAULT } from "../icons";
import { ITENS_TESTE, STATUS, resultadoDe, type EstadoItem, type ItemTesteKey, type Evento, type Solicitacao, type Status, type Teste } from "@/lib/types";

function data(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
const corStatus = (s: string) => ({ "Acesso confirmado": "g", "Proposta enviada": "g", "Convite recebido": "", "Sem acesso": "r" } as Record<string, string>)[s] ?? "m";
const corResultado = (r: string) => (r === "Aprovado" ? "g" : r === "Reprovado" ? "r" : "a");

type Manual = { tipo: "network" | "canais"; alvo: string; contato: string; email: string; status: Status; nota: string; erro: string };

type Form = { alvo: string; tipo: string; itens: Partial<Record<ItemTesteKey, EstadoItem>>; nota: string; solicitacaoId: string | null; erro: string };

type Props = { solicitacoes: Solicitacao[]; testes: Teste[]; eventos: Evento[]; bancoEmMemoria: boolean; avisoEmail: boolean };

const ROTULO_EVENTO: Record<string, string> = { novo_envio: "Envio", status: "Status", teste: "Teste", aviso_email: "E-mail" };

export function Painel({ solicitacoes, testes, eventos, bancoEmMemoria, avisoEmail }: Props) {
  const router = useRouter();
  const [sel, setSel] = useState<string | null>(solicitacoes[0]?.id ?? null);
  const [form, setForm] = useState<Form | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [manual, setManual] = useState<Manual | null>(null);
  // Exclusão em dois cliques: guarda o id que está aguardando confirmação.
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const s = solicitacoes.find((x) => x.id === sel);
  const historico = s ? eventos.filter((e) => e.solicitacaoId === s.id) : [];
  const contagem = STATUS.map((st) => [st, solicitacoes.filter((x) => x.status === st).length] as const).filter(([, n]) => n > 0);

  async function mudarStatus(id: string, status: Status) {
    await fetch("/api/interno/status", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, status }) });
    startTransition(() => router.refresh());
  }

  async function salvarTeste() {
    if (!form) return;
    if (!form.alvo.trim()) return setForm({ ...form, erro: "Diga qual canal ou CMS foi testado." });
    setSalvando(true);
    const r = await fetch("/api/interno/testes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSalvando(false);
    if (!r.ok) {
      const d = (await r.json().catch(() => ({}))) as { erro?: string };
      return setForm({ ...form, erro: d.erro || "Não foi possível salvar. Tente de novo." });
    }
    setForm(null);
    startTransition(() => router.refresh());
  }

  async function excluir(tipo: "solicitacoes" | "testes", id: string) {
    const r = await fetch(`/api/interno/${tipo}?id=${id}`, { method: "DELETE" });
    setExcluindo(null);
    if (r.ok && tipo === "solicitacoes") setSel(null);
    startTransition(() => router.refresh());
  }

  async function salvarManual() {
    if (!manual) return;
    setSalvando(true);
    const r = await fetch("/api/interno/solicitacoes", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(manual) });
    setSalvando(false);
    const d = (await r.json().catch(() => ({}))) as { id?: string; erro?: string };
    if (!r.ok) return setManual({ ...manual, erro: d.erro || "Não foi possível salvar." });
    setManual(null);
    if (d.id) setSel(d.id);
    startTransition(() => router.refresh());
  }

  function testarSolicitacao(x: Solicitacao) {
    setForm({
      alvo: x.tipo === "network" ? x.network ?? "" : x.canais.map((c) => c.nome).join(" + "),
      tipo: x.tipo === "network" ? "Gerente de conteúdo (CMS)" : "Canal · Leitor",
      itens: {},
      nota: "",
      solicitacaoId: x.id,
      erro: "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  const resultadoForm = form ? resultadoDe(form.itens as Record<string, EstadoItem>) : "Pendente";

  return (
    <>
      <div>
        <h1>Envios e testes</h1>
        <p className="p">Envios do formulário, status de cada acesso e testes do {VAULT}.</p>
      </div>

      {contagem.length > 0 && (
        <div className="chips">
          <span className="chip m">Total · {solicitacoes.length}</span>
          {contagem.map(([st, n]) => <span key={st} className={`chip ${corStatus(st)}`}>{st} · {n}</span>)}
        </div>
      )}

      {!avisoEmail && (
        <div className="note warn"><IconWarn /><span>Avisos por e-mail desligados: configure SENDGRID_API_KEY (ou RESEND_API_KEY) na Vercel para receber um e-mail a cada novo acesso concedido.</span></div>
      )}

      {bancoEmMemoria && (
        <div className="note warn"><IconWarn /><span>Banco em memória: DATABASE_URL não está configurada. Os dados somem quando o servidor reinicia.</span></div>
      )}

      <div className="card">
        <div className="ph-head">
          <div>
            <div className="lbl" style={{ color: "var(--lime)" }}>Teste de acesso do {VAULT}</div>
            <p className="p" style={{ fontSize: 14, marginTop: 6 }}>
              Em cada canal ou Gerente de conteúdo, confira se o convite chegou, foi aceito e se a aba Receita aparece. Abra com a conta do vault@ (o número em /u/1 pode mudar conforme o navegador).
            </p>
          </div>
          <div className="btns">
            <a className="btn s" href="https://mail.google.com/mail/u/1/#search/from%3Ayoutube" target="_blank" rel="noopener noreferrer">Convites no Gmail ↗</a>
            <a className="btn s" href="https://studio.youtube.com/?authuser=1" target="_blank" rel="noopener noreferrer">YouTube Studio ↗</a>
            {!form && (
              <button className="btn p" type="button" onClick={() => setForm({ alvo: "", tipo: "Canal · Leitor", itens: {}, nota: "", solicitacaoId: null, erro: "" })}>Registrar teste</button>
            )}
          </div>
        </div>

        {form && (
          <div className="test" style={{ borderColor: "var(--lime)" }}>
            <div className="lbl" style={{ color: "var(--lime)" }}>Novo teste</div>
            <div className="field">
              <label className="lbl" htmlFor="talvo">Canal ou Gerente de conteúdo testado</label>
              <div className="inp"><input id="talvo" value={form.alvo} onChange={(e) => setForm({ ...form, alvo: e.target.value })} placeholder="Ex.: Meu Canal (@meucanal)" /></div>
            </div>
            <div className="field">
              <label className="lbl" htmlFor="ttipo">Tipo de acesso</label>
              <div className="inp">
                <select id="ttipo" value={form.tipo} onChange={(e) => setForm({ ...form, tipo: e.target.value })}>
                  <option>Canal · Leitor</option>
                  <option>Gerente de conteúdo (CMS)</option>
                </select>
              </div>
            </div>
            <div>
              {ITENS_TESTE.map((it) => {
                const v = form.itens[it.key] ?? "pendente";
                return (
                  <div className="titem" key={it.key}>
                    <span style={{ fontSize: 14 }}>{it.label}</span>
                    <span className="tri">
                      {(["ok", "falha", "pendente"] as const).map((o) => (
                        <button key={o} type="button" className={o} aria-pressed={v === o} onClick={() => setForm({ ...form, itens: { ...form.itens, [it.key]: o } })}>
                          {o === "ok" ? "OK" : o === "falha" ? "Falhou" : "Pendente"}
                        </button>
                      ))}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="field">
              <label className="lbl" htmlFor="tnota">Observação</label>
              <textarea className="ta" id="tnota" value={form.nota} onChange={(e) => setForm({ ...form, nota: e.target.value })} placeholder="O que você viu, o que falta, próximos passos" />
            </div>
            <div className="btns">
              <span className={`chip ${corResultado(resultadoForm)}`}>Resultado: {resultadoForm}</span>
              <span style={{ flex: 1 }} />
              <button className="btn t" type="button" onClick={() => setForm(null)}>Cancelar</button>
              <button className="btn p" type="button" onClick={salvarTeste} disabled={salvando || !form.alvo.trim()}>{salvando ? "Salvando…" : "Salvar teste"}</button>
            </div>
            {form.erro && <div className="err">{form.erro}</div>}
          </div>
        )}

        <div className="lbl" style={{ marginTop: 6 }}>Testes registrados · {testes.length}</div>
        {testes.length ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {testes.map((t) => (
              <div className="test" key={t.id}>
                <div className="ph-head" style={{ alignItems: "center" }}>
                  <div><b>{t.alvo}</b> <span className="small">· {t.tipo}</span></div>
                  <div className="btns">
                    <span className="small" style={{ fontFamily: "var(--f-mono)" }}>{data(t.criadoEm)}</span>
                    <span className={`chip ${corResultado(t.resultado)}`}>{t.resultado}</span>
                    {excluindo === t.id ? (
                      <>
                        <button className="btn t" type="button" onClick={() => setExcluindo(null)}>Cancelar</button>
                        <button className="btn perigo" type="button" onClick={() => excluir("testes", t.id)}>Excluir de vez</button>
                      </>
                    ) : (
                      <button className="link" type="button" onClick={() => setExcluindo(t.id)}>Excluir</button>
                    )}
                  </div>
                </div>
                <div className="chips">
                  {ITENS_TESTE.map((it) => {
                    const v = t.itens?.[it.key] ?? "pendente";
                    return (
                      <span key={it.key} className={`chip ${v === "ok" ? "g" : v === "falha" ? "r" : "a"}`} title={it.label}>
                        {v === "ok" ? "✓ " : v === "falha" ? "✕ " : "… "}
                        {it.label.split(" (")[0]}
                      </span>
                    );
                  })}
                </div>
                {t.nota && <p className="p" style={{ fontSize: 13 }}>{t.nota}</p>}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">Nenhum teste registrado ainda.</div>
        )}
      </div>

      <div className="grid2">
        <div className="card" style={{ gap: 10 }}>
          <div className="ph-head" style={{ alignItems: "center" }}>
            <div className="lbl">Envios e acessos · {solicitacoes.length}</div>
            {!manual && <button className="link" type="button" onClick={() => setManual({ tipo: "network", alvo: "", contato: "", email: "", status: "Acesso confirmado", nota: "", erro: "" })}>+ Adicionar sem formulário</button>}
          </div>
          {manual && (
            <div className="test" style={{ borderColor: "var(--lime)" }}>
              <div className="lbl" style={{ color: "var(--lime)" }}>Adicionar à lista (não envia e-mail)</div>
              <div className="field">
                <label className="lbl" htmlFor="mtipo">Tipo</label>
                <div className="inp"><select id="mtipo" value={manual.tipo} onChange={(e) => setManual({ ...manual, tipo: e.target.value as Manual["tipo"] })}><option value="network">Network</option><option value="canais">Canal</option></select></div>
              </div>
              <div className="field">
                <label className="lbl" htmlFor="malvo">{manual.tipo === "network" ? "Network" : "Canal"}</label>
                <div className="inp"><input id="malvo" value={manual.alvo} onChange={(e) => setManual({ ...manual, alvo: e.target.value })} /></div>
              </div>
              <div className="field">
                <label className="lbl" htmlFor="mcontato">Contato (opcional)</label>
                <div className="inp"><input id="mcontato" value={manual.contato} onChange={(e) => setManual({ ...manual, contato: e.target.value })} /></div>
              </div>
              <div className="field">
                <label className="lbl" htmlFor="memail">E-mail do contato (opcional)</label>
                <div className="inp"><input id="memail" value={manual.email} onChange={(e) => setManual({ ...manual, email: e.target.value })} /></div>
              </div>
              <div className="field">
                <label className="lbl" htmlFor="mstatus">Status</label>
                <div className="inp"><select id="mstatus" value={manual.status} onChange={(e) => setManual({ ...manual, status: e.target.value as Status })}>{STATUS.map((x) => <option key={x}>{x}</option>)}</select></div>
              </div>
              <div className="field">
                <label className="lbl" htmlFor="mnota">Observação</label>
                <textarea className="ta" id="mnota" value={manual.nota} onChange={(e) => setManual({ ...manual, nota: e.target.value })} />
              </div>
              <div className="btns">
                <span style={{ flex: 1 }} />
                <button className="btn t" type="button" onClick={() => setManual(null)}>Cancelar</button>
                <button className="btn p" type="button" onClick={salvarManual} disabled={salvando || !manual.alvo.trim()}>{salvando ? "Salvando…" : "Adicionar"}</button>
              </div>
              {manual.erro && <div className="err">{manual.erro}</div>}
            </div>
          )}
          {solicitacoes.length ? (
            <div className="scroll">
              <table className="tbl">
                <thead>
                  <tr><th>Protocolo</th><th>Solicitante</th><th>Canais / network</th><th>Enviado</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {solicitacoes.map((x) => (
                    <tr key={x.id} className={`row${x.id === sel ? " sel" : ""}`} onClick={() => setSel(x.id)}>
                      <td className="mono">{x.protocolo}</td>
                      <td><b>{x.nome}</b><br /><span className="small">{x.ref === "manual" ? "Sem formulário" : x.empresa}</span></td>
                      <td>{x.tipo === "network" ? `${x.network} (network)` : x.canais.map((c) => c.nome).join(", ")}</td>
                      <td className="mono">{data(x.criadoEm)}</td>
                      <td><span className={`chip ${corStatus(x.status)}`}>{x.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">Nenhum envio ainda.</div>
          )}
        </div>

        <div className="card">
          {s ? (
            <>
              <div className="lbl">{s.protocolo} · {data(s.criadoEm)}</div>
              <h2 style={{ margin: 0, fontSize: 22 }}>{s.empresa || s.nome}</h2>
              <div>
                {[
                  ["Solicitante", s.nome],
                  ["E-mail", s.email],
                  ["Tipo", s.tipo === "network" ? "Network" : "Canais individuais"],
                  ...(s.tipo === "network" ? [["Network", s.network ?? ""]] : []),
                  ...s.canais.map((c) => [`Canal · ${c.tipo ?? ""}`, [c.nome, c.handle, c.inscritos != null ? `${c.inscritos.toLocaleString("pt-BR")} inscritos` : null].filter(Boolean).join(" · ")]),
                  ["Network de afiliados", s.afiliados ?? "—"],
                  ["Indicação (ref)", s.ref ?? "—"],
                ].map(([k, v], i) => (
                  <div className="kv" key={k + i}><span className="small">{k}</span><span style={{ fontFamily: "var(--f-body)", fontWeight: 500 }}>{v || "—"}</span></div>
                ))}
              </div>
              <div className="lbl">Respostas</div>
              <div>
                {[
                  ["Receita disponível", s.respostas.disponivel],
                  ["Regularidade", s.respostas.regularidade],
                  ["Conteúdo novo", s.respostas.conteudoNovo],
                  ["Evento sazonal", s.respostas.eventoSazonal],
                ].map(([k, v]) => (
                  <div className="kv" key={k}><span className="small">{k}</span><span style={{ fontFamily: "var(--f-body)", fontWeight: 500 }}>{v || "—"}</span></div>
                ))}
              </div>
              <div className="field">
                <label className="lbl" htmlFor="pstatus">Status</label>
                <div className="inp">
                  <select id="pstatus" value={s.status} onChange={(e) => mudarStatus(s.id, e.target.value as Status)}>
                    {STATUS.map((x) => <option key={x}>{x}</option>)}
                  </select>
                </div>
                {s.statusAtualizadoEm && <span className="hint">Atualizado em {data(s.statusAtualizadoEm)}</span>}
              </div>
              <div className="btns">
                <button className="btn p" type="button" onClick={() => testarSolicitacao(s)}>Registrar teste de acesso</button>
                <span style={{ flex: 1 }} />
                {excluindo === s.id ? (
                  <>
                    <button className="btn t" type="button" onClick={() => setExcluindo(null)}>Cancelar</button>
                    <button className="btn perigo" type="button" onClick={() => excluir("solicitacoes", s.id)}>Excluir de vez</button>
                  </>
                ) : (
                  <button className="link" type="button" onClick={() => setExcluindo(s.id)}>Excluir envio</button>
                )}
              </div>
              {excluindo === s.id && <div className="note warn"><IconWarn /><span>Excluir apaga o envio, os canais e o histórico. Não dá para desfazer. Testes ligados a ele continuam, sem vínculo.</span></div>}
              <div className="lbl">Histórico</div>
              {historico.length ? (
                <div>
                  {historico.map((e) => (
                    <div className="kv" key={e.id}>
                      <span className="small" style={{ fontFamily: "var(--f-mono)" }}>{data(e.criadoEm)} · {ROTULO_EVENTO[e.tipo] ?? e.tipo}</span>
                      <span style={{ fontFamily: "var(--f-body)", fontWeight: 500 }}>{e.descricao}{e.autor ? <span className="small"> · {e.autor}</span> : null}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">Sem eventos registrados para este envio.</div>
              )}
            </>
          ) : (
            <div className="empty"><IconInfo /> Selecione um envio para ver os detalhes.</div>
          )}
        </div>
      </div>
    </>
  );
}
