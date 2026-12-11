import { describe, expect, it } from "vitest";
import { sumKnown, validateFundingAllocation, phpToCentavos, centavosToPHP } from "./finance";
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
describe("PHP and centavo conversion", () => {
  it("converts pesos to integer centavos", () => expect(phpToCentavos("1234.56")).toBe(123456));
  it("preserves blank as unknown rather than zero", () => expect(phpToCentavos("")).toBeNull());
  it("accepts actual zero distinctly", () => expect(phpToCentavos("0")).toBe(0));
  it("rejects negative or invalid values", () => { expect(phpToCentavos("-1")).toBeNull(); expect(phpToCentavos("abc")).toBeNull(); });
  it("formats centavos as pesos", () => expect(centavosToPHP(123456)).toBe("1234.56"));
});
