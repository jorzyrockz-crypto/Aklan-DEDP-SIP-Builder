import { describe, expect, it } from "vitest";
import { countSWOTByCategory, validateSWOTEntry } from "./swot";
import type { SWOTEntry } from "./sip";

const entry = (patch: Partial<SWOTEntry> = {}): SWOTEntry => ({
  id: "1", category: "strength", title: "Reading volunteers", description: "Community members support reading sessions.",
  evidence: "Volunteer attendance log", indicatorId: "", rootCause: "", strategicResponse: "", status: "draft", ...patch
});

describe("SWOT evidence validation", () => {
  it("accepts an entry with a title, description, and evidence", () => {
    expect(validateSWOTEntry(entry())).toEqual([]);
  });
  it("requires all three evidence fields", () => {
    expect(validateSWOTEntry(entry({ title: " ", description: "", evidence: " " }))).toHaveLength(3);
  });
  it("does not treat an unsupported narrative as validated", () => {
    expect(validateSWOTEntry(entry({ evidence: "" }))).toContain("Add an evidence or source reference.");
  });
});
describe("SWOT category counts", () => {
  it("counts each category independently", () => {
    expect(countSWOTByCategory([
      entry(), entry({ id: "2", category: "weakness" }), entry({ id: "3", category: "threat" }), entry({ id: "4", category: "opportunity" })
    ])).toEqual({ strength: 1, weakness: 1, opportunity: 1, threat: 1 });
  });
});
