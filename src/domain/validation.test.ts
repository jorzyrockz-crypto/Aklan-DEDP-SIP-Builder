import { describe, expect, it } from "vitest";
import { validateDataValue } from "./validation";
import type { DataValue } from "./sip";
import { validateSchoolSIP } from "./validation";
import { createEmptySchoolSIP } from "./sip";
import { getIndicators } from "./indicatorCatalog";
describe("data value validation", () => {
  it("accepts a verified zero with evidence", () => {
    const v: DataValue = { value:0,status:"verified",source:"official-report",evidence:"School report p. 2" };
    expect(validateDataValue(v,"x").filter(i=>i.severity==="error")).toHaveLength(0);
  });
  it("rejects missing value marked verified", () => {
    const v: DataValue = { value:null,status:"verified",source:"official-report" };
    expect(validateDataValue(v,"x").some(i=>i.severity==="error")).toBe(true);
  });
  it("flags system estimates", () => {
    const v: DataValue = { value:10,status:"estimated",source:"system-estimate" };
    expect(validateDataValue(v,"x").some(i=>i.message.includes("Estimated"))).toBe(true);
  });
});

describe("SIP planning traceability", () => {
  it("flags missing challenge, SWOT, indicator, and target links", () => {
    const sip = createEmptySchoolSIP({
      id: "test", name: "Sample ES", schoolId: "123456", schoolLevel: "K6",
      district: "Sample", division: "Aklan", region: "VI", schoolHead: "",
      schoolYear: "2026-2027", planningStartYear: 2026, planningEndYear: 2028
    });
    const indicatorId = getIndicators("K6")[0].id;
    sip.challenges.push({
      id: "challenge-1", indicatorId, sourceSwotEntryId: "missing-swot", title: "Test challenge",
      baseline: { value: null, status: "missing", source: "none" },
      target: { value: null, status: "missing", source: "none" },
      actual: { value: null, status: "missing", source: "none" },
      gapAnalysis: "", challengeStatement: "", rootCauses: [], strategicDirections: [], status: "draft"
    });
    sip.planningPPAs.push({
      id: "ppa-1", code: "PPA-1", name: "Test PPA", acronym: "", description: "",
      linkedChallengeIds: ["missing-challenge", "challenge-1"], linkedIndicatorIds: ["INVALID"],
      outcome: 1, leadPerson: "", beneficiaries: "", startDate: "", endDate: "", outputs: [], status: "draft"
    });
    const issues = validateSchoolSIP(sip);
    expect(issues.some(issue => issue.message.includes("SWOT entry that does not exist"))).toBe(true);
    expect(issues.some(issue => issue.message.includes("Add the linked QBEDP indicator to Targets"))).toBe(true);
    expect(issues.some(issue => issue.message.includes("PPA references missing improvement challenge"))).toBe(true);
    expect(issues.some(issue => issue.message.includes("not in the current school-level catalog"))).toBe(true);
  });
});
