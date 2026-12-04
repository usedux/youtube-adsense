import { redirect } from "next/navigation";
import { Topo } from "@/components/Topo";
import { Abas } from "@/components/interno/Abas";
import { ContaAdmin } from "@/components/interno/ContaAdmin";
import { contaStore } from "@/lib/conta/store";
import { formatarDocumento, progresso } from "@/lib/conta/valida";
import { CONTA_DRIVE, driveConectado, linkPasta } from "@/lib/drive";
import { usuarioDaPagina } from "@/lib/sessao";

export const dynamic = "force-dynamic";
export const metadata = { title: "Abertura de conta · Admin · ANTI" };

export default async function PaginaContaAdmin({ searchParams }: { searchParams: Promise<{ drive?: string }> }) {
  const usuario = await usuarioDaPagina();
  if (!usuario) redirect("/admin/login?erro=convite");
  const { drive } = await searchParams;
  const store = contaStore();
  const [lista, conectado, raiz] = await Promise.all([store.listar(), driveConectado(), store.getConfig("drive_raiz")]);
  const cadastros = lista.map((c) => {
    const p = progresso(c.tipo, c.dados, c.documentos);
    return {
      id: c.id,
      tipo: c.tipo,
      documento: formatarDocumento(c.tipo, c.documento),
      nome: String((c.tipo === "pj" ? c.dados.secoes.empresa?.razaoSocial : c.dados.secoes.pessoais?.nome) || c.nomeContato || "—"),
      email: c.email,
      status: c.status,
      pct: p.pct,
      faltando: [...p.secoes.flatMap((s) => s.faltando.map((f) => `${s.titulo}: ${f}`)), ...p.docs.faltando.map((f) => `Documento: ${f}`)],
      docs: c.documentos.length,
      atualizadoEm: c.atualizadoEm,
      pasta: c.driveFolderId ? linkPasta(c.driveFolderId) : null,
    };
  });
  return (
    <>
      <Topo chip={<span className="chip a">Admin</span>} />
      <main>
        <div className="col wide">
          <Abas atual="conta" usuario={usuario} />
          <ContaAdmin cadastros={cadastros} driveConectado={conectado} contaDrive={CONTA_DRIVE} pastaRaiz={raiz ? linkPasta(raiz) : null} retornoDrive={drive ?? null} />
        </div>
      </main>
    </>
  );
}
