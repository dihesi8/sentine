import type { Opportunity, Profile, Verdict } from "./types.ts";

/** Deterministic eligibility gate. No LLM. Unknown never means yes. */
export function checkRules(o: Opportunity, p: Profile, now = new Date()): Verdict {
  const fail: string[] = [], unsure: string[] = [];
  const due = o.deadline ? Date.parse(o.deadline) : NaN;
  if (Number.isNaN(due)) unsure.push("deadline unknown");
  else if (due <= now.getTime()) fail.push("deadline passed");

  if (o.studentOnly === null) unsure.push("student rule unclear");
  else if (o.studentOnly && !p.isStudent) fail.push("students only");

  if (!p.isAdult) unsure.push("check age rules");

  if (!o.allowedCountries) unsure.push("country rule unclear");
  else if (!o.allowedCountries.includes("*") && !o.allowedCountries.includes(p.country))
    fail.push("country not allowed");

  if (fail.length) return { status: "ineligible", reasons: fail };
  return { status: unsure.length ? "needs_review" : "eligible", reasons: unsure };
}
