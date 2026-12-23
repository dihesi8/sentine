import { NextResponse, type NextRequest } from "next/server";
// No password. A best-effort limit (per server instance) slows abuse of the API key.
const hits = new Map<string, { n: number; until: number }>();
export function middleware(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local", now = Date.now();
  let h = hits.get(ip);
  if (!h || h.until < now) hits.set(ip, (h = { n: 0, until: now + 600_000 }));
  if (++h.n > 30) return NextResponse.json({ error: "Too many requests. Try again in a few minutes." }, { status: 429 });
  return NextResponse.next();
}
export const config = { matcher: "/api/(search|analyze|draft|approve|resume)" };
