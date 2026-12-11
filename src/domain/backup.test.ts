import { describe, expect, it } from "vitest";
import { createEmptySchoolSIP } from "./sip";
import { createBackup, parseBackup, serializeBackup } from "./backup";

function school(id: string, schoolId = "123456", schoolYear = "2026-2027") {
  return createEmptySchoolSIP({
    id, name: "Sample Elementary School", schoolId, schoolLevel: "K6",
    district: "Sample District", division: "Aklan", region: "VI",
    schoolHead: "", schoolYear, planningStartYear: 2026, planningEndYear: 2028
  });
}

describe("versioned offline backup", () => {
  it("round-trips a valid school record without changing values", () => {
    const original = school("school-a");
    const parsed = parseBackup(serializeBackup([original], "2.0.0"));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.backup.schools[0]).toEqual(original);
  });

  it("rejects malformed JSON and unrelated JSON", () => {
    expect(parseBackup("{").ok).toBe(false);
    expect(parseBackup(JSON.stringify({ schools: [] })).ok).toBe(false);
  });

  it("rejects unsupported schema versions rather than guessing a migration", () => {
    const backup = createBackup([school("school-a")], "2.0.0");
    expect(parseBackup(JSON.stringify({ ...backup, schemaVersion: 99 }))).toMatchObject({
      ok: false, issues: [{ code: "UNSUPPORTED_VERSION" }]
    });
  });

  it("detects duplicate internal IDs and duplicate school-year records", () => {
    const duplicateId = { ...createBackup([school("same")], "2.0.0"), schools: [school("same"), school("same", "999999")] };
    expect(parseBackup(JSON.stringify(duplicateId))).toMatchObject({
      ok: false, issues: [{ code: "DUPLICATE_ID" }]
    });
    const duplicateYear = { ...createBackup([school("a")], "2.0.0"), schools: [school("a"), school("b", " 123456 ", "2026-2027")] };
    expect(parseBackup(JSON.stringify(duplicateYear))).toMatchObject({
      ok: false, issues: [{ code: "DUPLICATE_SCHOOL_YEAR" }]
    });
  });

  it("rejects malformed nested financial and target records", () => {
    const malformedFinancial = createBackup([school("school-a")], "2.0.0");
    malformedFinancial.schools[0].financialPlan.lines = [null as never];
    expect(parseBackup(JSON.stringify(malformedFinancial))).toMatchObject({
      ok: false, issues: [{ code: "INVALID_RECORD" }]
    });
    const malformedTarget = createBackup([school("school-b")], "2.0.0");
    malformedTarget.schools[0].targets = {
      "indicator-1": {
        indicatorId: "indicator-1", source: "SIP", baseline: { value: null, status: "invalid", source: "none" } as never,
        targets: [], remarks: ""
      }
    };
    expect(parseBackup(JSON.stringify(malformedTarget))).toMatchObject({
      ok: false, issues: [{ code: "INVALID_RECORD" }]
    });
  });

  it("keeps an empty backup valid but warns the user", () => {
    const parsed = parseBackup(serializeBackup([], "2.0.0"));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.warnings).toContain("The backup contains no school records.");
  });
});
