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
});
