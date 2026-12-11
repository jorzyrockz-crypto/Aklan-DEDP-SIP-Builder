import {
  AlignmentType, BorderStyle, Document, HeadingLevel, PageOrientation, Packer, Paragraph, Table, TextRun,
  TableCell, TableRow, WidthType
} from "docx";
import type { DocumentExportModel } from "../../domain/documentExport";
import { formatPHP } from "../../domain/finance";

const cell = (text: string, bold = false) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text: text || "NDA", bold })] })],
  borders: {
    top: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" },
    left: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" },
    right: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" }
  }
});
const row = (values: string[], header = false) => new TableRow({ children: values.map(v => cell(v, header)) });
const heading = (text: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel] = HeadingLevel.HEADING_1) => new Paragraph({ text, heading: level, spacing: { before: 280, after: 120 } });
const money = (v: number | null) => v === null ? "NDA" : formatPHP(v);
const table = (headers: string[], rows: TableRow[]) => new Table({ rows: [row(headers, true), ...rows], width: { size: 100, type: WidthType.PERCENTAGE } });

export function buildSipWordDocument(model: DocumentExportModel): Document {
  const { school, fiscalYears } = model;
  const children: (Paragraph | Table)[] = [
    new Paragraph({ text: "SCHOOLS DIVISION OF AKLAN", alignment: AlignmentType.CENTER, spacing: { before: 900 } }),
    new Paragraph({ text: school.name.toUpperCase(), alignment: AlignmentType.CENTER, heading: HeadingLevel.TITLE, spacing: { before: 300 } }),
    new Paragraph({ text: "SCHOOL IMPROVEMENT PLAN", alignment: AlignmentType.CENTER, heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: `Planning Period: ${school.planningStartYear}–${school.planningEndYear}`, alignment: AlignmentType.CENTER }),
    new Paragraph({ text: `School ID: ${school.schoolId}  |  District: ${school.district}`, alignment: AlignmentType.CENTER }),
    new Paragraph({ text: " " }),
    heading("Approval and Endorsement"),
    new Paragraph({ text: `Prepared by: ${school.schoolHead || "________________________"}` }),
    new Paragraph({ text: "School Head" }),
    new Paragraph({ text: "Reviewed by: ______________________________    Public Schools District Supervisor" }),
    new Paragraph({ text: "Approved by: ______________________________    Schools Division Superintendent" }),
    heading("School Profile"),
    ...[`School: ${school.name}`, `School ID: ${school.schoolId}`, `School Level: ${school.schoolLevel}`,
      `District: ${school.district}`, `Division: ${school.division}`, `Region: ${school.region}`].map(text => new Paragraph({ text })),
    heading("Acknowledgement"),
    new Paragraph({ text: "[TO BE COMPLETED — acknowledge the School Planning Team, teachers and staff, learners, parents, community stakeholders, and partners who contributed to SIP development. Personalize this section before official release.]" }),
    heading("Table of Contents"),
    ...[
      "I. DepEd Vision, Mission and Core Values",
      "II. School's Current Situation",
      "    A. Introducing the School",
      "    B. School Concerns on Access",
      "    C. School Concerns on Equity and Inclusion",
      "    D. School Concerns on Quality",
      "    E. School Concerns on Resilience and Wellbeing",
      "    F. School Concerns on Governance",
      "III. Improvement Plan — Key Performance Indicators",
      "IV. Financial Plan — Six-Year Indicative Financial Plan and Year 1 AIP",
      "V. School Monitoring, Evaluation and Adjustment (SMEA)",
      "VI. Risk Management",
      "VII. Appendices — SWOT, Cross-SWOT, and School Planning Team"
    ].map(text => new Paragraph({ text, spacing: { after: 80 } })),
    heading("I. DepEd Vision, Mission and Core Values"),
    ...[
      ["DepEd Vision", model.narrative.vision], ["DepEd Mission", model.narrative.mission], ["Core Values", model.narrative.coreValues]
    ].flatMap(([title, field]) => {
      const value = field as typeof model.narrative.vision;
      return [heading(String(title), HeadingLevel.HEADING_2), new Paragraph({ text: value.text || "[TO BE COMPLETED — no content entered]" }),
        new Paragraph({ text: `Evidence: ${value.evidence || "Not provided"} | Review status: ${value.status}` })];
    }),
    heading("II. School's Current Situation"),
    ...[
      ["A. Introducing the School", model.narrative.schoolIntroduction],
      ["B. School Concerns on Access", model.narrative.access],
      ["C. School Concerns on Equity and Inclusion", model.narrative.equityInclusion],
      ["D. School Concerns on Quality", model.narrative.quality],
      ["E. School Concerns on Resilience and Wellbeing", model.narrative.resilienceWellbeing],
      ["F. School Concerns on Governance", model.narrative.governance]
    ].flatMap(([title, field]) => {
      const value = field as typeof model.narrative.schoolIntroduction;
      return [heading(String(title), HeadingLevel.HEADING_2), new Paragraph({ text: value.text || "[TO BE COMPLETED — no content entered]" }),
        new Paragraph({ text: `Evidence: ${value.evidence || "Not provided"} | Review status: ${value.status}` })];
    }),
    heading("III. Improvement Plan"),
    new Paragraph({ text: "Key Performance Indicators, baselines, and annual targets are presented in the Targets & Baselines and Financial Plan workspaces. See the exported planning tables and validate each value against its source." }),
    heading("PPA Directory"),
    new Paragraph({ text: "Programs, projects, and activities below are exported from the saved PPA records. Draft or review status is retained." })
  ];
  children.push(heading("Stock Taking Decisions", HeadingLevel.HEADING_2));
  if (model.stockTakingRows.length) children.push(table(
    ["QBEDP Outcome", "Indicator", "Sub-indicator / School Level", "School Applicability", "Applicability Justification", "Action", "Interventions / Attributed PAPs", "Reason / Justification / Modification", "Source"],
    model.stockTakingRows.map(r => row([r.outcomeTitle, r.indicatorId + " — " + r.indicatorTitle, r.component, r.applicability, r.applicabilityReason, r.action === "not-applicable" ? "NOT APPLICABLE" : r.action.toUpperCase(), r.attributedPAPs, r.reason, r.sourceSheet + " row " + r.sourceRow]))
  )); else children.push(new Paragraph({ text: "[No Stop / Continue / Modify stock-taking decisions entered]" }));
  children.push(heading("Key and Immediate Challenges", HeadingLevel.HEADING_2));
  if (model.challengeRows.length) children.push(table(
    ["QBEDP Indicator", "Key Major Challenge (Strategic / Systemic)", "Immediate Challenge (Operational)", "Baseline", "Target", "Actual", "Gap Analysis", "Root Causes / Evidence", "Strategic Directions", "Status"],
    model.challengeRows.map(r => row([r.indicatorId + " — " + r.indicatorTitle, r.keyMajorChallenge, r.immediateChallenge, r.baseline, r.target, r.actual, r.gapAnalysis, r.rootCauses, r.strategicDirections, r.status]))
  )); else children.push(new Paragraph({ text: "[No key or immediate challenges entered]" }));
  if (model.ppaRows.length) children.push(table(
    ["PPA Code", "Program / Project", "Outcome", "Strategic Direction", "Strategic Intervention", "Lead", "Beneficiaries", "Period", "Linked QBEDP Indicators", "Expected Outputs", "Status"],
    model.ppaRows.map(p => row([p.code, p.name, String(p.outcome || "NDA"), p.strategicDirection, p.strategicIntervention, p.leadPerson, p.beneficiaries,
      [p.startDate, p.endDate].filter(Boolean).join(" to ") || "NDA", p.linkedIndicators, p.outputs, p.status]))
  )); else children.push(new Paragraph({ text: "No PPA records have been entered." }));
  children.push(heading("Financial Plan"));
  children.push(new Paragraph({ text: "Annual approved budget is shown as NDA when allocations are absent or any included allocation remains unknown. See Funding Ledger for all funding stages and sources." }));
  const financialHeaders = ["Outcome", "QBEDP Indicator", "PPA", "Strategy", "Objectives and PPAs / Interventions", "Expected Output", "Performance Indicator",
    ...fiscalYears.map(y => `${y} Physical Target`), ...fiscalYears.map(y => `${y} Approved Budget`)];
  if (model.financialRows.length) children.push(table(financialHeaders, model.financialRows.map(r => row([
    r.outcome ? String(r.outcome) : "Not mapped", `${r.indicatorId} — ${r.indicatorTitle}`, `${r.ppaCode} — ${r.ppaName}`,
    r.strategy, r.objective, r.expectedOutput, r.performanceIndicator,
    ...fiscalYears.map(y => r.physicalTargets[y] === null ? "NDA" : String(r.physicalTargets[y])),
    ...fiscalYears.map(y => money(r.approvedCentavos[y] ?? null))
  ])))); else children.push(new Paragraph({ text: "No Financial Plan lines have been entered." }));
  children.push(heading("Annual Implementation Plan"));
  if (model.aipRows.length) children.push(table(
    ["Year", "Program / Project", "Output", "Activity", "Physical Target", "MOOE", "SEF", "Others", "Total", "Linked PPA", "Responsible Person", "Means of Verification", "Remarks"],
    model.aipRows.map(r => row([String(r.fiscalYear), r.project, r.output, r.activity, r.physicalTarget,
      money(r.mooeCentavos), money(r.sefCentavos), money(r.othersCentavos), money(r.totalCentavos),
      r.linkedPPA, r.responsiblePerson, r.meansOfVerification, r.remarks]))
  )); else children.push(new Paragraph({ text: "No AIP activities have been entered." }));
  children.push(heading("Funding Ledger"));
  children.push(new Paragraph({ text: "Each saved funding allocation is listed separately. NDA means not entered or unavailable; ₱0.00 is a recorded zero." }));
  if (model.fundingRows.length) children.push(table(
    ["Section", "Parent Record", "Fiscal Year", "Source", "Proposed", "Approved", "Obligated", "Disbursed", "Actual Expense", "Liquidated", "Evidence", "Reference No.", "Remarks"],
    model.fundingRows.map(r => row([r.section, r.parent, String(r.fiscalYear), r.source,
      money(r.proposedCentavos), money(r.approvedCentavos), money(r.obligatedCentavos), money(r.disbursedCentavos),
      money(r.actualExpenseCentavos), money(r.liquidatedCentavos), r.evidence, r.referenceNumber, r.remarks]))
  )); else children.push(new Paragraph({ text: "No funding allocations have been entered." }));
  children.push(heading("V. School Monitoring, Evaluation and Adjustment (SMEA)"));
  children.push(new Paragraph({ text: model.narrative.monitoringEvaluation.text || "[TO BE COMPLETED — no monitoring and evaluation narrative entered]" }));
  children.push(new Paragraph({ text: `Evidence: ${model.narrative.monitoringEvaluation.evidence || "Not provided"} | Review status: ${model.narrative.monitoringEvaluation.status}` }));
  if (model.narrative.monitoringItems.length) children.push(table(["QBEDP Indicator", "Measure / Target", "Review Schedule", "Responsible Person", "Evidence Source", "Adjustment Trigger"], model.narrative.monitoringItems.map(m => row([m.indicatorId, m.measure, m.reviewSchedule, m.responsiblePerson, m.evidenceSource, m.adjustmentTrigger]))));
  else children.push(new Paragraph({ text: "[No structured SMEA monitoring measures entered]" }));
  const monitoringReviews = model.narrative.monitoringReviews ?? [];
  children.push(heading("SMEA Review and Accomplishment Log", HeadingLevel.HEADING_2));
  if (monitoringReviews.length) children.push(table(
    ["Measure ID", "Review Date", "Actual Accomplishment", "Status", "Analysis vs. Target", "Corrective Action", "Evidence"],
    monitoringReviews.map(review => row([review.monitoringItemId, review.reviewDate, review.actual, review.status, review.analysis, review.correctiveAction, review.evidence]))
  ));
  else children.push(new Paragraph({ text: "[No SMEA review or accomplishment records entered]" }));
  children.push(heading("VI. Risk Management"));
  children.push(new Paragraph({ text: model.narrative.riskManagement.text || "[TO BE COMPLETED — no risk management narrative entered]" }));
  children.push(new Paragraph({ text: `Evidence: ${model.narrative.riskManagement.evidence || "Not provided"} | Review status: ${model.narrative.riskManagement.status}` }));
  if (model.narrative.riskItems.length) children.push(table(["Risk", "Likelihood", "Impact", "Mitigation", "Contingency", "Owner", "Review Trigger", "Evidence"], model.narrative.riskItems.map(r => row([r.risk, r.likelihood, r.impact, r.mitigation, r.contingency, r.owner, r.reviewTrigger, r.evidence]))));
  else children.push(new Paragraph({ text: "[No structured risk entries entered]" }));
  children.push(heading("VII. Appendices"));
  children.push(heading("A. SWOT Analysis", HeadingLevel.HEADING_2));
  if (model.swotRows.length) children.push(table(["Scope", "Category", "Title", "Existing Strategies / Attributed Interventions", "Analysis", "Evidence", "QBEDP Indicator", "Possible Root Cause", "Strategic Response", "Status"], model.swotRows.map(r => row([r.scope, r.category, r.title, r.attributedInterventions, r.description, r.evidence, r.indicatorId, r.rootCause, r.strategicResponse, r.status]))));
  else children.push(new Paragraph({ text: "[TO BE COMPLETED — no SWOT entries recorded]" }));
  children.push(heading("B. Cross-SWOT Analysis", HeadingLevel.HEADING_2));
  if (model.narrative.crossSWOTItems.length) children.push(table(["Quadrant", "Linked SWOT Entry IDs", "Strategy", "Evidence / Rationale"], model.narrative.crossSWOTItems.map(x => row([x.quadrant, x.linkedEntryIds.join(", "), x.strategy, x.evidence]))));
  else children.push(new Paragraph({ text: "[TO BE COMPLETED — no Cross-SWOT strategies entered]" }));
  children.push(heading("C. Members of the School Planning Team", HeadingLevel.HEADING_2));
  if (model.narrative.planningTeam.length) children.push(table(["Name", "Role / Designation", "Sector"], model.narrative.planningTeam.map(m => row([m.name, m.role, m.sector]))));
  else children.push(new Paragraph({ text: "[TO BE COMPLETED — no planning team members entered]" }));
  children.push(heading("Data Quality and Export Notes"));
  children.push(new Paragraph({ text: `Values requiring verification: ${model.missingOrFlaggedValues}` }));
  children.push(new Paragraph({ text: `Export generated: ${new Date(model.generatedAt).toLocaleString()}` }));
  for (const issue of model.issues) children.push(new Paragraph({ text: `${issue.severity.toUpperCase()}: ${issue.message}` }));
  children.push(new Paragraph({ text: "END OF DOCUMENT", alignment: AlignmentType.CENTER, spacing: { before: 300 } }));
  return new Document({ sections: [{ properties: { page: { size: { orientation: PageOrientation.LANDSCAPE }, margin: { top: 600, right: 600, bottom: 600, left: 600 } } }, children }] });
}
export async function exportSipDocx(model: DocumentExportModel): Promise<Blob> {
  return Packer.toBlob(buildSipWordDocument(model));
}