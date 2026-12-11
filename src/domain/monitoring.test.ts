import { describe, expect, it } from "vitest";
import { getActiveMonitoringItemId, type SIPMonitoringItem } from "./sip";

const measures: SIPMonitoringItem[] = [
  { id: "measure-1", indicatorId: "Q1", measure: "Reading proficiency", reviewSchedule: "Quarterly", responsiblePerson: "School Head", evidenceSource: "Assessment", adjustmentTrigger: "Below target" },
  { id: "measure-2", indicatorId: "Q2", measure: "Attendance", reviewSchedule: "Monthly", responsiblePerson: "Class Adviser", evidenceSource: "SF2", adjustmentTrigger: "Declining attendance" }
];

describe("active SMEA measure selection", () => {
  it("selects the first measure when no selection exists yet", () => {
    expect(getActiveMonitoringItemId(measures, "")).toBe("measure-1");
  });

  it("preserves a valid existing selection", () => {
    expect(getActiveMonitoringItemId(measures, "measure-2")).toBe("measure-2");
  });

  it("falls back to the first measure when the selected measure was removed", () => {
    expect(getActiveMonitoringItemId([measures[1]], "measure-1")).toBe("measure-2");
  });

  it("returns an empty selection when no measures exist", () => {
    expect(getActiveMonitoringItemId([], "measure-1")).toBe("");
  });
});
