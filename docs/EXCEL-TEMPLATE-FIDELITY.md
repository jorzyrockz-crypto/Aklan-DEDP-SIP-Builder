# Excel master-template fidelity

The source of truth is the user's `DEDP-SIP-FINAL TEMPLATE.xlsx`, not the filled Oquendo sample workbook.

## Contract now encoded

`src/domain/excelTemplateContract.ts` records the 13 source worksheets in their original order and the 13 DrawingML drawing parts observed in the supplied master. Its inspector rejects worksheet count/order drift and drawing-part loss when an OOXML inspection supplies that metadata.

## Important limitation

This is the first safety layer, **not yet a template-preserving exporter**. The current application workbook exporter uses ExcelJS. ExcelJS does not provide a reliable round-trip guarantee for all DrawingML shapes and relationships. Do not load and resave the original master through ExcelJS or openpyxl and claim visual fidelity.

## Required next engineering stage

1. Add the original master workbook as a versioned, unmodified binary asset after confirming its licensing and repository size policy.
2. Implement an OOXML package patcher that updates only approved cell values in worksheet XML while retaining untouched ZIP entries and relationships byte-for-byte.
3. Resolve workbook sheet names to worksheet part paths through `xl/workbook.xml` and `xl/_rels/workbook.xml.rels`; never assume sheet index equals worksheet filename.
4. Write only mapped input cells. Preserve formula cells, merged-cell anchors, shared strings, styles, drawings, images, print settings, defined names, and all relationship files.
5. Reopen the output with an independent OOXML inspector and compare the preserved-part inventory, formulas, merges, and drawing relationships against the master.
6. Add fixture-based tests using the actual master workbook and a generated output. The fixture must include its DrawingML parts; a synthetic workbook is not sufficient evidence.

## Data safety

- Keep the master immutable and calculate its SHA-256 before and after export.
- Never populate unknown data with zero or invented values.
- Reject object values that would serialize as `[object Object]`; require a scalar display value or explicit serialization.
- Keep the Oquendo filled workbook as a sample/reference, not the master layout.
