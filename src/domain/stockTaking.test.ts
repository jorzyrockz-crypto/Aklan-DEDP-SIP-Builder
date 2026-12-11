import { describe, expect, it } from "vitest";
import { validateStockTakingReview } from "./stockTaking";

describe("stock-taking decision validation", () => {
  it("requires an indicator and reason for each Stop/Continue/Modify decision", () => {
    expect(validateStockTakingReview({ indicatorId: "", action: "stop", reason: "" })).toEqual([
      "Select a QBEDP indicator.", "Add the reason, justification, or modification."
    ]);
  });
  it("accepts a documented decision", () => {
    expect(validateStockTakingReview({ indicatorId: "stock_o1_1", action: "continue", reason: "Evidence shows the intervention remains relevant." })).toEqual([]);
  });
  it("requires a school applicability decision and justification for conditional indicators", () => {
    expect(validateStockTakingReview({ indicatorId: "stock_o4_3", action: "continue", reason: "Continue the intervention." }, true)).toEqual([
      "Record whether this indicator applies to the school.",
      "Explain the school-level applicability decision."
    ]);
  });
  it("accepts a conditional indicator confirmed as applicable", () => {
    expect(validateStockTakingReview({
      indicatorId: "stock_o4_3", action: "continue", reason: "Continue the intervention.",
      applicability: "applicable", applicabilityReason: "The school offers the relevant program."
    }, true)).toEqual([]);
  });
  it("accepts a conditional indicator recorded as not applicable", () => {
    expect(validateStockTakingReview({
      indicatorId: "stock_o4_3", action: "not-applicable", reason: "The school does not offer Grade 10.",
      applicability: "not-applicable", applicabilityReason: "The school offers Kindergarten to Grade 6 only."
    }, true)).toEqual([]);
  });
  it("prevents a non-applicable indicator from receiving a Stop/Continue/Modify decision", () => {
    expect(validateStockTakingReview({
      indicatorId: "stock_o4_3", action: "continue", reason: "Continue.",
      applicability: "not-applicable", applicabilityReason: "No Grade 10 offering."
    }, true)).toContain("A non-applicable indicator cannot receive a Stop, Continue, or Modify decision.");
  });
});
