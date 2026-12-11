import { describe, expect, it } from "vitest";
import { findIndicator, getCatalogSummary, getIndicators, getOutcomeTitle, validateCatalog } from "./indicatorCatalog";
import { findSchoolById, getDistricts, listDirectorySchools, searchSchools, validateSchoolDirectory } from "./schoolDirectory";
import { getStarterNarrative, getStarterNarrativeIds, validateStarterNarratives } from "./starterNarratives";

describe("migrated QBEDP indicator catalog", () => {
  it("preserves the original level-specific indicator counts", () => {
    expect(getCatalogSummary()).toMatchObject({ K6: 92, K10: 137, K12: 179, SEC: 179, uniqueAcrossLevels: 181 });
  });
  it("keeps level-specific descriptions for shared IDs", () => {
    expect(findIndicator("K6", "o2_2")?.title).toContain("Grade 6");
    expect(findIndicator("K10", "o2_2")?.title).toContain("Grade 10");
  });
  it("provides outcome names and validates IDs", () => {
    expect(getOutcomeTitle(1)).toContain("High-Performing Teachers");
    expect(validateCatalog()).toEqual([]);
    expect(getIndicators("K6")).toHaveLength(92);
  });
});
describe("migrated Aklan school directory", () => {
  it("preserves 380 schools across 19 districts", () => {
    expect(listDirectorySchools()).toHaveLength(380);
    expect(getDistricts()).toHaveLength(19);
    expect(validateSchoolDirectory()).toEqual([]);
  });
  it("can find Oquendo Elementary School by its source school ID", () => {
    expect(findSchoolById("114656")).toMatchObject({ name: "Oquendo Elementary School", district: "Balete" });
    expect(searchSchools("Oquendo", "Balete")).toHaveLength(1);
  });
  it("keeps the directory source year visible", () => {
    expect(findSchoolById("114656")?.sourceSchoolYear).toBe("SY 2024-2025");
    expect(findSchoolById("114656")?.verificationStatus).toBe("needs-review");
  });
});
describe("starter narrative library", () => {
  it("preserves all starter entries and aliases", () => {
    expect(getStarterNarrativeIds()).toHaveLength(70);
    expect(getStarterNarrative("o2_1e")).toBeDefined();
    expect(getStarterNarrative("o2_1e")).toEqual(getStarterNarrative("o2_1k"));
    expect(validateStarterNarratives()).toEqual([]);
  });
});
