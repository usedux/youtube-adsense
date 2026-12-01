import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_PAINEL } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const url = req.nextUrl.clone();
  url.pathname = "/interno/login";
  url.search = "";
  const res = NextResponse.redirect(url, 303);
  res.cookies.delete(COOKIE_PAINEL);
  return res;
}
