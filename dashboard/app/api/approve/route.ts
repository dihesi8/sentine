import { createHash } from "node:crypto";
import { db } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { id, draft } = await req.json();
    if (!/^[0-9a-f-]{36}$/.test(id)) throw new Error("Bad run id.");
    // Atomic: only a pending, unexpired run changes, and the approved text is what gets stored.
    const rows = await db(
      `runs?id=eq.${id}&state=eq.AWAITING_APPROVAL&or=(deadline.is.null,deadline.gt.${new Date().toISOString()})`,
      "PATCH", { state: "SUBMITTING", draft: { application: draft }, draft_hash: createHash("sha256").update(draft).digest("hex") });
    if (!rows.length) throw new Error("Already handled, or the deadline has passed.");
    return Response.json({ ok: true });
  } catch (e: any) { return Response.json({ error: e.message }, { status: 400 }); }
}
