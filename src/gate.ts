// Telegram approval gate (long polling, dry run: nothing is submitted).
import { readFile } from "node:fs/promises";
import { draftHash } from "./approval.ts";
import { db } from "./db.ts";

const token = process.env.TELEGRAM_BOT_TOKEN;
const chat = process.env.TELEGRAM_CHAT_ID;
if (!token) throw new Error("set TELEGRAM_BOT_TOKEN in .env");

async function tg(method: string, body: object = {}) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), signal: AbortSignal.timeout(60_000),
  });
  const data: any = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result;
}
const json = async (file: string) => JSON.parse(await readFile(file, "utf8"));

if (!chat) {
  const updates = await tg("getUpdates");
  console.log("Send your bot a message, rerun, then add to .env:");
  for (const u of updates) if (u.message) console.log(`TELEGRAM_CHAT_ID=${u.message.chat.id}`);
  process.exit();
}

const { opportunity, verdict, trace } = await json("result.json");
if (verdict.status === "ineligible") throw new Error("ineligible: nothing to approve");
const draft: Record<string, string> = await json("draft.json");
const hash = draftHash(opportunity.url, draft);

// Reuse a pending run after a restart, so no duplicate message is sent.
let [run] = await db(`runs?state=eq.AWAITING_APPROVAL&draft_hash=eq.${hash}&limit=1`);
if (!run) {
  [run] = await db("runs", "POST", {
    url: opportunity.url, state: "AWAITING_APPROVAL", draft, draft_hash: hash,
    deadline: opportunity.deadline, trace: { ...trace, verdict },
  });
  const body = Object.entries(draft).map(([k, v]) => `${k}: ${v}`).join("\n");
  await tg("sendMessage", {
    chat_id: chat,
    text: `${verdict.status.toUpperCase()} ${verdict.reasons.join(", ")}\nDeadline: ${opportunity.deadline}\n\n${body}`.slice(0, 4000),
    reply_markup: { inline_keyboard: [[
      { text: "✅ Approve", callback_data: `a:${run.id}` },
      { text: "❌ Reject", callback_data: `r:${run.id}` },
    ]] },
  });
}
console.log("Waiting for your tap...");

let offset = 0, done = false;
while (!done) {
  for (const u of await tg("getUpdates", { offset, timeout: 30 })) {
    offset = u.update_id + 1;
    const q = u.callback_query;
    if (!q || String(q.message?.chat.id) !== chat) continue;
    const [action, id] = q.data.split(":");
    let note = "Old button, ignored";
    if (id === run.id && !done) {
      const pending = `runs?id=eq.${run.id}&state=eq.AWAITING_APPROVAL`;
      if (action === "r") {
        const rows = await db(pending, "PATCH", { state: "REJECTED" });
        note = rows.length ? "REJECTED" : "Already handled";
        done = true;
      } else if (draftHash(opportunity.url, await json("draft.json")) !== hash) {
        note = "Draft changed. Run the gate again.";
      } else {
        const ok = await db("rpc/approve_run", "POST", { run_id: run.id, hash });
        note = ok ? "Approved (dry run)" : "Not approved: deadline passed or unknown, or already handled";
        done = true;
      }
    }
    await tg("answerCallbackQuery", { callback_query_id: q.id, text: note });
    console.log(note);
  }
}
await tg("getUpdates", { offset });  // mark the tap as handled
