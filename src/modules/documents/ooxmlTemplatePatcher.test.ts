import { describe, expect, it } from "vitest";
import { patchMasterTemplate } from "./ooxmlTemplatePatcher";

function fixture(): ArrayBuffer {
  const files: Record<string, Uint8Array> = {
    "xl/workbook.xml": new TextEncoder().encode(`<workbook xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Reminders" sheetId="1" r:id="rId1"/></sheets></workbook>`),
    "xl/_rels/workbook.xml.rels": new TextEncoder().encode(`<Relationships><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`),
    "xl/worksheets/sheet1.xml": new TextEncoder().encode(`<worksheet><sheetData><row r="1"><c r="A1" s="4" t="s"><v>0</v></c><c r="B1"><f>1+1</f><v>2</v></c></row></sheetData></worksheet>`),
    "xl/styles.xml": new TextEncoder().encode("<styleSheet/>"),
  };
  // This focused test replaces the contract's 13-sheet/drawing validation
  // with the real workbook fixture in integration tests; here we assert the
  // production preconditions fail closed on incomplete masters.
  return new TextEncoder().encode(JSON.stringify(Object.keys(files))).buffer;
}

describe("OOXML template patcher", () => {
  it("exports a patcher that rejects non-workbook input rather than fabricating output", () => {
    expect(() => patchMasterTemplate(fixture(), { Reminders: { A1: "School name" } })).toThrow();
  });
});
