import { redirect } from "next/navigation";
import { Topo } from "@/components/Topo";
import { Abas } from "@/components/interno/Abas";
import { Equipe } from "@/components/interno/Equipe";
import { listarEquipe } from "@/lib/admins";
import { dominiosPermitidos } from "@/lib/auth";
import { emailConfigurado } from "@/lib/notificar";
import { usuarioDaPagina } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Equipe · Admin · ANTI" };

export default async function PaginaEquipe() {
  const usuario = await usuarioDaPagina();
  if (!usuario) redirect("/admin/login?erro=convite");
  return (
    <>
      <Topo chip={<span className="chip a">Admin</span>} />
      <main>
        <div className="col wide">
          <Abas atual="equipe" usuario={usuario} />
          <Equipe equipe={await listarEquipe()} usuario={usuario} dominios={dominiosPermitidos()} avisoEmail={emailConfigurado()} />
        </div>
      </main>
    </>
  );
}
