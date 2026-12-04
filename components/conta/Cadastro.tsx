"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CAMPOS_SOCIO, LIMITE_ARQUIVO, PAISES, TIPOS_SOCIO, docsDe, secoesDe, type Campo, type TipoCadastro, type TipoSocio } from "@/lib/conta/campos";
import type { DadosCadastro, Progresso, Socio, Valores } from "@/lib/conta/valida";
import { IconInfo, IconOk, IconSpin, IconTick, IconWarn } from "../icons";
import { mascarar } from "./Mascaras";

type Doc = { id: string; slot: string; pessoaId: string | null; nome: string; mime: string; tamanho: number; enviadoEm: string };
type Estado = { tipo: TipoCadastro; documento: string; status: string; dados: DadosCadastro; documentos: Doc[]; progresso: Progresso; uploads: boolean };

const visivel = (c: Campo, vals: Valores) => !c.seCampo || vals[c.seCampo.id] === c.seCampo.valor;

/* ---------------- campo ---------------- */
function CampoInput({ c, valor, onChange, erro, prefixo }: { c: Campo; valor: string | string[] | undefined; onChange: (v: string | string[]) => void; erro?: string; prefixo: string }) {
  const id = `${prefixo}-${c.id}`;
  const texto = typeof valor === "string" ? valor : "";
  const lista = Array.isArray(valor) ? valor : [];
  const [novoPais, setNovoPais] = useState("");
  let entrada: React.ReactNode;
  if (c.tipo === "select") {
    entrada = (
      <div className="inp"><select id={id} value={texto} onChange={(e) => onChange(e.target.value)}><option value="">Escolha</option>{c.opcoes!.map((o) => <option key={o}>{o}</option>)}</select></div>
    );
  } else if (c.tipo === "simnao") {
    entrada = (
      <div className="radios" role="radiogroup" aria-labelledby={`${id}-l`}>
        {c.opcoes!.map((o) => (
          <button key={o} className="radio" type="button" role="radio" aria-checked={texto === o} onClick={() => onChange(o)}><i />{o}</button>
        ))}
      </div>
    );
  } else if (c.tipo === "multi") {
    entrada = (
      <div className="chips">
        {c.opcoes!.map((o) => {
          const on = lista.includes(o);
          return <button key={o} type="button" className={`chip-op${on ? " on" : ""}`} aria-pressed={on} onClick={() => onChange(on ? lista.filter((x) => x !== o) : [...lista, o])}>{o}</button>;
        })}
      </div>
    );
  } else if (c.tipo === "paises") {
    const add = (p: string) => { if (PAISES.includes(p) && !lista.includes(p)) onChange([...lista, p]); setNovoPais(""); };
    entrada = (
      <>
        <div className="inp">
          <input id={id} list={`${id}-lista`} value={novoPais} placeholder="Digite e escolha da lista" onChange={(e) => { const v = e.target.value; if (PAISES.includes(v)) add(v); else setNovoPais(v); }} />
          <datalist id={`${id}-lista`}>{PAISES.filter((p) => !lista.includes(p)).map((p) => <option key={p} value={p} />)}</datalist>
        </div>
        {lista.length > 0 && (
          <div className="chips">{lista.map((p) => <button key={p} type="button" className="chip-op on" onClick={() => onChange(lista.filter((x) => x !== p))} aria-label={`Remover ${p}`}>{p} ×</button>)}</div>
        )}
      </>
    );
  } else if (c.tipo === "textarea") {
    entrada = <textarea className="ta" id={id} value={texto} placeholder={c.placeholder} onChange={(e) => onChange(e.target.value)} maxLength={2000} />;
  } else {
    const num = ["cpf", "cnpj", "cep", "telefone", "data", "mesAno", "moeda", "ein"].includes(c.tipo);
    entrada = (
      <div className="inp">
        <input id={id} type={c.tipo === "email" ? "email" : "text"} inputMode={num ? "numeric" : undefined} value={texto} placeholder={c.placeholder} onChange={(e) => onChange(mascarar(c.tipo, e.target.value))} autoComplete="off" />
      </div>
    );
  }
  return (
    <div className={`field${erro ? " bad" : ""}${c.largo ? " largo" : ""}`}>
      <label className="lbl" id={`${id}-l`} htmlFor={id}>{c.rotulo}{c.opcional && <span className="small"> · opcional</span>}</label>
      {entrada}
      {erro ? <div className="err">{erro}</div> : c.dica ? <div className="hint">{c.dica}</div> : null}
    </div>
  );
}

/* ---------------- componente ---------------- */
export function Cadastro({ token }: { token: string }) {
  const [st, setSt] = useState<Estado | null>(null);
  const [erroCarga, setErroCarga] = useState("");
  const [erros, setErros] = useState<Record<string, string>>({});
  const [salvando, setSalvando] = useState<"" | "salvando" | "salvo" | "erro">("");
  const [aberta, setAberta] = useState<string>("");
  const [enviando, setEnviando] = useState(false);
  const [upload, setUpload] = useState<Record<string, string>>({});
  const sujo = useRef(false);
  const api = `/api/conta/${token}`;

  useEffect(() => {
    fetch(api).then(async (r) => {
      const d = await r.json();
      if (!r.ok) return setErroCarga(d.erro || "Link inválido.");
      setSt(d);
      setAberta(secoesDe(d.tipo)[0].id);
    }).catch(() => setErroCarga("Não foi possível abrir o cadastro. Recarregue a página."));
  }, [api]);

  const salvar = useCallback(async (dados: DadosCadastro) => {
    setSalvando("salvando");
    const r = await fetch(api, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(dados) }).catch(() => null);
    if (!r || !r.ok) return setSalvando("erro");
    const d = (await r.json()) as Estado & { erros: Record<string, string> };
    sujo.current = false;
    setErros(d.erros ?? {});
    // Mantém o que a pessoa digitou (inclusive valores ainda inválidos); atualiza só progresso e status.
    setSt((s) => (s ? { ...s, progresso: d.progresso, status: d.status } : s));
    setSalvando("salvo");
  }, [api]);

  // Salva sozinho 1,5 s depois da última alteração.
  useEffect(() => {
    if (!st || !sujo.current) return;
    const t = setTimeout(() => void salvar(st.dados), 1500);
    return () => clearTimeout(t);
  }, [st, salvar]);

  useEffect(() => {
    const aviso = (e: BeforeUnloadEvent) => { if (sujo.current) e.preventDefault(); };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, []);

  if (erroCarga) {
    return (
      <div className="col">
        <h1>Não encontramos este cadastro</h1>
        <div className="note warn"><IconWarn /><span>{erroCarga} Se você pediu um link novo, use o mais recente do seu e-mail.</span></div>
        <div className="btns"><a className="btn p" href="/cnpj-forms-account">Pedir um link novo</a></div>
      </div>
    );
  }
  if (!st) return <div className="col"><div className="card" style={{ alignItems: "flex-start" }}><IconSpin size={28} /><p className="p">Abrindo o cadastro…</p></div></div>;

  const editavel = st.status === "Em preenchimento" || st.status === "Pendências";
  const mudarSecao = (sid: string, cid: string, v: string | string[]) => {
    sujo.current = true;
    setSt({ ...st, dados: { ...st.dados, secoes: { ...st.dados.secoes, [sid]: { ...st.dados.secoes[sid], [cid]: v } } } });
  };
  const mudarSocios = (socios: Socio[]) => {
    sujo.current = true;
    setSt({ ...st, dados: { ...st.dados, socios } });
  };
  const pessoas = st.dados.socios.filter((s) => s.tipo === "Pessoa física");
  const nomeDe = (s: Socio) => String(s.valores.nome || s.valores.razaoSocial || "Sócio sem nome");
  const prog = (id: string) => st.progresso.secoes.find((s) => s.id === id);

  async function enviarArquivo(slot: string, pessoaId: string | null, f: File) {
    const chave = `${slot}:${pessoaId ?? ""}`;
    if (f.size > LIMITE_ARQUIVO) return setUpload((u) => ({ ...u, [chave]: "Arquivo de até 20 MB." }));
    if (sujo.current) await salvar(st!.dados); // sócios novos precisam existir no servidor
    setUpload((u) => ({ ...u, [chave]: "Enviando…" }));
    try {
      const r = await fetch(`${api}/upload`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slot, pessoaId, nome: f.name, mime: f.type, tamanho: f.size }) });
      const d = (await r.json()) as { url?: string; erro?: string };
      if (!r.ok || !d.url) throw new Error(d.erro || "Não foi possível enviar.");
      const up = await fetch(d.url, { method: "PUT", headers: { "Content-Type": f.type }, body: f });
      if (!up.ok) throw new Error("O envio para o Drive falhou. Tente de novo.");
      const arq = (await up.json()) as { id: string };
      const fim = await fetch(`${api}/upload/concluir`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ slot, pessoaId, nome: f.name, fileId: arq.id }) });
      const fd = (await fim.json()) as { documentos?: Doc[]; progresso?: Progresso; erro?: string };
      if (!fim.ok) throw new Error(fd.erro || "Não foi possível registrar o arquivo.");
      setSt((s) => (s ? { ...s, documentos: fd.documentos!, progresso: fd.progresso! } : s));
      setUpload((u) => ({ ...u, [chave]: "" }));
    } catch (e) {
      setUpload((u) => ({ ...u, [chave]: (e as Error).message }));
    }
  }

  async function removerArquivo(id: string) {
    const r = await fetch(`${api}/arquivo?id=${id}`, { method: "DELETE" });
    const d = (await r.json()) as { documentos?: Doc[]; progresso?: Progresso };
    if (r.ok) setSt((s) => (s ? { ...s, documentos: d.documentos!, progresso: d.progresso! } : s));
  }

  async function enviarAnalise() {
    if (sujo.current) await salvar(st!.dados);
    setEnviando(true);
    const r = await fetch(`${api}/enviar`, { method: "POST" });
    const d = (await r.json()) as { status?: string; erro?: string; progresso?: Progresso };
    setEnviando(false);
    if (r.ok) setSt((s) => (s ? { ...s, status: d.status! } : s));
    else if (d.progresso) setSt((s) => (s ? { ...s, progresso: d.progresso! } : s));
  }

  const cabecalhoSecao = (id: string, titulo: string, descricao: string) => {
    const p = prog(id);
    const completa = p && p.total > 0 && p.feitos === p.total;
    return (
      <button type="button" className="sec-h" aria-expanded={aberta === id} onClick={() => setAberta(aberta === id ? "" : id)}>
        <span className="sec-t"><b>{titulo}</b><span className="small">{descricao}</span></span>
        {p && <span className={`chip ${completa ? "g" : "a"}`}>{completa ? "Completo" : `${p.feitos} de ${p.total}`}</span>}
      </button>
    );
  };

  const secoes = secoesDe(st.tipo);
  const docs = docsDe(st.tipo);

  return (
    <div className="col wide conta">
      <div className="ph-head">
        <div>
          <div className="eyebrow">Abertura de conta · {st.tipo === "pj" ? "Pessoa jurídica" : "Pessoa física"}</div>
          <h1>{String(st.tipo === "pj" ? st.dados.secoes.empresa?.razaoSocial || "Cadastro da empresa" : st.dados.secoes.pessoais?.nome || "Seu cadastro")}</h1>
          <p className="p">Preencha no seu ritmo: tudo é salvo sozinho, e você pode voltar pelo link do seu e-mail.</p>
        </div>
        <div className="prog-box">
          <span className="small">{salvando === "salvando" ? "Salvando…" : salvando === "salvo" ? "Salvo" : salvando === "erro" ? "Não salvou. Tentando de novo ao editar." : ""}</span>
          <div className="prog-num">{st.progresso.pct}%</div>
          <div className="prog-bar"><i style={{ width: `${st.progresso.pct}%` }} /></div>
        </div>
      </div>

      {!editavel && (
        <div className="ok"><IconOk size={36} /><h2 style={{ margin: 0 }}>Cadastro enviado para análise</h2><p className="p">Status: {st.status}. A equipe da ANTI vai conferir os dados e os documentos e falar com você por e-mail.</p></div>
      )}

      <fieldset disabled={!editavel} className="sem-borda">
        {secoes.map((s, idx) => (
          <div key={s.id}>
            {st.tipo === "pj" && idx === 3 && (
              <div className="card sec">
                {cabecalhoSecao("socios", "Sócios e administradores", "Quadro societário, administradores e representante legal")}
                {aberta === "socios" && (
                  <div className="sec-c">
                    {st.dados.socios.map((so, i) => (
                      <div className="test" key={so.id}>
                        <div className="ph-head" style={{ alignItems: "center" }}>
                          <b>{nomeDe(so)}</b>
                          <span className="btns">
                            <select className="tagsel" aria-label="Tipo de sócio" value={so.tipo} onChange={(e) => mudarSocios(st.dados.socios.map((x, j) => (j === i ? { ...x, tipo: e.target.value as TipoSocio, valores: {} } : x)))}>
                              {TIPOS_SOCIO.map((t) => <option key={t}>{t}</option>)}
                            </select>
                            <button className="link" type="button" onClick={() => mudarSocios(st.dados.socios.filter((_, j) => j !== i))}>Remover</button>
                          </span>
                        </div>
                        <div className="grade">
                          {CAMPOS_SOCIO[so.tipo].map((c) => (
                            <CampoInput key={c.id} c={c} prefixo={`s${so.id}`} valor={so.valores[c.id]} erro={erros[`socio.${so.id}.${c.id}`]}
                              onChange={(v) => mudarSocios(st.dados.socios.map((x, j) => (j === i ? { ...x, valores: { ...x.valores, [c.id]: v } } : x)))} />
                          ))}
                        </div>
                      </div>
                    ))}
                    <div className="btns">
                      <button className="btn s" type="button" onClick={() => mudarSocios([...st.dados.socios, { id: crypto.randomUUID().slice(0, 12), tipo: "Pessoa física", valores: {} }])}>+ Adicionar sócio ou administrador</button>
                    </div>
                    <div className="note"><IconInfo /><span>Inclua todos os sócios e administradores. Quem só administra entra com participação zero.</span></div>
                  </div>
                )}
              </div>
            )}
            <div className="card sec">
              {cabecalhoSecao(s.id, s.titulo, s.descricao)}
              {aberta === s.id && (
                <div className="sec-c grade">
                  {s.campos.filter((c) => visivel(c, st.dados.secoes[s.id] ?? {})).map((c) => (
                    <CampoInput key={c.id} c={c} prefixo={s.id} valor={st.dados.secoes[s.id]?.[c.id]} erro={erros[`${s.id}.${c.id}`]}
                      onChange={(v) => { if (!(c.tipo === "cnpj" && s.id === "empresa") && !(c.tipo === "cpf" && s.id === "pessoais")) mudarSecao(s.id, c.id, v); }} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        <div className="card sec">
          <button type="button" className="sec-h" aria-expanded={aberta === "docs"} onClick={() => setAberta(aberta === "docs" ? "" : "docs")}>
            <span className="sec-t"><b>Documentos</b><span className="small">PDF, JPG ou PNG até 20 MB</span></span>
            <span className={`chip ${st.progresso.docs.feitos === st.progresso.docs.total ? "g" : "a"}`}>{st.progresso.docs.feitos} de {st.progresso.docs.total}</span>
          </button>
          {aberta === "docs" && (
            <div className="sec-c">
              {!st.uploads && <div className="note warn"><IconWarn /><span>O envio de arquivos está temporariamente indisponível. Preencha os dados e volte pelo link do e-mail para anexar os documentos.</span></div>}
              {docs.map((slot) => {
                const alvos: (Socio | null)[] = slot.porPessoa ? pessoas : [null];
                return (
                  <div className="doc" key={slot.id}>
                    <div><b>{slot.titulo}</b>{slot.opcional && <span className="small"> · opcional</span>}<p className="small" style={{ margin: "4px 0 0" }}>{slot.descricao}</p></div>
                    {slot.porPessoa && !pessoas.length && <p className="small">Cadastre os sócios pessoa física para anexar um por pessoa.</p>}
                    {alvos.map((p) => {
                      const chave = `${slot.id}:${p?.id ?? ""}`;
                      const arqs = st.documentos.filter((d) => d.slot === slot.id && (p ? d.pessoaId === p.id : true));
                      return (
                        <div className="doc-linha" key={chave}>
                          {p && <span className="small" style={{ minWidth: 140 }}>{nomeDe(p)}</span>}
                          <span className="doc-arqs">
                            {arqs.map((a) => (
                              <span className="chip g" key={a.id}>✓ {a.nome.slice(0, 40)} {editavel && <button type="button" className="x" aria-label={`Remover ${a.nome}`} onClick={() => removerArquivo(a.id)}>×</button>}</span>
                            ))}
                            {!arqs.length && !slot.opcional && <span className="chip a">Faltando</span>}
                          </span>
                          {st.uploads && editavel && (
                            <label className="btn s anexar">
                              {upload[chave] === "Enviando…" ? "Enviando…" : "Anexar"}
                              <input type="file" className="sr-only" accept={slot.imagem ? "image/jpeg,image/png" : "application/pdf,image/jpeg,image/png"}
                                onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void enviarArquivo(slot.id, p?.id ?? null, f); }} />
                            </label>
                          )}
                          {upload[chave] && upload[chave] !== "Enviando…" && <span className="err">{upload[chave]}</span>}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </fieldset>

      {editavel && (
        <div className="card">
          <div className="lbl">Antes de enviar</div>
          {st.progresso.pct < 100 ? (
            <>
              <p className="p" style={{ fontSize: 14 }}>Ainda faltam alguns itens. Você pode parar aqui e voltar depois pelo link do e-mail.</p>
              <ul className="list falta">
                {[...st.progresso.secoes.flatMap((s) => s.faltando.map((f) => `${s.titulo}: ${f}`)), ...st.progresso.docs.faltando.map((f) => `Documento: ${f}`)].slice(0, 12).map((f) => <li key={f}><span>{f}</span></li>)}
              </ul>
            </>
          ) : (
            <p className="p" style={{ fontSize: 14 }}>Tudo preenchido. Confira os dados e envie para a análise da ANTI.</p>
          )}
          <div className="btns">
            <button className="btn p" type="button" disabled={st.progresso.pct < 100 || enviando} onClick={enviarAnalise}><IconTick /> {enviando ? "Enviando…" : "Enviar para análise"}</button>
            <button className="btn s" type="button" onClick={() => void salvar(st.dados)}>Salvar agora</button>
          </div>
        </div>
      )}
    </div>
  );
}
