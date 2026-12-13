import type { DocumentExportModel } from "../../domain/documentExport";
import { DEDP_SIP_TEMPLATE_CONTRACT, inspectTemplateContract } from "../../domain/excelTemplateContract";
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";

type CellValue = string | number | null;
type AppendixRow = { section: string; record: string; field: string; value: CellValue; notes?: string };

export interface MasterAppendixResult {
  bytes: Uint8Array;
  worksheetName: string;
  worksheetCount: number;
  appendedRows: number;
  preservedDrawingParts: number;
}

function xmlEscape(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}
function required(files: Record<string, Uint8Array>, path: string): string {
  const bytes = files[path];
  if (!bytes) throw new Error(`Master workbook is missing required package part: ${path}`);
  return strFromU8(bytes);
}
function attr(xml: string, name: string): string | undefined {
  return xml.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
}
function decodeXml(value: string): string {
  return value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}
function normalizePackagePath(path: string): string {
  const parts: string[] = [];
  for (const part of path.replace(/\\/g, "/").split("/")) {
    if (!part || part === ".") continue;
    if (part === "..") parts.pop();
    else parts.push(part);
  }
  return parts.join("/");
}
function resolveOriginalWorksheetParts(workbook: string, rels: string): Map<string, string> {
  const targets = new Map<string, string>();
  for (const match of rels.matchAll(/<Relationship\\b([^>]*)\\/?\\s*>/g)) {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\\w:]+)="([^"]*)"/g)].map(m => [m[1], decodeXml(m[2])]));
    if (attrs.Id && attrs.Target && attrs.Type?.endsWith("/worksheet")) {
      const target = attrs.Target.startsWith("/") ? attrs.Target.slice(1) : `xl/${attrs.Target}`;
      targets.set(attrs.Id, normalizePackagePath(target));
    }
  }
  const result = new Map<string, string>();
  for (const match of workbook.matchAll(/<sheet\\b([^>]*)\\/?\\s*>/g)) {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\\w:]+)="([^"]*)"/g)].map(m => [m[1], decodeXml(m[2])]));
    const name = attrs.name;
    const part = attrs["r:id"] ? targets.get(attrs["r:id"]) : undefined;
    if (name && part) result.set(name, part);
  }
  return result;
}
function textCell(address: string, value: CellValue): string {
  if (value === null || value === "") return `<c r="${address}"/>`;
  if (typeof value === "number" && Number.isFinite(value)) return `<c r="${address}"><v>${value}</v></c>`;
  return `<c r="${address}" t="inlineStr"><is><t xml:space="preserve">${xmlEscape(String(value))}</t></is></c>`;
}
function displayValue(value: unknown): CellValue {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number") return value;
  if (typeof value === "boolean") return value ? "Yes" : "No";
  // Preserve nested structures as readable JSON rather than silently emitting
  // the unhelpful JavaScript default string "[object Object]".
  try { return JSON.stringify(value); } catch { return "[Unserializable value]"; }
}
function columnName(index: number): string {
  let n = index + 1, result = "";
  while (n > 0) { const rem = (n - 1) % 26; result = String.fromCharCode(65 + rem) + result; n = Math.floor((n - 1) / 26); }
  return result;
}
function buildRows(model: DocumentExportModel): AppendixRow[] {
  const rows: AppendixRow[] = [];
  const add = (section: string, record: string, field: string, value: CellValue, notes = "") =>
    rows.push({ section, record, field, value, notes });
  add("SCHOOL PROFILE", model.school.name, "School ID", model.school.schoolId);
  add("SCHOOL PROFILE", model.school.name, "School level", model.school.schoolLevel);
  add("SCHOOL PROFILE", model.school.name, "District", model.school.district);
  add("SCHOOL PROFILE", model.school.name, "Planning period", `${model.school.planningStartYear}–${model.school.planningEndYear}`);
  for (const [key, value] of Object.entries(model.school)) {
    if (!["name", "schoolId", "schoolLevel", "district", "planningStartYear", "planningEndYear"].includes(key) && (typeof value === "string" || typeof value === "number")) {
      add("SCHOOL PROFILE", model.school.name, key, value);
    }
  }
  model.stockTakingRows.forEach((r, i) => {
    const id = r.indicatorId || `Stock-taking ${i + 1}`;
    for (const [field, value] of Object.entries(r)) add("STOCK TAKING", id, field, displayValue(value));
  });
  model.swotRows.forEach((r, i) => {
    const id = r.title || `SWOT entry ${i + 1}`;
    for (const [field, value] of Object.entries(r)) add("SWOT ANALYSIS", id, field, displayValue(value));
  });
  model.challengeRows.forEach((r, i) => {
    const id = r.indicatorId || `Challenge ${i + 1}`;
    for (const [field, value] of Object.entries(r)) add("IDENTIFICATION OF CHALLENGE", id, field, String(value ?? ""));
  });
  model.ppaRows.forEach((r, i) => {
    const id = r.code || `PPA ${i + 1}`;
    for (const [field, value] of Object.entries(r)) add("STRATEGIC INTERVENTIONS / PPA", id, field, typeof value === "number" ? value : String(value ?? ""));
  });
  model.financialRows.forEach((r) => {
    const id = r.ppaCode + " — " + r.objective;
    add("FINANCIAL PLAN", id, "QBEDP outcome", r.outcome);
    add("FINANCIAL PLAN", id, "Indicator ID", r.indicatorId);
    add("FINANCIAL PLAN", id, "Indicator", r.indicatorTitle);
    add("FINANCIAL PLAN", id, "PPA", r.ppaName);
    add("FINANCIAL PLAN", id, "Strategy", r.strategy);
    add("FINANCIAL PLAN", id, "Objective", r.objective);
    add("FINANCIAL PLAN", id, "Expected output", r.expectedOutput);
    add("FINANCIAL PLAN", id, "Performance indicator", r.performanceIndicator);
    for (const year of model.fiscalYears) {
      add("FINANCIAL PLAN", id, `${year} physical target`, r.physicalTargets[year]);
      const cents = r.approvedCentavos[year];
      add("FINANCIAL PLAN", id, `${year} approved budget (PHP)`, cents === null ? null : cents / 100);
      add("FINANCIAL PLAN", id, `${year} funding sources`, (r.fundingSources[year] ?? []).join(", "));
    }
  });
  model.aipRows.forEach((r, i) => {
    const id = `${r.fiscalYear} — ${r.activity || "AIP activity " + (i + 1)}`;
    for (const [field, value] of Object.entries(r)) add("ANNUAL IMPLEMENTATION PLAN", id, field, typeof value === "number" ? value : String(value ?? ""));
  });
  model.fundingRows.forEach((r, i) => {
    const id = `${r.section} — ${r.parent} — ${r.fiscalYear} — ${i + 1}`;
    for (const [field, value] of Object.entries(r)) {
      const amountFields = ["proposedCentavos", "approvedCentavos", "obligatedCentavos", "disbursedCentavos", "actualExpenseCentavos", "liquidatedCentavos"];
      add("FUNDING LEDGER", id, field, amountFields.includes(field) ? (typeof value === "number" ? value / 100 : null) : String(value ?? ""));
    }
  });
  const narrative = model.narrative;
  const sections = [
    ["DepEd Vision", narrative.vision], ["DepEd Mission", narrative.mission], ["Core Values", narrative.coreValues],
    ["Introducing the School", narrative.schoolIntroduction], ["Access", narrative.access],
    ["Equity and Inclusion", narrative.equityInclusion], ["Quality", narrative.quality],
    ["Resilience and Wellbeing", narrative.resilienceWellbeing], ["Governance", narrative.governance],
    ["SMEA", narrative.monitoringEvaluation], ["Risk Management", narrative.riskManagement],
  ] as const;
  sections.forEach(([name, field]) => {
    add("SIP NARRATIVE", name, "Narrative", field.text);
    add("SIP NARRATIVE", name, "Evidence", field.evidence);
    add("SIP NARRATIVE", name, "Review status", field.status);
  });
  narrative.planningTeam.forEach((item, i) => Object.entries(item).forEach(([field, value]) => add("PLANNING TEAM", String(i + 1), field, String(value ?? ""))));
  narrative.monitoringItems.forEach((item, i) => Object.entries(item).forEach(([field, value]) => add("SMEA MONITORING", String(i + 1), field, String(value ?? ""))));
  (narrative.monitoringReviews ?? []).forEach((item, i) => Object.entries(item).forEach(([field, value]) => add("SMEA REVIEW LOG", String(i + 1), field, String(value ?? ""))));
  narrative.riskItems.forEach((item, i) => Object.entries(item).forEach(([field, value]) => add("RISK MANAGEMENT", String(i + 1), field, String(value ?? ""))));
  narrative.crossSWOTItems.forEach((item, i) => Object.entries(item).forEach(([field, value]) => add("CROSS-SWOT", String(i + 1), field, Array.isArray(value) ? value.join(", ") : String(value ?? ""))));
  model.issues.forEach((issue, i) => add("EXPORT VALIDATION", String(i + 1), issue.severity, issue.message));
  add("EXPORT VALIDATION", "Summary", "Missing or flagged values", model.missingOrFlaggedValues);
  add("EXPORT VALIDATION", "Summary", "Generated at", model.generatedAt);
  return rows;
}
function worksheetXml(rows: AppendixRow[]): string {
  const headers = ["Section", "Record", "Field", "Value", "Notes"];
  const all = [headers, ...rows.map(r => [r.section, r.record, r.field, r.value, r.notes ?? ""] as CellValue[])];
  const rowXml = all.map((values, rowIndex) => {
    const cells = values.map((value, colIndex) => textCell(`${columnName(colIndex)}${rowIndex + 1}`, value)).join("");
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join("");
  const last = all.length;
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><dimension ref="A1:E${last}"/><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols><col min="1" max="1" width="30" customWidth="1"/><col min="2" max="2" width="34" customWidth="1"/><col min="3" max="3" width="28" customWidth="1"/><col min="4" max="4" width="64" customWidth="1"/><col min="5" max="5" width="36" customWidth="1"/></cols><sheetData>${rowXml}</sheetData><autoFilter ref="A1:E${last}"/></worksheet>`;
}

/**
 * Adds a clearly-labelled school-data appendix as a new worksheet. The source
 * 13 worksheets and their XML parts (including drawings and relationships)
 * are never edited. The appendix is supplemental, not a mapped replacement
 * for any official Division input cells.
 */
export function appendSchoolDataToMaster(master: ArrayBuffer, model: DocumentExportModel): MasterAppendixResult {
  const files = unzipSync(new Uint8Array(master));
  const workbook = required(files, "xl/workbook.xml");
  const rels = required(files, "xl/_rels/workbook.xml.rels");
  const contentTypes = required(files, "[Content_Types].xml");
  const sheetMatches = [...workbook.matchAll(/<sheet\b([^>]*)\/?\s*>/g)];
  const names = sheetMatches.map(m => attr(m[1], "name") ?? "");
  const originalWorksheetParts = resolveOriginalWorksheetParts(workbook, rels);
  if (names.some(name => !originalWorksheetParts.has(name))) throw new Error("A source worksheet has no valid workbook relationship.");
  for (const part of originalWorksheetParts.values()) required(files, part);
  const drawings = Object.keys(files).filter(path => /^xl\/drawings\/drawing\d+\.xml$/.test(path)).length;
  const worksheetName = "School SIP Data Appendix";
  if (names.includes(worksheetName)) throw new Error(`The workbook already contains "${worksheetName}". Start from the original Division master template to avoid duplicate appendices.`);
  const issues = inspectTemplateContract({ worksheetNames: names, drawingPartCount: drawings });
  if (issues.length) throw new Error(`Master template failed structural checks: ${issues.map(i => i.message).join(" ")}`);
  const relationshipIds = [...rels.matchAll(/\bId="rId(\d+)"/g)].map(m => Number(m[1]));
  const relId = `rId${Math.max(0, ...relationshipIds) + 1}`;
  const sheetIds = sheetMatches.map(m => Number(attr(m[1], "sheetId") ?? 0));
  const sheetId = Math.max(0, ...sheetIds) + 1;
  const usedSheetParts = Object.keys(files).map(path => path.match(/^xl\/worksheets\/sheet(\d+)\.xml$/)?.[1]).filter(Boolean).map(Number);
  const partNumber = Math.max(0, ...usedSheetParts) + 1;
  const sheetPath = `xl/worksheets/sheet${partNumber}.xml`;
  if (files[sheetPath]) throw new Error(`Worksheet package part already exists: ${sheetPath}`);
  if (!/<sheets(?:\s[^>]*)?>[\s\S]*?<\/sheets>/.test(workbook)) throw new Error("Workbook has no valid sheets collection.");
  if (!/<\/Relationships>/.test(rels)) throw new Error("Workbook relationships part is malformed.");
  if (!/<\/Types>/.test(contentTypes)) throw new Error("Content types part is malformed.");
  files["xl/workbook.xml"] = strToU8(workbook.replace("</sheets>", `<sheet name="${worksheetName}" sheetId="${sheetId}" r:id="${relId}"/></sheets>`));
  files["xl/_rels/workbook.xml.rels"] = strToU8(rels.replace("</Relationships>", `<Relationship Id="${relId}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${partNumber}.xml"/></Relationships>`));
  files["[Content_Types].xml"] = strToU8(contentTypes.replace("</Types>", `<Override PartName="/${sheetPath}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`));
  const rows = buildRows(model);
  files[sheetPath] = strToU8(worksheetXml(rows));
  // Assert all relationship-resolved original worksheet parts and drawings remain present.
  for (const originalPart of originalWorksheetParts.values()) required(files, originalPart);
  for (let i = 1; i <= DEDP_SIP_TEMPLATE_CONTRACT.requiredDrawingParts; i++) required(files, `xl/drawings/drawing${i}.xml`);
  return { bytes: zipSync(files, { level: 6 }), worksheetName, worksheetCount: names.length + 1, appendedRows: rows.length, preservedDrawingParts: drawings };
}
