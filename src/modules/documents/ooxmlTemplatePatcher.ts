import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { DEDP_SIP_TEMPLATE_CONTRACT, inspectTemplateContract } from "../../domain/excelTemplateContract";

export type TemplateCellValue = string | number | boolean | null;
export type TemplateCellMap = Record<string, Record<string, TemplateCellValue>>;

export interface TemplatePatchResult {
  bytes: Uint8Array;
  changedCells: number;
  preservedEntries: number;
  drawingPartCount: number;
}

const XML_NS = {
  main: "http://schemas.openxmlformats.org/spreadsheetml/2006/main",
  rel: "http://schemas.openxmlformats.org/officeDocument/2006/relationships",
  packageRel: "http://schemas.openxmlformats.org/package/2006/relationships",
};

function requiredFile(files: Record<string, Uint8Array>, path: string): string {
  const data = files[path];
  if (!data) throw new Error(`Template package is missing required part: ${path}`);
  return strFromU8(data);
}

function decodeXml(value: string): string {
  return value.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, "&");
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
}

function workbookSheetParts(files: Record<string, Uint8Array>): Map<string, string> {
  const workbookXml = requiredFile(files, "xl/workbook.xml");
  const relsXml = requiredFile(files, "xl/_rels/workbook.xml.rels");
  const relTargets = new Map<string, string>();
  const relRegex = /<Relationship\b([^>]*)\/?\s*>/g;
  for (const match of relsXml.matchAll(relRegex)) {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\w:]+)="([^"]*)"/g)].map(m => [m[1], decodeXml(m[2])]));
    if (attrs.Id && attrs.Target && attrs.Type?.endsWith("/worksheet")) {
      const target = attrs.Target.startsWith("/") ? attrs.Target.slice(1) : `xl/${attrs.Target.replace(/^\.\//, "")}`;
      relTargets.set(attrs.Id, target.replace(/\/\.\//g, "/"));
    }
  }
  const result = new Map<string, string>();
  const sheetRegex = /<sheet\b([^>]*)\/?\s*>/g;
  for (const match of workbookXml.matchAll(sheetRegex)) {
    const attrs = Object.fromEntries([...match[1].matchAll(/([\w:]+)="([^"]*)"/g)].map(m => [m[1], decodeXml(m[2])]));
    const name = attrs.name;
    const relId = attrs["r:id"];
    const part = relId ? relTargets.get(relId) : undefined;
    if (name && part) result.set(name, part);
  }
  return result;
}

function assertNoFormula(cellXml: string, sheet: string, address: string): void {
  if (/<f(?:\s|>)/.test(cellXml)) {
    throw new Error(`Refusing to overwrite formula cell ${sheet}!${address}.`);
  }
}

function replaceCellValue(xml: string, sheet: string, address: string, value: TemplateCellValue): string {
  const escaped = address.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pattern = new RegExp(`<c\\b([^>]*\\br="${escaped}"[^>]*)>([\\s\\S]*?)<\\/c>`);
  const match = xml.match(pattern);
  if (!match) throw new Error(`Cell ${sheet}!${address} does not exist in the master template; refusing to create an unstyled cell.`);
  const cellXml = match[0];
  assertNoFormula(cellXml, sheet, address);
  const attrs = match[1];
  if (value === null || value === "") {
    const cleared = cellXml.replace(/\s+t="[^"]*"/, "").replace(/<v>[\s\S]*?<\/v>/, "").replace(/<is>[\s\S]*?<\/is>/, "");
    return xml.replace(cellXml, cleared);
  }
  let body: string;
  let typeAttr: string;
  if (typeof value === "string") {
    typeAttr = ' t="inlineStr"';
    body = `<is><t xml:space="preserve">${escapeXml(value)}</t></is>`;
  } else if (typeof value === "boolean") {
    typeAttr = ' t="b"';
    body = `<v>${value ? 1 : 0}</v>`;
  } else {
    if (!Number.isFinite(value)) throw new Error(`Non-finite numeric value at ${sheet}!${address}.`);
    typeAttr = "";
    body = `<v>${value}</v>`;
  }
  const newAttrs = attrs.replace(/\s+t="[^"]*"/, "") + typeAttr;
  const replacement = `<c${newAttrs}>${body}</c>`;
  return xml.replace(cellXml, replacement);
}

/**
 * Patches only existing, explicitly mapped input cells in the supplied master
 * workbook. All other ZIP package entries are retained as their original
 * uncompressed bytes; formulas and missing/unmapped cells are never guessed.
 *
 * The caller must pass the approved original master workbook as ArrayBuffer.
 */
export function patchMasterTemplate(
  master: ArrayBuffer,
  values: TemplateCellMap,
): TemplatePatchResult {
  const files = unzipSync(new Uint8Array(master));
  const names = workbookSheetParts(files);
  const sheetNames = [...names.keys()];
  const drawingPartCount = Object.keys(files).filter(path => /^xl\/drawings\/drawing\d+\.xml$/.test(path)).length;
  const issues = inspectTemplateContract({ worksheetNames: sheetNames, drawingPartCount });
  if (issues.length) throw new Error(`Master template failed structural checks: ${issues.map(i => i.message).join(" ")}`);

  let changedCells = 0;
  for (const [sheetName, cells] of Object.entries(values)) {
    const part = names.get(sheetName);
    if (!part) throw new Error(`Unknown template worksheet: ${sheetName}`);
    let xml = requiredFile(files, part);
    for (const [address, value] of Object.entries(cells)) {
      if (!/^[A-Z]{1,3}[1-9][0-9]*$/.test(address)) throw new Error(`Invalid cell address: ${address}`);
      xml = replaceCellValue(xml, sheetName, address, value);
      changedCells += 1;
    }
    files[part] = strToU8(xml);
  }

  // Verify critical package parts still exist before producing the output.
  for (let i = 1; i <= DEDP_SIP_TEMPLATE_CONTRACT.requiredDrawingParts; i++) {
    requiredFile(files, `xl/drawings/drawing${i}.xml`);
  }
  requiredFile(files, "xl/styles.xml");
  requiredFile(files, "xl/workbook.xml");
  return {
    bytes: zipSync(files, { level: 6 }),
    changedCells,
    preservedEntries: Object.keys(files).length,
    drawingPartCount,
  };
}
