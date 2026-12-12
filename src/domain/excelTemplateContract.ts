/**
 * Structural contract for the user-supplied DEDP-SIP-FINAL TEMPLATE.xlsx.
 *
 * This describes the source workbook; it is not a generated workbook and must
 * not be used to silently rename or omit source worksheets.
 */
export const DEDP_SIP_TEMPLATE_CONTRACT = {
  sourceFileName: "DEDP-SIP-FINAL TEMPLATE.xlsx",
  worksheetNames: [
    "Sheet2",
    "Dashboard",
    "Stock Taking -Outcome 1",
    "Stock Taking- outcome 2",
    "Stock taking- Outcome 3",
    "Stock Taking- Outcome 4",
    "Stock Taking Outcome 5",
    "Stock Taking-Strategic Levers",
    "SWOT Analysis",
    "SWOT MATRIX",
    "Identification of Challenge",
    "Strategic Intervention",
    "Financial Plan",
  ],
  requiredDrawingParts: 13,
  preservationRequirements: [
    "worksheet-order",
    "merged-cells",
    "formulas",
    "drawingml",
    "images-and-relationships",
    "row-heights",
    "column-widths",
    "hidden-and-grouped-rows-columns",
    "freeze-panes",
    "print-settings",
    "defined-names",
    "data-validations",
  ],
} as const;

export type TemplatePreservationRequirement =
  (typeof DEDP_SIP_TEMPLATE_CONTRACT.preservationRequirements)[number];

export interface TemplateInspection {
  worksheetNames: string[];
  drawingPartCount?: number;
}

export interface TemplateInspectionIssue {
  code: "WORKSHEET_COUNT" | "WORKSHEET_ORDER" | "DRAWING_PART_COUNT";
  message: string;
}

/**
 * Validate a structural inspection produced by an OOXML-aware inspector.
 * Missing drawing metadata is reported as unknown rather than assumed valid.
 */
export function inspectTemplateContract(
  inspection: TemplateInspection,
): TemplateInspectionIssue[] {
  const issues: TemplateInspectionIssue[] = [];
  const expected = DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames;

  if (inspection.worksheetNames.length !== expected.length) {
    issues.push({
      code: "WORKSHEET_COUNT",
      message: `Expected ${expected.length} worksheets; found ${inspection.worksheetNames.length}.`,
    });
  }

  const actual = inspection.worksheetNames;
  const orderMatches =
    actual.length === expected.length &&
    expected.every((name, index) => actual[index] === name);

  if (!orderMatches) {
    issues.push({
      code: "WORKSHEET_ORDER",
      message: "Worksheet names or order differ from the supplied master template.",
    });
  }

  if (
    inspection.drawingPartCount !== undefined &&
    inspection.drawingPartCount !== DEDP_SIP_TEMPLATE_CONTRACT.requiredDrawingParts
  ) {
    issues.push({
      code: "DRAWING_PART_COUNT",
      message: `Expected ${DEDP_SIP_TEMPLATE_CONTRACT.requiredDrawingParts} DrawingML parts; found ${inspection.drawingPartCount}.`,
    });
  }

  return issues;
}
