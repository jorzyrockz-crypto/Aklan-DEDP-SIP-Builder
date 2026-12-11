import ExcelJS from "exceljs";
import type { DocumentExportModel } from "../../domain/documentExport";

export async function exportSipWorkbook(model: DocumentExportModel): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Aklan DEDP SIP Builder";
  workbook.created = new Date(model.generatedAt);
  workbook.subject = "School Improvement Plan, PPA, Financial Plan and Annual Implementation Plan";
  const ppa = workbook.addWorksheet("PPA Directory");
  ppa.columns = [
    { header: "PPA Code", key: "code", width: 18 }, { header: "Program / Project", key: "name", width: 34 },
    { header: "Acronym", key: "acronym", width: 16 }, { header: "QBEDP Outcome", key: "outcome", width: 16 },
    { header: "Lead Person", key: "leadPerson", width: 24 }, { header: "Beneficiaries", key: "beneficiaries", width: 28 },
    { header: "Description", key: "description", width: 42 }, { header: "Strategic Direction", key: "strategicDirection", width: 42 }, { header: "Strategic Intervention", key: "strategicIntervention", width: 42 }, { header: "Start Date", key: "startDate", width: 15 },
    { header: "End Date", key: "endDate", width: 15 }, { header: "Linked Indicator IDs", key: "linkedIndicators", width: 28 },
    { header: "Linked Challenge IDs", key: "linkedChallenges", width: 28 },
    { header: "Expected Outputs (description | measure | target | verification)", key: "outputs", width: 60 },
    { header: "Status", key: "status", width: 16 }
  ];
  model.ppaRows.forEach(r => ppa.addRow(r));
  styleSheet(ppa);
  const financial = workbook.addWorksheet("Financial Plan");
  const fy = model.fiscalYears;
  financial.columns = [
    { header: "QBEDP Outcome", key: "outcome", width: 16 },
    { header: "QBEDP Indicator ID", key: "indicatorId", width: 20 },
    { header: "QBEDP Indicator", key: "indicatorTitle", width: 38 },
    { header: "PPA Code", key: "ppaCode", width: 18 },
    { header: "PPA / Strategy", key: "ppaName", width: 34 },
    { header: "Strategy", key: "strategy", width: 38 }, { header: "Objectives and PPAs / Interventions", key: "objective", width: 42 },
    { header: "Expected Output", key: "expectedOutput", width: 34 },
    { header: "Performance Indicator", key: "performanceIndicator", width: 30 },
    ...fy.map(y => ({ header: `${y} Physical Target`, key: `physical_${y}`, width: 19 })),
    ...fy.map(y => ({ header: `${y} Approved Budget (PHP)`, key: `budget_${y}`, width: 23 }))
  ];
  for (const r of model.financialRows) {
    const item: Record<string, string | number | null> = {
      outcome: r.outcome === null ? "Not mapped" : r.outcome, indicatorId: r.indicatorId, indicatorTitle: r.indicatorTitle,
      ppaCode: r.ppaCode, ppaName: r.ppaName, strategy: r.strategy, objective: r.objective,
      expectedOutput: r.expectedOutput, performanceIndicator: r.performanceIndicator
    };
    for (const y of fy) {
      item[`physical_${y}`] = r.physicalTargets[y];
      item[`budget_${y}`] = toPHP(r.approvedCentavos[y]);
    }
    financial.addRow(item);
  }
  styleSheet(financial);
  const aip = workbook.addWorksheet("AIP");
  aip.columns = [
    { header: "Fiscal Year", key: "fiscalYear", width: 14 }, { header: "Program / Project", key: "project", width: 32 },
    { header: "Output", key: "output", width: 30 }, { header: "Activity", key: "activity", width: 36 },
    { header: "Physical Target", key: "physicalTarget", width: 22 }, { header: "MOOE (PHP)", key: "mooe", width: 18 },
    { header: "SEF (PHP)", key: "sef", width: 18 }, { header: "Others (PHP)", key: "others", width: 18 },
    { header: "Total Approved (PHP)", key: "total", width: 22 }, { header: "Linked PPA Code", key: "linkedPPA", width: 20 },
    { header: "Responsible Person", key: "responsiblePerson", width: 25 },
    { header: "Means of Verification", key: "meansOfVerification", width: 32 }, { header: "Remarks", key: "remarks", width: 32 }
  ];
  model.aipRows.forEach(r => aip.addRow({
    fiscalYear: r.fiscalYear, project: r.project, output: r.output, activity: r.activity,
    physicalTarget: r.physicalTarget, mooe: toPHP(r.mooeCentavos), sef: toPHP(r.sefCentavos),
    others: toPHP(r.othersCentavos), total: toPHP(r.totalCentavos), linkedPPA: r.linkedPPA,
    responsiblePerson: r.responsiblePerson, meansOfVerification: r.meansOfVerification, remarks: r.remarks
  }));
  styleSheet(aip);
  const funding = workbook.addWorksheet("Funding Ledger");
  funding.columns = [
    { header: "Section", key: "section", width: 18 }, { header: "Parent Record", key: "parent", width: 38 },
    { header: "Fiscal Year", key: "fiscalYear", width: 14 }, { header: "Funding Source", key: "source", width: 18 },
    { header: "Proposed (PHP)", key: "proposed", width: 20 }, { header: "Approved (PHP)", key: "approved", width: 20 },
    { header: "Obligated (PHP)", key: "obligated", width: 20 }, { header: "Disbursed (PHP)", key: "disbursed", width: 20 },
    { header: "Actual Expense (PHP)", key: "actual", width: 22 }, { header: "Liquidated (PHP)", key: "liquidated", width: 20 },
    { header: "Evidence", key: "evidence", width: 36 }, { header: "Reference Number", key: "referenceNumber", width: 22 },
    { header: "Remarks", key: "remarks", width: 34 }
  ];
  model.fundingRows.forEach(r => funding.addRow({
    section: r.section, parent: r.parent, fiscalYear: r.fiscalYear, source: r.source,
    proposed: toPHP(r.proposedCentavos), approved: toPHP(r.approvedCentavos),
    obligated: toPHP(r.obligatedCentavos), disbursed: toPHP(r.disbursedCentavos),
    actual: toPHP(r.actualExpenseCentavos), liquidated: toPHP(r.liquidatedCentavos),
    evidence: r.evidence, referenceNumber: r.referenceNumber, remarks: r.remarks
  }));
  styleSheet(funding);
  const swot = workbook.addWorksheet("SWOT Analysis");
  swot.columns = [
    { header: "SWOT Scope", key: "scope", width: 20 }, { header: "Category", key: "category", width: 18 }, { header: "Title", key: "title", width: 30 },
    { header: "Analysis", key: "description", width: 56 }, { header: "Evidence / Source", key: "evidence", width: 38 },
    { header: "QBEDP Indicator ID", key: "indicatorId", width: 22 }, { header: "Existing Strategies / Attributed Interventions", key: "attributedInterventions", width: 48 },
    { header: "Possible Root Cause", key: "rootCause", width: 38 },
    { header: "Strategic Response", key: "strategicResponse", width: 42 },
    { header: "Review Status", key: "status", width: 16 }
  ];
  model.swotRows.forEach(r => swot.addRow(r));
  styleSheet(swot);
  const stockTaking = workbook.addWorksheet("Stock Taking");
  stockTaking.columns = [
    { header: "QBEDP Outcome", key: "outcomeTitle", width: 42 }, { header: "Indicator ID", key: "indicatorId", width: 20 },
    { header: "QBEDP Indicator", key: "indicatorTitle", width: 48 }, { header: "Sub-indicator / School Level", key: "component", width: 38 },
    { header: "School Applicability", key: "applicability", width: 22 }, { header: "Applicability Justification", key: "applicabilityReason", width: 48 },
    { header: "Action", key: "action", width: 16 }, { header: "Interventions / Attributed PAPs", key: "attributedPAPs", width: 48 },
    { header: "Reason / Justification / Modification", key: "reason", width: 52 },
    { header: "Source Sheet", key: "sourceSheet", width: 30 }, { header: "Source Row", key: "sourceRow", width: 14 }
  ];
  model.stockTakingRows.forEach(r => stockTaking.addRow(r));
  styleSheet(stockTaking);
  const challenges = workbook.addWorksheet("Key and Immediate Challenges");
  challenges.columns = [
    { header: "QBEDP Indicator ID", key: "indicatorId", width: 22 }, { header: "QBEDP Indicator", key: "indicatorTitle", width: 40 },
    { header: "Key Major Challenge (Strategic / Systemic)", key: "keyMajorChallenge", width: 48 },
    { header: "Immediate Challenge (Operational)", key: "immediateChallenge", width: 48 },
    { header: "Baseline", key: "baseline", width: 18 }, { header: "Target", key: "target", width: 18 },
    { header: "Actual", key: "actual", width: 18 }, { header: "Gap Analysis", key: "gapAnalysis", width: 42 },
    { header: "Root Causes and Evidence", key: "rootCauses", width: 48 }, { header: "Strategic Directions", key: "strategicDirections", width: 42 },
    { header: "Status", key: "status", width: 16 }
  ];
  model.challengeRows.forEach(r => challenges.addRow(r));
  styleSheet(challenges);
  const narrative = workbook.addWorksheet("SIP Narrative");
  narrative.columns = [
    { header: "SIP Chapter / Section", key: "section", width: 42 },
    { header: "Narrative", key: "text", width: 90 },
    { header: "Evidence / Source", key: "evidence", width: 42 },
    { header: "Review Status", key: "status", width: 18 }
  ];
  const narrativeSections = [
    ["DepEd Vision", model.narrative.vision], ["DepEd Mission", model.narrative.mission],
    ["DepEd Core Values", model.narrative.coreValues], ["Introducing the School", model.narrative.schoolIntroduction],
    ["School Concerns on Access", model.narrative.access],
    ["School Concerns on Equity and Inclusion", model.narrative.equityInclusion],
    ["School Concerns on Quality", model.narrative.quality],
    ["School Concerns on Resilience and Wellbeing", model.narrative.resilienceWellbeing],
    ["School Concerns on Governance", model.narrative.governance],
    ["School Monitoring, Evaluation and Adjustment (SMEA)", model.narrative.monitoringEvaluation],
    ["Risk Management", model.narrative.riskManagement]
  ] as const;
  narrativeSections.forEach(([section, value]) => narrative.addRow({
    section, text: value.text || null, evidence: value.evidence || null, status: value.status
  }));
  styleSheet(narrative);
  const smea = workbook.addWorksheet("SMEA Monitoring");
  smea.columns = [
    { header: "QBEDP Indicator ID", key: "indicatorId", width: 22 }, { header: "Measure / Target", key: "measure", width: 32 },
    { header: "Review Schedule", key: "reviewSchedule", width: 22 }, { header: "Responsible Person", key: "responsiblePerson", width: 26 },
    { header: "Evidence Source", key: "evidenceSource", width: 38 }, { header: "Adjustment Trigger", key: "adjustmentTrigger", width: 38 }
  ];
  model.narrative.monitoringItems.forEach(item => smea.addRow(item));
  styleSheet(smea);
  const smeaLog = workbook.addWorksheet("SMEA Review Log");
  smeaLog.columns = [
    { header: "Monitoring Measure ID", key: "monitoringItemId", width: 24 },
    { header: "Review Date", key: "reviewDate", width: 16 },
    { header: "Actual Accomplishment", key: "actual", width: 28 },
    { header: "Status", key: "status", width: 20 },
    { header: "Analysis vs. Target", key: "analysis", width: 48 },
    { header: "Corrective Action / Adjustment", key: "correctiveAction", width: 48 },
    { header: "Evidence / MOV", key: "evidence", width: 38 }
  ];
  (model.narrative.monitoringReviews ?? []).forEach(review => smeaLog.addRow(review));
  styleSheet(smeaLog);
  const risks = workbook.addWorksheet("Risk Register");
  risks.columns = [
    { header: "Risk", key: "risk", width: 42 }, { header: "Likelihood", key: "likelihood", width: 16 },
    { header: "Impact", key: "impact", width: 16 }, { header: "Mitigation", key: "mitigation", width: 38 },
    { header: "Contingency", key: "contingency", width: 38 }, { header: "Owner", key: "owner", width: 24 },
    { header: "Review Trigger", key: "reviewTrigger", width: 30 }, { header: "Evidence", key: "evidence", width: 34 }
  ];
  model.narrative.riskItems.forEach(item => risks.addRow(item));
  styleSheet(risks);
  const cross = workbook.addWorksheet("Cross-SWOT");
  cross.columns = [
    { header: "Quadrant", key: "quadrant", width: 14 }, { header: "Linked SWOT Entry IDs", key: "linkedEntryIds", width: 32 },
    { header: "Strategy", key: "strategy", width: 52 }, { header: "Evidence / Rationale", key: "evidence", width: 44 }
  ];
  model.narrative.crossSWOTItems.forEach(item => cross.addRow({ ...item, linkedEntryIds: item.linkedEntryIds.join(", ") }));
  styleSheet(cross);
  const team = workbook.addWorksheet("Planning Team");
  team.columns = [
    { header: "Name", key: "name", width: 32 },
    { header: "Role / Designation", key: "role", width: 34 },
    { header: "Sector", key: "sector", width: 24 }
  ];
  model.narrative.planningTeam.forEach(member => team.addRow(member));
  styleSheet(team);
  const notes = workbook.addWorksheet("Export Notes");
  notes.addRows([
    ["School", model.school.name], ["School ID", model.school.schoolId],
    ["School Level", model.school.schoolLevel], ["District", model.school.district],
    ["Planning Period", `${model.school.planningStartYear}–${model.school.planningEndYear}`],
    ["Generated", model.generatedAt],
    ["Data Quality", "Blank numeric cells mean unknown/not entered. A recorded 0 remains numeric zero. NDA in Word means not entered or unavailable."],
    ["Financial Plan Rows", model.financialRows.length], ["AIP Activities", model.aipRows.length],
    ["PPA Records", model.ppaRows.length], ["Funding Allocations", model.fundingRows.length],
    ["Narrative Sections Drafted", narrativeSections.filter(([, value]) => value.text.trim()).length],
    ["Planning Team Members", model.narrative.planningTeam.length],
    ["SMEA Measures", model.narrative.monitoringItems.length], ["SMEA Review Records", (model.narrative.monitoringReviews ?? []).length], ["Risk Register Entries", model.narrative.riskItems.length],
    ["Cross-SWOT Strategies", model.narrative.crossSWOTItems.length],
    ["Flagged Values", model.missingOrFlaggedValues]
  ]);
  for (const issue of model.issues) notes.addRow([issue.severity.toUpperCase(), issue.message]);
  notes.getColumn(1).width = 26; notes.getColumn(2).width = 110;
  notes.views = [{ state: "frozen", ySplit: 1 }];
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function toPHP(v: number | null): number | null { return v === null ? null : v / 100; }
function styleSheet(sheet: ExcelJS.Worksheet): void {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17324D" } };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 34;
  sheet.eachRow(row => { row.alignment = { vertical: "top", wrapText: true }; });
  sheet.views = [{ state: "frozen", ySplit: 1 }];
  if (sheet.rowCount > 1 && sheet.columnCount > 0) {
    sheet.autoFilter = { from: "A1", to: sheet.getRow(1).getCell(sheet.columnCount).address };
  }
}