import { redirect } from "next/navigation";
import { Topo } from "@/components/Topo";
import { Abas } from "@/components/interno/Abas";
import { Painel } from "@/components/interno/Painel";
import { emailConfigurado } from "@/lib/notificar";
import { usuarioDaPagina } from "@/lib/sessao";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · ANTI" };

export default async function Admin() {
  // O middleware confere o cookie; aqui conferimos também se a pessoa ainda está na equipe.
  const usuario = await usuarioDaPagina();
  if (!usuario) redirect("/admin/login?erro=convite");
  const store = getStore();
  const [solicitacoes, testes, eventos] = await Promise.all([store.listarSolicitacoes(), store.listarTestes(), store.listarEventos()]);
  return (
    <>
      <Topo chip={<span className="chip a">Admin</span>} />
      <main>
        <div className="col wide">
          <Abas atual="envios" usuario={usuario} />
          <Painel solicitacoes={solicitacoes} testes={testes} eventos={eventos} bancoEmMemoria={store.kind === "memoria"} avisoEmail={emailConfigurado()} />
        </div>
      </main>
    </>
  );
}
