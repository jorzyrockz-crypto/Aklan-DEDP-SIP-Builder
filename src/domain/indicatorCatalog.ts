export interface IndicatorRecord {
  id: string;
  title: string;
  description?: string;
  outcome: number;
  [key: string]: unknown;
}
export interface CatalogMap { K6: IndicatorRecord[]; K10: IndicatorRecord[]; K12: IndicatorRecord[]; SEC: IndicatorRecord[]; }
let catalog: CatalogMap | null = null;
export function setIndicatorCatalog(value: CatalogMap): void { catalog = value; }
export function getIndicators(level: keyof CatalogMap): IndicatorRecord[] { return catalog?.[level] ?? []; }
export function findIndicator(level: keyof CatalogMap, id: string): IndicatorRecord | undefined { return getIndicators(level).find(item => item.id === id); }
export function getIndicatorsByOutcome(level: keyof CatalogMap, outcome: number): IndicatorRecord[] { return getIndicators(level).filter(item => item.outcome === outcome); }
export function validateCatalog(value: CatalogMap): string[] {
  const errors: string[] = [];
  for (const level of ["K6", "K10", "K12", "SEC"] as const) {
    const ids = value[level].map(i => i.id);
    if (ids.some(id => !id.trim())) errors.push(`${level}: blank indicator ID`);
    if (new Set(ids).size !== ids.length) errors.push(`${level}: duplicate indicator IDs`);
  }
  return errors;
}