import { db } from "@/lib/db";

export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || req.headers.get("x-telegram-bot-api-secret-token") !== secret)
    return new Response("forbidden", { status: 403 });
  const q = (await req.json()).callback_query;
  if (!q || String(q.message?.chat.id) !== process.env.TELEGRAM_CHAT_ID) return new Response("ok");
  const [action, id] = String(q.data).split(":");
  let text = "Already handled or expired";
  if (/^[0-9a-f-]{36}$/.test(id)) {
    const live = action === "a" ? `&or=(deadline.is.null,deadline.gt.${new Date().toISOString()})` : "";
    const state = action === "a" ? "SUBMITTING" : "REJECTED";
    const rows = await db(`runs?id=eq.${id}&state=eq.AWAITING_APPROVAL${live}`, "PATCH", { state });
    if (rows.length) text = action === "a" ? "Approved" : "Rejected";
  }
  await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/answerCallbackQuery`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ callback_query_id: q.id, text }),
  });
  return new Response("ok");
}
