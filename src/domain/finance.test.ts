import { describe, expect, it } from "vitest";
import { sumKnown, validateFundingAllocation } from "./finance";
import type { FundingAllocation } from "./sip";
describe("finance integrity", () => {
  it("preserves zero as a known amount", () => { expect(sumKnown([0, 0])).toBe(0); });
  it("does not convert unknown to zero", () => { expect(sumKnown([10000, null])).toBeNull(); });
  it("does not invent a total for an empty set", () => { expect(sumKnown([])).toBeNull(); });
  it("rejects negative amounts", () => {
    const base: FundingAllocation = { id:"a", fiscalYear:2026, source:"MOOE", proposedCentavos:0, approvedCentavos:-1, obligatedCentavos:null, disbursedCentavos:null, actualExpenseCentavos:null, liquidatedCentavos:null };
    expect(validateFundingAllocation(base).length).toBeGreaterThan(0);
  });
});