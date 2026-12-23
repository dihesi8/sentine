import { fetchPage, readHtml, keepQuoted, llm } from "@/lib/agent";
import { checkRules } from "@/lib/rules";
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const { url, pasted, profile } = await req.json();
    const page = pasted?.trim() ? { text: String(pasted).slice(0, 30_000), hidden: [] } : readHtml(await fetchPage(url));
    if (page.text.length < 80) throw new Error("Little readable text found. Paste the page text instead.");
    const j = await llm(`Extract from an opportunity page (job, grant, bounty or hackathon):
{"title":string,"summary":string,"reward":string|null,"requirements":string[],"skills":string[],"howToApply":string,
"deadline":{"value":ISO8601 with offset|null,"quote":string},"studentOnly":{"value":boolean|null,"quote":string},
"allowedCountries":{"value":ISO alpha-2 array or ["*"]|null,"quote":string}}. Quotes must be copied exactly.`,
      `<page>${page.text.replace(/<\/?page>/gi, "")}</page>`);
    const evidence: Record<string, string> = {};
    const d = keepQuoted(j, "deadline", page.text, evidence), s = keepQuoted(j, "studentOnly", page.text, evidence),
      c = keepQuoted(j, "allowedCountries", page.text, evidence);
    const opportunity = {
      url: url || "pasted text",
      deadline: typeof d === "string" && /(Z|[+-]\d\d:\d\d)$/.test(d) ? d : null,
      studentOnly: typeof s === "boolean" ? s : null,
      allowedCountries: Array.isArray(c) ? c.map(String) : null,
    };
    const mine = String(profile.skills).toLowerCase().split(",").map((x) => x.trim()).filter(Boolean);
    const needed: string[] = Array.isArray(j.skills) ? j.skills.map(String) : [];
    const has = (n: string) => mine.some((m) => n.toLowerCase() === m || n.toLowerCase().split(/[^a-z0-9.+#]+/).includes(m));
    return Response.json({
      info: { title: j.title, summary: j.summary, reward: j.reward, requirements: j.requirements ?? [], howToApply: j.howToApply },
      opportunity, evidence, hidden: page.hidden,
      verdict: checkRules(opportunity, { ...profile, country: String(profile.country).toUpperCase() }),
      matched: needed.filter(has), missing: needed.filter((n) => !has(n)),
    });
  } catch (e: any) { return Response.json({ error: e.message }, { status: 400 }); }
}
