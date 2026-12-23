import { llm } from "@/lib/agent";
import { db } from "@/lib/db";
export const maxDuration = 300;

export async function POST(req: Request) {
  try {
    const { profile, result } = await req.json();
    if (result.verdict.status === "ineligible") throw new Error("You are not eligible, so no draft was written.");
    const facts = `<profile>${JSON.stringify(profile)}</profile><opportunity>${JSON.stringify(result.info)}</opportunity>`;
    const write = (feedback: string) => llm(`Draft agent. Write a short first-person application using only facts in the profile. Never invent experience. {"draft":string} ${feedback}`, facts);
    const review = (draft: string) => llm(`Critic agent. List claims in the draft the profile does not support, and requirements it ignores that the profile could answer. {"problems":string[]}`, `${facts}<draft>${draft}</draft>`);
    let { draft } = await write("");
    let { problems = [] } = await review(draft);
    const firstProblems = problems;
    if (problems.length) {
      ({ draft } = await write(`Fix these problems: ${JSON.stringify(problems)}`));
      ({ problems = [] } = await review(draft));
    }
    const [run] = await db("runs", "POST", {
      url: result.opportunity.url, state: "AWAITING_APPROVAL", draft: { application: draft },
      deadline: result.opportunity.deadline,
    });
    return Response.json({ id: run.id, draft, fixed: firstProblems, problems });
  } catch (e: any) { return Response.json({ error: e.message }, { status: 400 }); }
}
