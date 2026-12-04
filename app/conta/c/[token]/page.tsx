import { Cadastro } from "@/components/conta/Cadastro";

export const dynamic = "force-dynamic";

export default async function PaginaCadastro({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return <Cadastro token={token} />;
}
