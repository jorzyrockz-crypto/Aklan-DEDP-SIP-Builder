import { describe, expect, it } from "vitest";
import type { PlanningPPA } from "./sip";
import { validatePPAOutput, validatePlanningPPA } from "./ppa";

const validPPA: PlanningPPA = {
  id: "ppa-1", code: "PPA-01", name: "Reading Recovery", acronym: "RR",
  description: "Provide targeted reading intervention based on assessment results.",
  linkedChallengeIds: ["challenge-1"], linkedIndicatorIds: ["QBEDP-1"], outcome: 1,
  leadPerson: "Reading Coordinator", beneficiaries: "Identified struggling readers",
  startDate: "2026-06-01", endDate: "2027-03-31",
  outputs: [{ id: "out-1", description: "Learners receive structured sessions", measure: "Number of learners served", target: "20 learners", verificationSource: "Session logs and progress monitoring" }],
  status: "draft"
};

describe("PPA validation", () => {
  it("accepts a complete draft", () => {
    expect(validatePlanningPPA(validPPA)).toEqual([]);
  });
  it("requires core planning details and at least one output", () => {
    expect(validatePlanningPPA({ ...validPPA, name: " ", outcome: 0, leadPerson: "", beneficiaries: "", outputs: [] })).toContain("Enter a PPA name.");
    expect(validatePlanningPPA({ ...validPPA, outputs: [] })).toContain("Add at least one expected output.");
  });
  it("rejects an end date before the start date", () => {
    expect(validatePlanningPPA({ ...validPPA, endDate: "2026-05-31" })).toContain("End date cannot be earlier than start date.");
  });
  it("requires output measure, target, and verification", () => {
    expect(validatePPAOutput({ description: "Output", measure: "", target: "", verificationSource: "" })).toHaveLength(3);
  });
  it("does not require financial or actual performance data", () => {
    expect(validatePlanningPPA({ ...validPPA, outputs: [{ ...validPPA.outputs[0], target: "To be determined during implementation" }] })).toEqual([]);
  });
});
