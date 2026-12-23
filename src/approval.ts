import { createHash } from "node:crypto";

export type State = "DISCOVERED" | "VERIFIED" | "DRAFTED" | "AWAITING_APPROVAL"
  | "SUBMITTING" | "SUBMITTED" | "REJECTED" | "EXPIRED";

const NEXT: Record<State, State[]> = {
  DISCOVERED: ["VERIFIED", "REJECTED", "EXPIRED"],
  VERIFIED: ["DRAFTED", "EXPIRED"],
  DRAFTED: ["AWAITING_APPROVAL", "EXPIRED"],
  AWAITING_APPROVAL: ["SUBMITTING", "DRAFTED", "REJECTED", "EXPIRED"],
  SUBMITTING: ["SUBMITTED"],  // a failed submit stays here for manual review
  SUBMITTED: [], REJECTED: [], EXPIRED: [],
};
export const canMove = (from: State, to: State) => NEXT[from].includes(to);

export function draftHash(url: string, fields: Record<string, string>): string {
  const sorted = Object.keys(fields).sort().map((k) => [k, fields[k]]);
  return createHash("sha256").update(JSON.stringify([url, sorted])).digest("hex");
}
