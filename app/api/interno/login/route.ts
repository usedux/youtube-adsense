import { NextResponse, type NextRequest } from "next/server";

// O login por senha foi substituído pelo login com Google em /admin.
export async function POST(req: NextRequest) {
  return NextResponse.redirect(new URL("/admin/login", req.url), 303);
}
