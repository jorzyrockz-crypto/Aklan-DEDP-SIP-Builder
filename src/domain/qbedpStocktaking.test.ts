import { describe, expect, it } from "vitest";
import { findIndicator } from "./indicatorCatalog";
import { getStockTakingIndicators, getStockTakingOutcomeTitle, isStockTakingIndicatorApplicableToLevel } from "./qbedpStocktaking";

describe("QBEDP stock-taking workbook reference", () => {
  const indicators = getStockTakingIndicators();

  it("contains the 71 top-level indicators from the five outcomes and strategic levers", () => {
    expect(indicators).toHaveLength(71);
    expect(new Set(indicators.map(item => item.id)).size).toBe(71);
  });

  it("retains the six outcome groupings in the workbook", () => {
    expect([1, 2, 3, 4, 5, 6].map(getStockTakingOutcomeTitle)).toHaveLength(6);
    expect(indicators.filter(item => item.outcome === 1)).toHaveLength(7);
    expect(indicators.filter(item => item.outcome === 2)).toHaveLength(36);
    expect(indicators.filter(item => item.outcome === 3)).toHaveLength(12);
    expect(indicators.filter(item => item.outcome === 4)).toHaveLength(10);
    expect(indicators.filter(item => item.outcome === 5)).toHaveLength(2);
    expect(indicators.filter(item => item.outcome === 6)).toHaveLength(4);
  });

  it("keeps division and regional measures distinct from school-level measures", () => {
    expect(indicators.find(item => item.id === "stock_o1_7")?.scope).toBe("division");
    expect(indicators.find(item => item.id === "stock_o4_1")?.sourceSheet).toBe("Stock Taking- Outcome 4");
    expect(indicators.find(item => item.id === "stock_o4_1")?.sourceRow).toBe(6);
    expect(indicators.find(item => item.id === "stock_o2_30")?.scope).toBe("regional");
    expect(isStockTakingIndicatorApplicableToLevel(indicators.find(item => item.id === "stock_o1_7")!, "K6")).toBe(false);
  });

  it("identifies Grade 3 and Grade 6 NAT measures as elementary-applicable", () => {
    expect(isStockTakingIndicatorApplicableToLevel(indicators.find(item => item.id === "stock_o4_1")!, "K6")).toBe(true);
    expect(isStockTakingIndicatorApplicableToLevel(indicators.find(item => item.id === "stock_o4_2")!, "K6")).toBe(true);
    expect(isStockTakingIndicatorApplicableToLevel(indicators.find(item => item.id === "stock_o4_3")!, "K6")).toBe(false);
  });

  it("makes workbook indicators available to downstream traceability validation", () => {
    expect(findIndicator("K6", "stock_o1_1")?.title).toContain("content and pedagogy");
    expect(findIndicator("K6", "stock_o4_2")?.outcome).toBe(4);
  });
});
