import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { validateName, validateSubmissionPayload } from "../lib/validation.ts";

describe("validateName", () => {
  it("accepts a normal name and trims outer whitespace", () => {
    const result = validateName("  Aarav Sharma  ");
    assert.equal(result.ok, true);
    assert.equal(result.trimmed, "Aarav Sharma");
    assert.equal(result.error, null);
  });

  it("rejects empty strings and whitespace-only names", () => {
    assert.equal(validateName("").ok, false);
    assert.equal(validateName("    \t\n  ").ok, false);
  });

  it("rejects non-string values", () => {
    assert.equal(validateName(null).ok, false);
    assert.equal(validateName(undefined).ok, false);
    assert.equal(validateName(42).ok, false);
  });
});

describe("validateSubmissionPayload", () => {
  it("allows name-only submissions with empty answers", () => {
    const result = validateSubmissionPayload({
      name: "Meera",
      isAnonymous: false,
      answers: [{ promptId: "p1", body: "   " }],
    });
    assert.equal(result.ok, true);
    assert.equal(result.data?.name, "Meera");
    assert.equal(result.data?.isAnonymous, false);
    assert.deepEqual(result.data?.answers, []);
  });

  it("keeps non-empty answers of unlimited length and preserves anonymous flag", () => {
    const longText = "Great memory! ".repeat(500);
    const result = validateSubmissionPayload({
      name: "Rohan",
      isAnonymous: true,
      answers: [
        { promptId: "p1", body: longText },
        { promptId: "p2", body: "" },
      ],
    });
    assert.equal(result.ok, true);
    assert.equal(result.data?.isAnonymous, true);
    assert.equal(result.data?.answers.length, 1);
    assert.equal(result.data?.answers[0]?.body, longText);
  });

  it("rejects invalid payloads", () => {
    assert.equal(validateSubmissionPayload(null).ok, false);
    assert.equal(validateSubmissionPayload({ name: "   " }).ok, false);
  });
});
