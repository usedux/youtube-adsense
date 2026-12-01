import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ADMIN } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const res = NextResponse.redirect(new URL("/admin/login?saiu=1", req.url), 303);
  res.cookies.delete(COOKIE_ADMIN);
  return res;
}
