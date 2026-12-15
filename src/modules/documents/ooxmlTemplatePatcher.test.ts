import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { DEDP_SIP_TEMPLATE_CONTRACT } from "../../domain/excelTemplateContract";
import { patchMasterTemplate } from "./ooxmlTemplatePatcher";

function fixture(): ArrayBuffer {
  const files: Record<string, Uint8Array> = {};
  const sheetNames = DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames;
  const relationships = sheetNames.map((_, index) =>
    `<Relationship Id="rId${index + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`
  ).join("");
  const sheets = sheetNames.map((name, index) =>
    `<sheet name="${name}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`
  ).join("");
  files["xl/workbook.xml"] = strToU8(`<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets}</sheets></workbook>`);
  files["xl/_rels/workbook.xml.rels"] = strToU8(`<Relationships>${relationships}</Relationships>`);
  files["xl/styles.xml"] = strToU8("<styleSheet/>");
  sheetNames.forEach((_, index) => {
    const cells = index === 0
      ? '<c r="A1" s="4"/><c r="B1" s="5"><f>1+1</f><v>2</v></c><c r="C1" s="6"><f/></c>'
      : '<c r="A1" s="4"/>';
    files[`xl/worksheets/sheet${index + 1}.xml`] = strToU8(`<worksheet><sheetData><row r="1">${cells}</row></sheetData></worksheet>`);
    files[`xl/drawings/drawing${index + 1}.xml`] = strToU8(`<xdr:wsDr id="${index + 1}"/>`);
  });
  const bytes = zipSync(files);
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
}

describe("OOXML template patcher", () => {
  it("writes into self-closing blank cells while retaining their style and drawings", () => {
    const result = patchMasterTemplate(fixture(), { Sheet2: { A1: "Oquendo Elementary School" } });
    const output = unzipSync(result.bytes);
    const sheet = strFromU8(output["xl/worksheets/sheet1.xml"]);
    expect(sheet).toContain('<c r="A1" s="4" t="inlineStr"><is><t xml:space="preserve">Oquendo Elementary School</t></is></c>');
    expect(strFromU8(output["xl/drawings/drawing13.xml"])).toBe('<xdr:wsDr id="13"/>');
    expect(result.changedCells).toBe(1);
    expect(result.drawingPartCount).toBe(13);
  });

  it("clears an existing value without removing its cell style", () => {
    const source = fixture();
    const files = unzipSync(new Uint8Array(source));
    files["xl/worksheets/sheet1.xml"] = strToU8('<worksheet><sheetData><row r="1"><c r="A1" s="4" t="inlineStr"><is><t>old value</t></is></c><c r="B1" s="5"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>');
    const prepared = zipSync(files);
    const input = prepared.buffer.slice(prepared.byteOffset, prepared.byteOffset + prepared.byteLength);
    const result = patchMasterTemplate(input, { Sheet2: { A1: null } });
    const output = unzipSync(result.bytes);
    const sheet = strFromU8(output["xl/worksheets/sheet1.xml"]);
    expect(sheet).toContain('<c r="A1" s="4"/>');
    expect(sheet).not.toContain("old value");
  });

  it("refuses to overwrite formula cells", () => {
    expect(() => patchMasterTemplate(fixture(), { Sheet2: { B1: "overwrite" } }))
      .toThrow("Refusing to overwrite formula cell Sheet2!B1.");
    expect(() => patchMasterTemplate(fixture(), { Sheet2: { C1: "overwrite" } }))
      .toThrow("Refusing to overwrite formula cell Sheet2!C1.");
  });

  it("refuses unknown or absent cells", () => {
    expect(() => patchMasterTemplate(fixture(), { Unknown: { A1: "x" } })).toThrow("Unknown template worksheet");
    expect(() => patchMasterTemplate(fixture(), { Sheet2: { Z99: "x" } })).toThrow("does not exist in the master template");
  });
});
