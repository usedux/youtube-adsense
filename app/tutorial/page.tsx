import { headers } from "next/headers";
import type { Metadata } from "next";
import { Tutorial } from "@/components/fluxo/Tutorial";

export const metadata: Metadata = {
  title: "Tutorial de acesso · ANTI",
  description: "Passo a passo para dar acesso de leitura à ANTI no seu YouTube Studio.",
};

export default async function PaginaTutorial() {
  // No subdomínio do tutorial, a raiz é o próprio tutorial: o link do formulário precisa do outro endereço.
  const host = ((await headers()).get("host") ?? "").toLowerCase().split(":")[0];
  const noTutorial = (process.env.HOST_TUTORIAL ?? "").toLowerCase().split(",").map((h) => h.trim()).includes(host);
  const urlFormulario = process.env.URL_FORMULARIO || (noTutorial ? null : "/");
  return <Tutorial urlFormulario={urlFormulario} />;
}
