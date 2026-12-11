import rawReference from "../data/qbedp-stocktaking-reference.json";
import type { SchoolLevel } from "./indicatorCatalog";

export interface StockTakingIndicator {
  id: string;
  outcome: number;
  no: string;
  title: string;
  scope: "school" | "division" | "regional" | "conditional";
  applicabilityNotes: string;
  sourceSheet: string;\n  sourceRow: number;\n  components?: string[];
}
interface StockTakingReference {
  metadata: { sourceFile: string; sourceSheets: string[]; sourceType: string; extractedAt: string; status: string; notes: string[] };
  outcomes: Record<string, string>;
  applicability: string[];
  indicators: StockTakingIndicator[];
}
const reference = rawReference as StockTakingReference;

export function getStockTakingIndicators(): StockTakingIndicator[] {
  return reference.indicators;
}
export function getStockTakingOutcomeTitle(outcome: number): string {
  return reference.outcomes[String(outcome)] ?? `Outcome ${outcome}`;
}
export function findStockTakingIndicator(id: string): StockTakingIndicator | undefined {
  return reference.indicators.find(item => item.id === id);
}
export function isStockTakingIndicatorApplicableToLevel(item: StockTakingIndicator, level: SchoolLevel): boolean {
  if (item.scope === "division" || item.scope === "regional") return false;
  if (item.scope === "conditional") return false;
  if (level === "K6") return !/Grade 10|Grade 12|SHS|Junior High|Senior High|PISA|JDVP|SHS Voucher|ESC|National Certification|ALS/i.test(item.applicabilityNotes);
  if (level === "K10") return !/Grade 12|Senior High|SHS Voucher|ESC/i.test(item.applicabilityNotes);
  return true;
}
export function getStockTakingReferenceMetadata(): StockTakingReference["metadata"] {
  return reference.metadata;
}
