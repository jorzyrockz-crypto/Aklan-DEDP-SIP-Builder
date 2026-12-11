import { describe, expect, it } from "vitest";
import { buildDocumentExportModel } from "./documentExport";
import type { SchoolSIP } from "./sip";

const sip: SchoolSIP = {
  id: "school-1", version: 1, updatedAt: "2026-12-11T00:00:00.000Z",
  school: {
    id: "school-1", name: "Sample Elementary School", schoolId: "123456", schoolLevel: "K6",
    district: "Sample District", division: "Aklan", region: "VI", schoolHead: "School Head",
    schoolYear: "2026-2027", planningStartYear: 2026, planningEndYear: 2028
  },
  targets: {}, ppas: [], challenges: [],
  planningPPAs: [{
    id: "ppa-1", code: "PPA-01", name: "Reading Recovery", acronym: "RR",
    description: "Targeted reading intervention.", linkedChallengeIds: ["challenge-1"],
    linkedIndicatorIds: ["QBEDP-1"], outcome: 1, leadPerson: "Reading Coordinator",
    beneficiaries: "Identified learners", startDate: "2026-06-01", endDate: "2027-03-31",
    outputs: [{ id: "out-1", description: "Reading sessions delivered", measure: "Learners served",
      target: "20 learners", verificationSource: "Session logs" }], status: "draft"
  }],
  financialPlan: {
    periodStart: 2026, periodEnd: 2027,
    lines: [{
      id: "line-1", ppaId: "ppa-1", indicatorId: "QBEDP-1", objective: "Improve reading proficiency",
      expectedOutput: "Learners receive intervention", performanceIndicator: "Number of learners served",
      physicalTargets: [{ fiscalYear: 2026, value: null, unit: "learners", status: "missing" }],
      allocations: [
        { id: "fa-1", fiscalYear: 2026, source: "MOOE", proposedCentavos: 100000, approvedCentavos: null,
          obligatedCentavos: null, disbursedCentavos: null, actualExpenseCentavos: null, liquidatedCentavos: null },
        { id: "fa-2", fiscalYear: 2027, source: "SEF", proposedCentavos: 0, approvedCentavos: 0,
          obligatedCentavos: 0, disbursedCentavos: 0, actualExpenseCentavos: 0, liquidatedCentavos: 0 }
      ]
    }],
    aipActivities: [{
      id: "aip-1", fiscalYear: 2026, ppaId: "ppa-1", financialPlanLineId: "line-1",
      output: "Reading sessions", activity: "Conduct intervention", physicalTarget: "20 learners",
      allocations: [{ id: "aip-fa-1", fiscalYear: 2026, source: "MOOE", proposedCentavos: 50000,
        approvedCentavos: 0, obligatedCentavos: 0, disbursedCentavos: null,
        actualExpenseCentavos: null, liquidatedCentavos: null }],
      responsiblePerson: "Reading Coordinator", meansOfVerification: "Session logs", remarks: "Pilot"
    }]
  }
};

describe("document export mapping", () => {
  it("exports PPA directory details and preserves linked records", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.ppaRows[0]).toMatchObject({
      code: "PPA-01", name: "Reading Recovery", leadPerson: "Reading Coordinator",
      linkedIndicators: "QBEDP-1", linkedChallenges: "challenge-1"
    });
    expect(model.ppaRows[0].outputs).toContain("Session logs");
    expect(model.financialRows[0].ppaCode).toBe("PPA-01");
    expect(model.aipRows[0].linkedPPA).toBe("PPA-01");
  });

  it("keeps missing financial values distinct from recorded zero", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.financialRows[0].physicalTargets[2026]).toBeNull();
    expect(model.financialRows[0].approvedCentavos[2026]).toBeNull();
    expect(model.financialRows[0].approvedCentavos[2027]).toBe(0);
    expect(model.aipRows[0].mooeCentavos).toBe(0);
    expect(model.aipRows[0].sefCentavos).toBe(0);\n    expect(model.aipRows[0].othersCentavos).toBe(0);\n    expect(model.aipRows[0].totalCentavos).toBe(0);
  });

  it("includes empty narrative placeholders without inventing school content", () => {\n    const model = buildDocumentExportModel(sip);\n    expect(model.narrative.schoolIntroduction.text).toBe("");\n    expect(model.narrative.schoolIntroduction.status).toBe("draft");\n    expect(model.narrative.planningTeam).toEqual([]);\n    expect(model.swotRows).toEqual([]);\n  });\n\n  it("exports all funding stages with source, evidence, and references", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.fundingRows).toHaveLength(3);
    expect(model.fundingRows[0]).toMatchObject({
      section: "Financial Plan", source: "MOOE", proposedCentavos: 100000, approvedCentavos: null
    });
    expect(model.fundingRows[2]).toMatchObject({
      section: "AIP", source: "MOOE", approvedCentavos: 0, disbursedCentavos: null
    });
  });
});