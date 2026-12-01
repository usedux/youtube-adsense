import { Topo } from "@/components/Topo";
import { Painel } from "@/components/interno/Painel";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel interno · ANTI" };

export default async function Interno() {
  const store = getStore();
  const [solicitacoes, testes] = await Promise.all([store.listarSolicitacoes(), store.listarTestes()]);
  return (
    <>
      <Topo chip={<span className="chip a">Interno</span>} />
      <main>
        <div className="col wide">
          <Painel solicitacoes={solicitacoes} testes={testes} bancoEmMemoria={store.kind === "memoria"} />
        </div>
      </main>
    </>
  );
}
