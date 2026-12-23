import { scout } from "./scout.ts";
import { extractRules } from "./verifier.ts";
import { nvidia } from "./llm.ts";
import { checkRules } from "./rules.ts";

const url = process.argv[2];
if (!url || !process.env.NVIDIA_API_KEY) throw new Error("need a URL and NVIDIA_API_KEY");
const profile = {
  isStudent: process.env.IS_STUDENT === "true",
  isAdult: process.env.IS_ADULT === "true",
  country: process.env.COUNTRY ?? "",
};
const t0 = Date.now();
const pages = await Promise.all(process.argv.slice(2).map((u) => scout(u)));
const t1 = Date.now();
const { opportunity, evidence } = await extractRules(url, pages.join(" "), nvidia);
const trace = { evidence, scoutMs: t1 - t0, verifyMs: Date.now() - t1 };
console.log(JSON.stringify({ opportunity, evidence, verdict: checkRules(opportunity, profile) }, null, 2));
await (await import("node:fs/promises")).writeFile("result.json",
  JSON.stringify({ opportunity, verdict: checkRules(opportunity, profile), trace }, null, 2));
