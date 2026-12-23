import { NextResponse, type NextRequest } from "next/server";
// One shared password, so strangers cannot spend your API key. Fails closed.
export function middleware(req: NextRequest) {
  const pass = process.env.APP_PASSWORD;
  const [, b64] = (req.headers.get("authorization") ?? "").split(" ");
  if (pass && b64 && atob(b64).split(":").slice(1).join(":") === pass) return NextResponse.next();
  return new NextResponse("Password required", { status: 401, headers: { "WWW-Authenticate": "Basic" } });
}
