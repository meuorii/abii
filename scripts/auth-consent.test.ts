import assert from "node:assert/strict";
import { test } from "node:test";
import { validateConsent } from "../lib/auth/validation";

const fields = (input: Parameters<typeof validateConsent>[0]) => Object.keys(validateConsent(input).errors).sort();

test("sign-up consent needs an age group and agreement", () => {
  assert.deepEqual(fields({}), ["acceptTerms", "ageGroup"]);
  assert.deepEqual(fields({ ageGroup: "12", acceptTerms: "true" }), ["acceptTerms", "ageGroup"]);
  assert.deepEqual(fields({ ageGroup: "18+", acceptTerms: true }), []);
});

test("13 to 17 also needs a parent or guardian's permission", () => {
  assert.deepEqual(fields({ ageGroup: "13-17", acceptTerms: true }), ["guardianConfirmed"]);
  assert.deepEqual(fields({ ageGroup: "13-17", acceptTerms: true, guardianConfirmed: "yes" }), ["guardianConfirmed"]);
  assert.deepEqual(validateConsent({ ageGroup: "13-17", acceptTerms: true, guardianConfirmed: true }).values, { ageGroup: "13-17", guardianConfirmed: true });
});

test("an adult is never stored as guardian confirmed", () => {
  assert.equal(validateConsent({ ageGroup: "18+", acceptTerms: true, guardianConfirmed: true }).values.guardianConfirmed, false);
});
