import ExcelJS from "exceljs";
import type { DocumentExportModel } from "../../domain/documentExport";

export async function exportSipWorkbook(model: DocumentExportModel): Promise<Blob> {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Aklan DEDP SIP Builder";
  workbook.created = new Date(model.generatedAt);
  const financial = workbook.addWorksheet("Financial Plan");
  const fy = model.fiscalYears;
  financial.columns = [
    { header: "Outcome", key: "outcome", width: 12 },
    { header: "QBEDP Indicator ID", key: "indicatorId", width: 20 },
    { header: "QBEDP Indicator", key: "indicatorTitle", width: 36 },
    { header: "PPA / Strategy", key: "ppaName", width: 32 },
    { header: "Objective", key: "objective", width: 32 },
    { header: "Expected Output", key: "expectedOutput", width: 32 },
    { header: "Performance Indicator", key: "performanceIndicator", width: 28 },
    ...fy.map(y => ({ header: `${y} Physical Target`, key: `physical_${y}`, width: 18 })),
    ...fy.map(y => ({ header: `${y} Approved Budget (PHP)`, key: `budget_${y}`, width: 22 }))
  ];
  for (const r of model.financialRows) {
    const item: Record<string, string | number | null> = {
      outcome: r.outcome || "Not mapped", indicatorId: r.indicatorId, indicatorTitle: r.indicatorTitle,
      ppaName: r.ppaName, objective: r.objective, expectedOutput: r.expectedOutput,
      performanceIndicator: r.performanceIndicator
    };
    for (const y of fy) {
      item[`physical_${y}`] = r.physicalTargets[y];
      item[`budget_${y}`] = r.approvedCentavos[y] === null ? null : (r.approvedCentavos[y] ?? 0) / 100;
    }
    financial.addRow(item);
  }
  styleHeader(financial);
  financial.views = [{ state: "frozen", ySplit: 1 }];
  financial.autoFilter = { from: "A1", to: financial.getRow(1).getCell(financial.columnCount).address };
  const aip = workbook.addWorksheet("AIP");
  aip.columns = [
    { header: "Year", key: "fiscalYear", width: 12 }, { header: "Program / Project", key: "project", width: 30 },
    { header: "Output", key: "output", width: 28 }, { header: "Activity", key: "activity", width: 34 },
    { header: "Physical Target", key: "physicalTarget", width: 22 }, { header: "MOOE (PHP)", key: "mooe", width: 18 },
    { header: "SEF (PHP)", key: "sef", width: 18 }, { header: "Others (PHP)", key: "others", width: 18 },
    { header: "Total (PHP)", key: "total", width: 18 }, { header: "Linked PPA", key: "linkedPPA", width: 20 },
    { header: "Responsible Person", key: "responsiblePerson", width: 24 }, { header: "Means of Verification", key: "meansOfVerification", width: 28 }
  ];
  for (const r of model.aipRows) aip.addRow({
    fiscalYear: r.fiscalYear, project: r.project, output: r.output, activity: r.activity,
    physicalTarget: r.physicalTarget, mooe: toPHP(r.mooeCentavos), sef: toPHP(r.sefCentavos),
    others: toPHP(r.othersCentavos), total: toPHP(r.totalCentavos), linkedPPA: r.linkedPPA,
    responsiblePerson: r.responsiblePerson, meansOfVerification: r.meansOfVerification
  });
  styleHeader(aip);
  aip.views = [{ state: "frozen", ySplit: 1 }];
  aip.autoFilter = { from: "A1", to: aip.getRow(1).getCell(aip.columnCount).address };
  const notes = workbook.addWorksheet("Export Notes");
  notes.addRows([
    ["School", model.school.name], ["School ID", model.school.schoolId],
    ["Planning Period", `${model.school.planningStartYear}–${model.school.planningEndYear}`],
    ["Generated", model.generatedAt],
    ["Data Quality", "NDA means missing or not entered. Blank numeric cells are unknown, not zero."],
    ["Flagged Values", model.missingOrFlaggedValues]
  ]);
  for (const issue of model.issues) notes.addRow([issue.severity.toUpperCase(), issue.message]);
  notes.getColumn(1).width = 24; notes.getColumn(2).width = 100;
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
function toPHP(v: number | null): number | null { return v === null ? null : v / 100; }
function styleHeader(sheet: ExcelJS.Worksheet): void {
  const header = sheet.getRow(1);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF17324D" } };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 32;
  sheet.eachRow(row => { row.alignment = { vertical: "top", wrapText: true }; });
}