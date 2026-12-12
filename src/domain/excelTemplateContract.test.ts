import { describe, expect, it } from "vitest";
import {
  DEDP_SIP_TEMPLATE_CONTRACT,
  inspectTemplateContract,
} from "./excelTemplateContract";

describe("DEDP-SIP master template contract", () => {
  it("records the 13 source worksheets in their original order", () => {
    expect(DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames).toHaveLength(13);
    expect(DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames[0]).toBe("Reminders");
    expect(DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames.at(-1)).toBe("Financial Plan");
  });

  it("accepts an exact structural inspection", () => {
    expect(
      inspectTemplateContract({
        worksheetNames: [...DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames],
        drawingPartCount: 13,
      }),
    ).toEqual([]);
  });

  it("flags missing, renamed, or reordered worksheets", () => {
    const issues = inspectTemplateContract({
      worksheetNames: ["Reminders", "Dashboard", "Financial Plan"],
      drawingPartCount: 13,
    });
    expect(issues.map((issue) => issue.code)).toContain("WORKSHEET_COUNT");
    expect(issues.map((issue) => issue.code)).toContain("WORKSHEET_ORDER");
  });

  it("flags drawing loss instead of silently accepting it", () => {
    const issues = inspectTemplateContract({
      worksheetNames: [...DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames],
      drawingPartCount: 0,
    });
    expect(issues).toEqual([
      {
        code: "DRAWING_PART_COUNT",
        message: "Expected 13 DrawingML parts; found 0.",
      },
    ]);
  });

  it("does not claim drawing validation when inspection metadata is absent", () => {
    expect(
      inspectTemplateContract({
        worksheetNames: [...DEDP_SIP_TEMPLATE_CONTRACT.worksheetNames],
      }),
    ).toEqual([]);
  });
});
