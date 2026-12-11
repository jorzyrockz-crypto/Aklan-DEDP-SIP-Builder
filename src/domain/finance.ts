import type { FundingAllocation, FundingSource } from "./sip";

export function sumKnown(values: Array<number | null>): number | null {
  if (values.length === 0 || values.some(v => v === null)) return null;
  return values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
}
export function amountByStage(rows: FundingAllocation[], source: FundingSource, stage: "proposedCentavos" | "approvedCentavos" | "obligatedCentavos" | "disbursedCentavos" | "actualExpenseCentavos" | "liquidatedCentavos"): number | null {
  const selected = rows.filter(r => r.source === source);
  return sumKnown(selected.map(r => r[stage]));
}
export function formatPHP(centavos: number | null): string {
  if (centavos === null) return "Not entered";
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(centavos / 100);
}
export function validateFundingAllocation(row: FundingAllocation): string[] {
  const errors: string[] = [];
  if (!Number.isInteger(row.fiscalYear) || row.fiscalYear < 2000 || row.fiscalYear > 2100) errors.push("Invalid fiscal year.");
  for (const key of ["proposedCentavos", "approvedCentavos", "obligatedCentavos", "disbursedCentavos", "actualExpenseCentavos", "liquidatedCentavos"] as const) {
    const amount = row[key];
    if (amount !== null && (!Number.isSafeInteger(amount) || amount < 0)) errors.push(`${key} must be a non-negative integer number of centavos or null.`);
  }
  if (row.liquidatedCentavos !== null && row.actualExpenseCentavos !== null && row.liquidatedCentavos > row.actualExpenseCentavos) errors.push("Liquidated amount cannot exceed recorded actual expenses.");
  return errors;
}
export function phpToCentavos(raw: string): number | null {
  if (raw.trim() === "") return null;
  const amount = Number(raw);
  if (!Number.isFinite(amount) || amount < 0) return null;
  const cents = Math.round((amount + Number.EPSILON) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}
export function centavosToPHP(value: number | null): string {
  return value === null ? "" : (value / 100).toFixed(2);
}
