import { describe, expect, it } from "vitest";
import { validateChallengeDraft, validateRootCause } from "./improvement";

describe("root-cause evidence validation", () => {
  it("accepts a cause with its own evidence and category", () => {
    expect(validateRootCause({ statement: "Irregular learner attendance", evidence: "Attendance register review", category: "Learner-related" })).toEqual([]);
  });
  it("rejects a cause without its own evidence", () => {
    expect(validateRootCause({ statement: "Irregular learner attendance", evidence: " ", category: "Learner-related" })).toContain("Add evidence specific to this root cause.");
  });
  it("requires a cause statement and category", () => {
    expect(validateRootCause({ statement: "", evidence: "Interview notes", category: "" })).toHaveLength(2);
  });
});
describe("challenge validation", () => {
  it("requires both a title and a challenge statement", () => {
    expect(validateChallengeDraft(" ", "")).toHaveLength(2);
  });
  it("accepts a documented challenge", () => {
    expect(validateChallengeDraft("Priority reading gap", "Learners need additional reading support based on assessment evidence.")).toEqual([]);
  });
});
