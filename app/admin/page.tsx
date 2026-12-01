import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Topo } from "@/components/Topo";
import { Painel } from "@/components/interno/Painel";
import { COOKIE_ADMIN, lerSessao } from "@/lib/auth";
import { emailConfigurado } from "@/lib/notificar";
import { getStore } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin · ANTI" };

export default async function Admin() {
  // O middleware já barra quem não tem sessão; conferimos de novo aqui por segurança.
  const usuario = await lerSessao((await cookies()).get(COOKIE_ADMIN)?.value);
  if (!usuario) redirect("/admin/login");
  const store = getStore();
  const [solicitacoes, testes, eventos] = await Promise.all([store.listarSolicitacoes(), store.listarTestes(), store.listarEventos()]);
  return (
    <>
      <Topo chip={<span className="chip a">Admin</span>} />
      <main>
        <div className="col wide">
          <Painel solicitacoes={solicitacoes} testes={testes} eventos={eventos} usuario={usuario} bancoEmMemoria={store.kind === "memoria"} avisoEmail={emailConfigurado()} />
        </div>
      </main>
    </>
  );
}
