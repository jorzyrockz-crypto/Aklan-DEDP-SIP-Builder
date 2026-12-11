import { describe, expect, it } from "vitest";
import { validateDataValue } from "./validation";
import type { DataValue } from "./sip";
describe("data value validation", () => {
  it("accepts a verified zero with evidence", () => {
    const v: DataValue = { value:0,status:"verified",source:"official-report",evidence:"School report p. 2" };
    expect(validateDataValue(v,"x").filter(i=>i.severity==="error")).toHaveLength(0);
  });
  it("rejects missing value marked verified", () => {
    const v: DataValue = { value:null,status:"verified",source:"official-report" };
    expect(validateDataValue(v,"x").some(i=>i.severity==="error")).toBe(true);
  });
  it("flags system estimates", () => {
    const v: DataValue = { value:10,status:"estimated",source:"system-estimate" };
    expect(validateDataValue(v,"x").some(i=>i.message.includes("Estimated"))).toBe(true);
  });
});