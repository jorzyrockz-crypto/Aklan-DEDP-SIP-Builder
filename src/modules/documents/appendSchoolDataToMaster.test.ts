import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { DEDP_SIP_TEMPLATE_CONTRACT } from "../../domain/excelTemplateContract";
import type { DocumentExportModel } from "../../domain/documentExport";
import { appendSchoolDataToMaster } from "./appendSchoolDataToMaster";

function fixture(): ArrayBuffer {
  const files: Record<string, Uint8Array> = {};
  const names = DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames;
  const relationships = names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${(i + 1) * 2}.xml"/>`).join("");
  const sheets = names.map((name, i) => `<sheet name="${name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("");
  files["xl/workbook.xml"] = strToU8(`<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets}</sheets></workbook>`);
  files["xl/_rels/workbook.xml.rels"] = strToU8(`<Relationships>${relationships}</Relationships>`);
  files["[Content_Types].xml"] = strToU8('<Types><Default Extension="xml" ContentType="application/xml"/></Types>');
  files["xl/styles.xml"] = strToU8("<styleSheet/>");
  names.forEach((_, i) => {
    files[`xl/worksheets/sheet${(i + 1) * 2}.xml`] = strToU8(`<worksheet><sheetData><row r="1"><c r="A1"><v>${i + 1}</v></c></row></sheetData></worksheet>`);
    files[`xl/drawings/drawing${i + 1}.xml`] = strToU8(`<xdr:wsDr id="${i + 1}"/>`);
  });
  const bytes = zipSync(files);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}
function model(): DocumentExportModel {
  const field = { text: "School narrative", evidence: "School records", status: "reviewed" as const };
  return {
    school: { name: "Sample Elementary School", schoolId: "123456", schoolLevel: "elementary", district: "Balete", planningStartYear: 2026, planningEndYear: 2035 } as unknown as DocumentExportModel["school"],
    fiscalYears: [2026, 2027], swotRows: [], stockTakingRows: [], challengeRows: [], ppaRows: [],
    financialRows: [], aipRows: [], fundingRows: [],
    narrative: {
      vision: field, mission: field, coreValues: field, schoolIntroduction: field, access: field,
      equityInclusion: field, quality: field, resilienceWellbeing: field, governance: field,
      monitoringEvaluation: field, riskManagement: field, planningTeam: [], monitoringItems: [],
      monitoringReviews: [], riskItems: [], crossSWOTItems: [{ id: "cross-1", quadrant: "SO", linkedEntryIds: ["linked-1"], strategy: "Build on strengths", evidence: "School record" }]
    } as DocumentExportModel["narrative"],
    issues: [], generatedAt: "2026-12-12T00:00:00.000Z", missingOrFlaggedValues: 0
  };
}
describe("appendSchoolDataToMaster", () => {
  it("adds a supplemental data worksheet without modifying the original template sheets or drawings", () => {
    const source = fixture();
    const original = unzipSync(new Uint8Array(source));
    const result = appendSchoolDataToMaster(source, model());
    const output = unzipSync(result.bytes);
    expect(result.worksheetName).toBe("School SIP Data Appendix");
    expect(result.worksheetCount).toBe(14);
    expect(result.appendedRows).toBeGreaterThan(0);
    for (let i = 1; i <= 13; i++) {
      const originalSheetPath = `xl/worksheets/sheet${i * 2}.xml`;
      expect(output[originalSheetPath]).toEqual(original[originalSheetPath]);
      expect(output[`xl/drawings/drawing${i}.xml`]).toEqual(original[`xl/drawings/drawing${i}.xml`]);
    }
    const workbook = strFromU8(output["xl/workbook.xml"]);
    const appendix = strFromU8(output["xl/worksheets/sheet27.xml"]);
    expect(workbook).toContain('name="School SIP Data Appendix"');
    expect(appendix).toContain("Sample Elementary School");
    expect(appendix).toContain("School narrative");
    expect(appendix).toContain("linked-1");
    expect(appendix).not.toContain("[object Object]");
    expect(strFromU8(output["[Content_Types].xml"])).toContain('/xl/worksheets/sheet27.xml');
  });
  it("refuses to append a duplicate appendix to an already-extended workbook", () => {
    const first = appendSchoolDataToMaster(fixture(), model());
    const bytes = first.bytes.buffer.slice(first.bytes.byteOffset, first.bytes.byteOffset + first.bytes.byteLength) as ArrayBuffer;
    expect(() => appendSchoolDataToMaster(bytes, model())).toThrow("already contains");
  });
});
