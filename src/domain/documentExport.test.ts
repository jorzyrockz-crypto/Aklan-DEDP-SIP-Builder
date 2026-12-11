import { describe, expect, it } from "vitest";
import { buildDocumentExportModel } from "./documentExport";
import { createEmptyNarrative, createEmptySchoolSIP, type SchoolSIP } from "./sip";

const sip: SchoolSIP = {
  id: "school-1", version: 1, updatedAt: "2026-12-11T00:00:00.000Z",
  school: {
    id: "school-1", name: "Sample Elementary School", schoolId: "123456", schoolLevel: "K6",
    district: "Sample District", division: "Aklan", region: "VI", schoolHead: "School Head",
    schoolYear: "2026-2027", planningStartYear: 2026, planningEndYear: 2028
  },
  targets: {}, ppas: [], challenges: [{ id: "challenge-1", indicatorId: "QBEDP-1", title: "Low reading proficiency", keyMajorChallenge: "Persistent reading proficiency gap", immediateChallenge: "Limited guided reading sessions", baseline: { value: 10, status: "verified", source: "school-record", evidence: "Reading assessment" }, target: { value: 20, status: "unverified", source: "manual-entry" }, actual: { value: null, status: "missing", source: "none" }, gapAnalysis: "Baseline below target", challengeStatement: "Limited guided reading sessions", rootCauses: [{ id: "cause-1", statement: "Limited reading materials", evidence: "Inventory", category: "Learning resources" }], strategicDirections: ["Strengthen guided reading"], status: "draft" }],
  stockTakingReviews: [{ id: "stock-1", indicatorId: "stock_o1_1", component: "", action: "continue", attributedPAPs: "Project SALIKSIK Guro", reason: "Retain the intervention after review." }],
  swotEntries: [{ id: "swot-1", category: "weakness", title: "Reading gap", description: "Reading proficiency remains below target.", evidence: "Reading assessment", indicatorId: "QBEDP-1", rootCause: "", strategicResponse: "", status: "validated", attributedInterventions: "Project Basa" }],
  organizationalSwotEntries: [{ id: "org-1", category: "opportunity", title: "Community reading partners", description: "Local volunteers are available.", evidence: "Consultation minutes", rootCause: "", strategicResponse: "", status: "draft", scope: "organizational" }],
  planningPPAs: [{
    id: "ppa-1", code: "PPA-01", name: "Reading Recovery", acronym: "RR",
    description: "Targeted reading intervention.", strategicDirection: "Improve foundational literacy", strategicIntervention: "Provide structured reading remediation", linkedChallengeIds: ["challenge-1"],
    linkedIndicatorIds: ["QBEDP-1"], outcome: 1, leadPerson: "Reading Coordinator",
    beneficiaries: "Identified learners", startDate: "2026-06-01", endDate: "2027-03-31",
    outputs: [{ id: "out-1", description: "Reading sessions delivered", measure: "Learners served",
      target: "20 learners", verificationSource: "Session logs" }], status: "draft"
  }],
  financialPlan: {
    periodStart: 2026, periodEnd: 2027,
    lines: [{
      id: "line-1", ppaId: "ppa-1", indicatorId: "QBEDP-1", strategy: "Strengthen foundational literacy", objective: "Improve reading proficiency",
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

describe("planning horizon and financial cycle", () => {
  it("keeps the ten-year SIP horizon separate from the initial three-year financial plan", () => {
    const school = {
      id: "new-school", name: "Sample Elementary School", schoolId: "123456", schoolLevel: "K6" as const,
      district: "Sample District", division: "Aklan", region: "VI", schoolHead: "",
      schoolYear: "2026-2027", planningStartYear: 2026, planningEndYear: 2035
    };
    const created = createEmptySchoolSIP(school);
    expect(created.school.planningEndYear).toBe(2035);
    expect(created.financialPlan.periodStart).toBe(2026);
    expect(created.financialPlan.periodEnd).toBe(2028);
  });
});

describe("document export mapping", () => {
  it("exports PPA directory details and preserves linked records", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.ppaRows[0]).toMatchObject({
      code: "PPA-01", name: "Reading Recovery", leadPerson: "Reading Coordinator",
      linkedIndicators: "QBEDP-1", linkedChallenges: "challenge-1"
    });
    expect(model.ppaRows[0].outputs).toContain("Session logs");
    expect(model.ppaRows[0].strategicDirection).toBe("Improve foundational literacy");
    expect(model.ppaRows[0].strategicIntervention).toBe("Provide structured reading remediation");
    expect(model.financialRows[0].strategy).toBe("Strengthen foundational literacy");
    expect(model.financialRows[0].ppaCode).toBe("PPA-01");
    expect(model.aipRows[0].linkedPPA).toBe("PPA-01");
  });

  it("exports stock-taking decisions with their source indicator", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.stockTakingRows[0]).toMatchObject({ indicatorId: "stock_o1_1", action: "continue", attributedPAPs: "Project SALIKSIK Guro", sourceSheet: "Stock Taking -Outcome 1", sourceRow: 6 });
  });

  it("preserves conditional school applicability decisions in document exports", () => {
    const model = buildDocumentExportModel({
      ...sip,
      stockTakingReviews: [{
        id: "stock-conditional", indicatorId: "stock_o4_3", component: "English",
        action: "not-applicable", attributedPAPs: "",
        reason: "The school offers Kindergarten to Grade 6 only.",
        applicability: "not-applicable",
        applicabilityReason: "Grade 10 is outside the school's grade offerings."
      }]
    });
    expect(model.stockTakingRows[0]).toMatchObject({
      action: "not-applicable",
      applicability: "not-applicable",
      applicabilityReason: "Grade 10 is outside the school's grade offerings."
    });
  });

  it("exports workbook-aligned challenge fields and root-cause evidence", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.challengeRows[0]).toMatchObject({ keyMajorChallenge: "Persistent reading proficiency gap", immediateChallenge: "Limited guided reading sessions" });
    expect(model.challengeRows[0].rootCauses).toContain("Inventory");
  });

  it("keeps missing financial values distinct from recorded zero", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.financialRows[0].physicalTargets[2026]).toBeNull();
    expect(model.financialRows[0].approvedCentavos[2026]).toBeNull();
    expect(model.financialRows[0].approvedCentavos[2027]).toBe(0);
    expect(model.aipRows[0].mooeCentavos).toBe(0);
    expect(model.aipRows[0].sefCentavos).toBe(0);
    expect(model.aipRows[0].othersCentavos).toBe(0);
    expect(model.aipRows[0].totalCentavos).toBe(0);
  });

  it("includes empty narrative placeholders without inventing school content", () => {
    const model = buildDocumentExportModel(sip);
    expect(model.narrative.schoolIntroduction.text).toBe("");
    expect(model.narrative.schoolIntroduction.status).toBe("draft");
    expect(model.narrative.planningTeam).toEqual([]);
    expect(model.swotRows).toHaveLength(2);
    expect(model.swotRows.find(row => row.scope === "organizational")?.title).toBe("Community reading partners");
  });

  it("preserves structured SMEA, risk, and Cross-SWOT records", () => {
    const narrative = createEmptyNarrative();
    narrative.monitoringItems.push({ id: "m1", indicatorId: "QBEDP-1", measure: "Learners served", reviewSchedule: "Quarterly", responsiblePerson: "School Head", evidenceSource: "SMEA", adjustmentTrigger: "Target missed" });
    narrative.riskItems.push({ id: "r1", risk: "Classroom access disruption", likelihood: "Medium", impact: "High", mitigation: "Preventive maintenance", contingency: "Temporary learning space", owner: "School Head", reviewTrigger: "Damage reported", evidence: "Risk assessment" });
    narrative.crossSWOTItems.push({ id: "c1", quadrant: "SO", linkedEntryIds: ["sw1", "op1"], strategy: "Use community partnership to extend reading support", evidence: "Consultation minutes" });
    const model = buildDocumentExportModel({ ...sip, narrative });
    expect(model.narrative.monitoringItems[0].reviewSchedule).toBe("Quarterly");
    expect(model.narrative.riskItems[0].mitigation).toBe("Preventive maintenance");
    expect(model.narrative.crossSWOTItems[0].quadrant).toBe("SO");
  });

  it("exports all funding stages with source, evidence, and references", () => {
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