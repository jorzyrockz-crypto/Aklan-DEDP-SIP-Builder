import {
  AlignmentType, BorderStyle, Document, HeadingLevel, Packer, Paragraph, Table, TextRun,
  TableCell, TableRow, WidthType
} from "docx";
import type { DocumentExportModel } from "../../domain/documentExport";
import { formatPHP } from "../../domain/finance";

const cell = (text: string, bold = false) => new TableCell({
  children: [new Paragraph({ children: [new TextRun({ text, bold })] })],
  borders: {
    top: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" },
    bottom: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" },
    left: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" },
    right: { style: BorderStyle.SINGLE, size: 1, color: "B8C4D1" }
  }
});
const row = (values: string[], header = false) => new TableRow({ children: values.map(v => cell(v, header)) });
const heading = (text: string, level = HeadingLevel.HEADING_1) => new Paragraph({ text, heading: level, spacing: { before: 280, after: 120 } });
const money = (v: number | null) => v === null ? "NDA" : formatPHP(v);

export function buildSipWordDocument(model: DocumentExportModel): Document {
  const { school, fiscalYears } = model;
  const children: (Paragraph | Table)[] = [
    new Paragraph({ text: "SCHOOLS DIVISION OF AKLAN", alignment: AlignmentType.CENTER, spacing: { before: 1200 } }),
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
    new Paragraph({ text: `School: ${school.name}` }),
    new Paragraph({ text: `School ID: ${school.schoolId}` }),
    new Paragraph({ text: `School Level: ${school.schoolLevel}` }),
    new Paragraph({ text: `District: ${school.district}` }),
    new Paragraph({ text: `Division: ${school.division}` }),
    new Paragraph({ text: `Region: ${school.region}` }),
    heading("Financial Plan"),
    new Paragraph({ text: "Unknown or unverified amounts are not treated as zero. NDA means data not available or not entered." })
  ];
  const financialHeaders = ["Outcome", "QBEDP Indicator", "PPA / Strategy", "Objective", "Expected Output", "Performance Indicator", ...fiscalYears.map(String), ...fiscalYears.map(y => `${y} Budget`)];
  const financialRows = model.financialRows.map(r => row([
    r.outcome ? String(r.outcome) : "Not mapped", `${r.indicatorId} — ${r.indicatorTitle}`, r.ppaName,
    r.objective, r.expectedOutput, r.performanceIndicator,
    ...fiscalYears.map(y => r.physicalTargets[y] === null ? "NDA" : String(r.physicalTargets[y])),
    ...fiscalYears.map(y => money(r.approvedCentavos[y] ?? null))
  ]));
  if (financialRows.length) children.push(new Table({ rows: [row(financialHeaders, true), ...financialRows], width: { size: 100, type: WidthType.PERCENTAGE } }));
  else children.push(new Paragraph({ text: "No Financial Plan lines have been entered." }));
  children.push(heading("Annual Implementation Plan"));
  const aipHeaders = ["Year", "Program / Project", "Output", "Activity", "Physical Target", "MOOE", "SEF", "Others", "Total", "Linked PPA", "Responsible Person", "Means of Verification"];
  const aipRows = model.aipRows.map(r => row([
    String(r.fiscalYear), r.project, r.output, r.activity, r.physicalTarget,
    money(r.mooeCentavos), money(r.sefCentavos), money(r.othersCentavos), money(r.totalCentavos),
    r.linkedPPA, r.responsiblePerson, r.meansOfVerification
  ]));
  if (aipRows.length) children.push(new Table({ rows: [row(aipHeaders, true), ...aipRows], width: { size: 100, type: WidthType.PERCENTAGE } }));
  else children.push(new Paragraph({ text: "No AIP activities have been entered." }));
  children.push(heading("Data Quality and Export Notes"));
  children.push(new Paragraph({ text: `Values requiring verification: ${model.missingOrFlaggedValues}` }));
  children.push(new Paragraph({ text: `Export generated: ${new Date(model.generatedAt).toLocaleString()}` }));
  for (const issue of model.issues) children.push(new Paragraph({ text: `${issue.severity.toUpperCase()}: ${issue.message}` }));
  children.push(new Paragraph({ text: "END OF DOCUMENT", alignment: AlignmentType.CENTER, spacing: { before: 300 } }));
  return new Document({ sections: [{ properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } }, children }] });
}
export async function exportSipDocx(model: DocumentExportModel): Promise<Blob> {
  return Packer.toBlob(buildSipWordDocument(model));
}