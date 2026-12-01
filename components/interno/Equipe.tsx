"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { IconInfo, IconWarn } from "../icons";
import type { Admin } from "@/lib/types";

function data(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }) + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

export function Equipe({ equipe, usuario, dominios, avisoEmail }: { equipe: Admin[]; usuario: string; dominios: string[]; avisoEmail: boolean }) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState<{ tipo: "ok" | "erro"; texto: string } | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [removendo, setRemovendo] = useState<string | null>(null);
  const exemplo = `nome@${dominios[0] ?? "wearedux.com"}`;

  async function convidar(e: React.FormEvent) {
    e.preventDefault();
    setEnviando(true);
    setMsg(null);
    const r = await fetch("/api/interno/equipe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const d = (await r.json().catch(() => ({}))) as { erro?: string; emailEnviado?: boolean };
    setEnviando(false);
    if (!r.ok) return setMsg({ tipo: "erro", texto: d.erro || "Não foi possível convidar." });
    setMsg({ tipo: "ok", texto: d.emailEnviado ? `${email} convidado. Mandamos um e-mail com o link de acesso.` : `${email} convidado. O e-mail de convite não saiu: avise a pessoa para entrar em /admin com a conta Google.` });
    setEmail("");
    startTransition(() => router.refresh());
  }

  async function remover(alvo: string) {
    const r = await fetch(`/api/interno/equipe?email=${encodeURIComponent(alvo)}`, { method: "DELETE" });
    const d = (await r.json().catch(() => ({}))) as { erro?: string };
    setRemovendo(null);
    setMsg(r.ok ? { tipo: "ok", texto: `Acesso de ${alvo} removido.` } : { tipo: "erro", texto: d.erro || "Não foi possível remover." });
    startTransition(() => router.refresh());
  }

  return (
    <>
      <div>
        <h1>Equipe</h1>
        <p className="p">Quem pode entrar na área administrativa. Só quem está nesta lista entra, sempre com a conta Google {dominios.map((d) => "@" + d).join(", ")}.</p>
      </div>

      <form className="card" onSubmit={convidar}>
        <div className="lbl" style={{ color: "var(--lime)" }}>Convidar pessoa</div>
        <div className="field">
          <label className="lbl" htmlFor="convite">E-mail</label>
          <div className="inp"><input id="convite" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={exemplo} autoComplete="off" required /></div>
          <div className="hint">A pessoa recebe um e-mail com o link e entra com a conta Google. O acesso vale na hora.</div>
        </div>
        <div className="btns"><button className="btn p" type="submit" disabled={enviando || !email.trim()}>{enviando ? "Convidando…" : "Convidar"}</button></div>
        {!avisoEmail && <div className="note warn"><IconWarn /><span>E-mail desligado: o convite é registrado, mas avise a pessoa por fora.</span></div>}
        {msg && <div className={msg.tipo === "erro" ? "err" : "note"}>{msg.tipo === "ok" && <IconInfo />}<span>{msg.texto}</span></div>}
      </form>

      <div className="card" style={{ gap: 10 }}>
        <div className="lbl">Com acesso · {equipe.length}</div>
        <div className="scroll">
          <table className="tbl">
            <thead><tr><th>E-mail</th><th>Papel</th><th>Convidado por</th><th>Desde</th><th>Último acesso</th><th></th></tr></thead>
            <tbody>
              {equipe.map((a) => (
                <tr key={a.email}>
                  <td><b>{a.email}</b>{a.email === usuario && <span className="small"> · você</span>}</td>
                  <td>{a.dono ? <span className="chip">Dono</span> : <span className="chip m">Convidado</span>}</td>
                  <td>{a.convidadoPor ?? "—"}</td>
                  <td className="mono">{data(a.criadoEm)}</td>
                  <td className="mono">{a.ultimoAcesso ? data(a.ultimoAcesso) : <span className="chip a">Nunca entrou</span>}</td>
                  <td style={{ textAlign: "right" }}>
                    {a.dono || a.email === usuario ? null : removendo === a.email ? (
                      <span className="btns" style={{ justifyContent: "flex-end" }}>
                        <button className="btn t" type="button" onClick={() => setRemovendo(null)}>Cancelar</button>
                        <button className="btn perigo" type="button" onClick={() => remover(a.email)}>Confirmar remoção</button>
                      </span>
                    ) : (
                      <button className="link" type="button" onClick={() => setRemovendo(a.email)}>Remover</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="small">Donos vêm da variável ADMIN_EMAILS na Vercel e não podem ser removidos por aqui.</p>
      </div>
    </>
  );
}
