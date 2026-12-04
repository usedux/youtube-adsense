import type { Metadata } from "next";
import { Topo } from "@/components/Topo";

export const metadata: Metadata = {
  title: "Abertura de conta · ANTI",
  description: "Cadastro para abertura de conta na ANTI. Salve e volte quando quiser.",
  robots: { index: false, follow: false },
  openGraph: { title: "Abertura de conta · ANTI", description: "Cadastro para abertura de conta na ANTI. Salve e volte quando quiser." },
};

export default function LayoutConta({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Topo titulo="Abertura de conta" />
      <main>{children}</main>
    </>
  );
}
