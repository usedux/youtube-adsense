import { NextResponse, type NextRequest } from "next/server";
import { buscarCanais } from "@/lib/youtube";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 120);
  if (q.length < 2) return NextResponse.json({ canais: [] });
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) {
    return NextResponse.json({ canais: [], indisponivel: true }, { status: 200 });
  }
  try {
    const canais = await buscarCanais(q, key);
    return NextResponse.json({ canais }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch {
    return NextResponse.json({ canais: [], erro: "A busca do YouTube não respondeu. Tente de novo ou cole o link do canal." }, { status: 502 });
  }
}
