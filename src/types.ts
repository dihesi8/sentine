export type Opportunity = {
  url: string;
  deadline: string | null;            // ISO 8601 with offset
  studentOnly: boolean | null;        // null = page was unclear
  allowedCountries: string[] | null;  // ["*"] = worldwide
};
export type Profile = { isStudent: boolean; isAdult: boolean; country: string };
export type Verdict = { status: "eligible" | "ineligible" | "needs_review"; reasons: string[] };
