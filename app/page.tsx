import { Fluxo } from "@/components/fluxo/Fluxo";

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const ref = typeof sp.ref === "string" ? sp.ref.slice(0, 80) : null;
  return <Fluxo referencia={ref} />;
}
