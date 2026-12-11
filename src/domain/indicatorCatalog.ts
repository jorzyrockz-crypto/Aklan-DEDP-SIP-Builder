import rawCatalog from "../data/indicator-catalog.json";
import { findStockTakingIndicator } from "./qbedpStocktaking";

export interface IndicatorRecord {
  id: string;
  outcome: number;
  no: string;
  title: string;
  level: string | null;
}
export type SchoolLevel = "K6" | "K10" | "K12" | "SEC";
export interface IndicatorCatalogDocument {
  metadata: { sourceRepository: string; sourceFiles: Record<string, { blobSha: string; sourceSchoolYear: string | null }>; importedAt: string; status: string };
  outcomes: Record<string, string>;
  levels: Record<SchoolLevel, IndicatorRecord[]>;
}
const catalog = rawCatalog as IndicatorCatalogDocument;
export function getIndicators(level: SchoolLevel): IndicatorRecord[] { return catalog.levels[level] ?? []; }
export function findIndicator(level: SchoolLevel, id: string): IndicatorRecord | undefined {
  return getIndicators(level).find(item => item.id === id) ?? findStockTakingIndicator(id) as IndicatorRecord | undefined;
}
export function getIndicatorsByOutcome(level: SchoolLevel, outcome: number): IndicatorRecord[] { return getIndicators(level).filter(item => item.outcome === outcome); }
export function getOutcomeTitle(outcome: number): string { return catalog.outcomes[String(outcome)] ?? `Outcome ${outcome}`; }
export function getCatalogMetadata(): IndicatorCatalogDocument["metadata"] { return catalog.metadata; }
export function validateCatalog(value: IndicatorCatalogDocument = catalog): string[] {
  const errors: string[] = [];
  for (const level of ["K6", "K10", "K12", "SEC"] as const) {
    const rows = value.levels[level] ?? [];
    const ids = rows.map(item => item.id);
    if (ids.some(id => !id.trim())) errors.push(`${level}: blank indicator ID`);
    if (new Set(ids).size !== ids.length) errors.push(`${level}: duplicate indicator IDs`);
    if (rows.some(item => !item.title.trim() || !Number.isInteger(item.outcome))) errors.push(`${level}: invalid indicator title or outcome`);
  }
  return errors;
}
export function getCatalogSummary() {
  return {
    K6: getIndicators("K6").length, K10: getIndicators("K10").length,
    K12: getIndicators("K12").length, SEC: getIndicators("SEC").length,
    uniqueAcrossLevels: new Set((["K6", "K10", "K12", "SEC"] as const).flatMap(level => getIndicators(level).map(item => item.id))).size
  };
}
