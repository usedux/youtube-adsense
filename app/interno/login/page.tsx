import { Topo } from "@/components/Topo";

export const metadata = { title: "Painel interno · ANTI" };

export default async function Login({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const { erro } = await searchParams;
  const semConfig = !process.env.PAINEL_SENHA || !process.env.PAINEL_SEGREDO;
  return (
    <>
      <Topo chip={<span className="chip a">Interno</span>} />
      <main>
        <div className="col" style={{ maxWidth: 420 }}>
          <div className="eyebrow">Somente equipe DUX</div>
          <h1>Painel interno</h1>
          {semConfig && (
            <div className="note warn"><span>Defina PAINEL_SENHA e PAINEL_SEGREDO nas variáveis de ambiente para liberar o painel.</span></div>
          )}
          <form method="post" action="/api/interno/login" className="card">
            <div className={`field${erro ? " bad" : ""}`}>
              <label className="lbl" htmlFor="senha">Senha</label>
              <div className="inp">
                <input id="senha" name="senha" type="password" autoComplete="current-password" required />
              </div>
              {erro === "1" && <div className="err">Senha incorreta.</div>}
              {erro === "config" && <div className="err">O painel não está configurado (PAINEL_SEGREDO).</div>}
            </div>
            <div className="btns"><button className="btn p" type="submit">Entrar</button></div>
          </form>
        </div>
      </main>
    </>
  );
}
