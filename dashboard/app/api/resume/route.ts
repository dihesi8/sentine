import { extractText, getDocumentProxy } from "unpdf";
import mammoth from "mammoth";
import { llm } from "@/lib/agent";
export const maxDuration = 120;

export async function POST(req: Request) {
  try {
    const file = (await req.formData()).get("cv");
    if (!(file instanceof File) || file.size > 4_000_000) throw new Error("Upload a file under 4 MB.");
    const buf = Buffer.from(await file.arrayBuffer()), name = file.name.toLowerCase();
    let text = "";
    if (name.endsWith(".pdf")) text = (await extractText(await getDocumentProxy(new Uint8Array(buf)), { mergePages: true })).text;
    else if (name.endsWith(".docx")) text = (await mammoth.extractRawText({ buffer: buf })).value;
    else if (name.endsWith(".txt")) text = buf.toString("utf8");
    else throw new Error("Use a PDF, DOCX or TXT file.");
    // Contact details are not needed, so they never reach the model.
    text = text.replace(/\S+@\S+\.\S+/g, "[email]").replace(/\+?\d[\d ()-]{8,}\d/g, "[number]").slice(0, 20_000).trim();
    if (text.length < 80) throw new Error("No readable text. A scanned image will not work.");
    const j = await llm(`Read a CV. {"name":string,"country":ISO alpha-2 of current residence, only if stated, else "","skills":string[],"experience":string (under 180 words: roles and projects, only facts in the CV),"isStudent":true only if currently enrolled, else false}`,
      `<cv>${text.replace(/<\/?cv>/gi, "")}</cv>`);
    const str = (v: unknown) => (typeof v === "string" ? v : "");
    return Response.json({
      name: str(j.name), country: str(j.country), experience: str(j.experience),
      skills: Array.isArray(j.skills) ? j.skills.map(String).join(", ") : "",
      isStudent: j.isStudent === true,
    });
  } catch (e: any) { return Response.json({ error: e.message }, { status: 400 }); }
}
