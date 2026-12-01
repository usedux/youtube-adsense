import { NextResponse, type NextRequest } from "next/server";
import { networksConhecidas } from "@/lib/networks";

export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 80);
  if (q.length < 2) return NextResponse.json({ networks: [] });
  const networks = networksConhecidas().filter((n) => n.toLowerCase().includes(q)).slice(0, 8);
  return NextResponse.json({ networks });
}
