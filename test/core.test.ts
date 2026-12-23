import { test } from "node:test";
import assert from "node:assert/strict";
import { checkRules } from "../src/rules.ts";
import { quoteExists } from "../src/quote.ts";
import { canMove, draftHash } from "../src/approval.ts";

const opp = { url: "https://x.test", deadline: "2026-12-31T07:15:00-08:00", studentOnly: true, allowedCountries: ["*"] };
const me = { isStudent: true, isAdult: true, country: "NG" };
const now = new Date("2026-12-22T00:00:00Z");

test("rules", () => {
  assert.equal(checkRules(opp, me, now).status, "eligible");
  assert.equal(checkRules(opp, { ...me, isStudent: false }, now).status, "ineligible");
  assert.equal(checkRules(opp, me, new Date("2027-01-01Z")).status, "ineligible");
  assert.equal(checkRules({ ...opp, studentOnly: null }, me, now).status, "needs_review");
});
test("invented quotes are rejected", () => {
  assert.ok(quoteExists("Students  only who", "Eligibility: students only who are adults"));
  assert.ok(!quoteExists("Open to everyone", "Eligibility: students only"));
});
test("approval lock", () => {
  assert.ok(!canMove("DRAFTED", "SUBMITTING"));
  assert.notEqual(draftHash("u", { a: "1" }), draftHash("u", { a: "2" }));
});
