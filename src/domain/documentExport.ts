import type { SchoolSIP, DataValue, FundingAllocation, FundingSource, SIPNarrative, SIPNarrativeField } from "./sip";
import { findIndicator } from "./indicatorCatalog";
import { findStockTakingIndicator, getStockTakingOutcomeTitle } from "./qbedpStocktaking";

export interface ExportIssue { severity: "error" | "warning"; message: string; }
export interface ExportSWOTRow { scope: string; category: string; title: string; description: string; evidence: string; indicatorId: string; attributedInterventions: string; rootCause: string; strategicResponse: string; status: string; }
export interface ExportStockTakingRow { outcome: number; outcomeTitle: string; indicatorId: string; indicatorTitle: string; component: string; applicability: string; applicabilityReason: string; action: string; attributedPAPs: string; reason: string; sourceSheet: string; sourceRow: number; }
export interface ExportChallengeRow { indicatorId: string; indicatorTitle: string; keyMajorChallenge: string; immediateChallenge: string; baseline: string; target: string; actual: string; gapAnalysis: string; rootCauses: string; strategicDirections: string; status: string; }
export interface ExportPPARow {
  code: string; name: string; acronym: string; outcome: number; leadPerson: string;
  beneficiaries: string; description: string; strategicDirection: string; strategicIntervention: string; startDate: string; endDate: string;
  linkedIndicators: string; linkedChallenges: string; outputs: string; status: string;
}
export interface ExportFinancialRow {
  outcome: number | null; indicatorId: string; indicatorTitle: string; ppaName: string; ppaCode: string;
  strategy: string; objective: string; expectedOutput: string; performanceIndicator: string;
  physicalTargets: Record<number, number | null>;
  approvedCentavos: Record<number, number | null>;
  fundingSources: Record<number, FundingSource[]>;
}
export interface ExportAIPRow {
  fiscalYear: number; project: string; output: string; activity: string;
  physicalTarget: string; mooeCentavos: number | null; sefCentavos: number | null;
  othersCentavos: number | null; totalCentavos: number | null; linkedPPA: string;
  responsiblePerson: string; meansOfVerification: string; remarks: string;
}
export interface ExportFundingRow {
  section: "Financial Plan" | "AIP"; parent: string; fiscalYear: number; source: FundingSource;
  proposedCentavos: number | null; approvedCentavos: number | null; obligatedCentavos: number | null;
  disbursedCentavos: number | null; actualExpenseCentavos: number | null; liquidatedCentavos: number | null;
  evidence: string; referenceNumber: string; remarks: string;
}
export interface DocumentExportModel {
  school: SchoolSIP["school"]; fiscalYears: number[]; swotRows: ExportSWOTRow[]; stockTakingRows: ExportStockTakingRow[]; challengeRows: ExportChallengeRow[]; ppaRows: ExportPPARow[];
  financialRows: ExportFinancialRow[]; aipRows: ExportAIPRow[]; fundingRows: ExportFundingRow[];
  narrative: SIPNarrative; issues: ExportIssue[]; generatedAt: string; missingOrFlaggedValues: number;
}
function addKnown(values: Array<number | null>): number | null {
  if (values.length === 0 || values.some(v => v === null)) return null;
  return values.reduce<number>((sum, value) => sum + (value ?? 0), 0);
}
function statusNote(v: DataValue): string {
  if (v.status === "estimated") return " [ESTIMATED — VERIFY]";
  if (v.status === "unverified") return " [UNVERIFIED]";
  if (v.status === "missing" || v.value === null || v.value === "") return " [NOT PROVIDED]";
  return "";
}
export function valueForExport(v: DataValue): string {
  const value = v.value === null || v.value === "" ? "NDA" : String(v.value);
  return value + statusNote(v);
}
function fundingRow(section: ExportFundingRow["section"], parent: string, a: FundingAllocation): ExportFundingRow {
  return { section, parent, fiscalYear: a.fiscalYear, source: a.source,
    proposedCentavos: a.proposedCentavos, approvedCentavos: a.approvedCentavos,
    obligatedCentavos: a.obligatedCentavos, disbursedCentavos: a.disbursedCentavos,
    actualExpenseCentavos: a.actualExpenseCentavos, liquidatedCentavos: a.liquidatedCentavos,
    evidence: a.evidence ?? "", referenceNumber: a.referenceNumber ?? "", remarks: a.remarks ?? "" };
}
export function buildDocumentExportModel(sip: SchoolSIP): DocumentExportModel {
  const issues: ExportIssue[] = [];
  const years = Array.from({ length: Math.max(0, sip.financialPlan.periodEnd - sip.financialPlan.periodStart + 1) }, (_, i) => sip.financialPlan.periodStart + i);
  const ppaById = new Map(sip.planningPPAs.map(p => [p.id, p]));
  const allSwotEntries = [...(sip.swotEntries ?? []).map(entry => ({ ...entry, scope: entry.scope ?? "indicator" as const })), ...(sip.organizationalSwotEntries ?? []).map(entry => ({ ...entry, scope: "organizational" as const }))];
  const swotRows: ExportSWOTRow[] = allSwotEntries.map(entry => ({ scope: entry.scope, category: entry.category, title: entry.title, description: entry.description, evidence: entry.evidence, indicatorId: entry.indicatorId ?? "", attributedInterventions: entry.attributedInterventions ?? "", rootCause: entry.rootCause, strategicResponse: entry.strategicResponse, status: entry.status }));
  const stockTakingRows: ExportStockTakingRow[] = (sip.stockTakingReviews ?? []).map(review => {
    const indicator = findStockTakingIndicator(review.indicatorId);
    return { outcome: indicator?.outcome ?? 0, outcomeTitle: indicator ? getStockTakingOutcomeTitle(indicator.outcome) : "", indicatorId: review.indicatorId, indicatorTitle: indicator?.title ?? "", component: review.component, applicability: review.applicability ?? "", applicabilityReason: review.applicabilityReason ?? "", action: review.action, attributedPAPs: review.attributedPAPs, reason: review.reason, sourceSheet: indicator?.sourceSheet ?? "", sourceRow: indicator?.sourceRow ?? 0 };
  });
  const challengeRows: ExportChallengeRow[] = sip.challenges.map(challenge => ({
    indicatorId: challenge.indicatorId, indicatorTitle: findIndicator(sip.school.schoolLevel, challenge.indicatorId)?.title ?? "",
    keyMajorChallenge: challenge.keyMajorChallenge ?? challenge.title, immediateChallenge: challenge.immediateChallenge ?? challenge.challengeStatement,
    baseline: valueForExport(challenge.baseline), target: valueForExport(challenge.target), actual: valueForExport(challenge.actual),
    gapAnalysis: challenge.gapAnalysis, rootCauses: challenge.rootCauses.map(cause => `${cause.category}: ${cause.statement} (Evidence: ${cause.evidence})`).join("\n"),
    strategicDirections: challenge.strategicDirections.join("\n"), status: challenge.status
  }));
  const ppaRows: ExportPPARow[] = sip.planningPPAs.map(p => ({
    code: p.code, name: p.name, acronym: p.acronym, outcome: p.outcome, leadPerson: p.leadPerson,
    beneficiaries: p.beneficiaries, description: p.description, strategicDirection: p.strategicDirection ?? "", strategicIntervention: p.strategicIntervention ?? "", startDate: p.startDate, endDate: p.endDate,
    linkedIndicators: p.linkedIndicatorIds.join(", "), linkedChallenges: p.linkedChallengeIds.join(", "),
    outputs: p.outputs.map(o => [o.description, o.measure, o.target, o.verificationSource].filter(Boolean).join(" | ")).join("\n"),
    status: p.status
  }));
  const fundingRows: ExportFundingRow[] = [];
  const financialRows: ExportFinancialRow[] = sip.financialPlan.lines.map(line => {
    const indicator = findIndicator(sip.school.schoolLevel, line.indicatorId);
    if (!indicator) issues.push({ severity: "warning", message: `Indicator ${line.indicatorId} is not available in the loaded ${sip.school.schoolLevel} catalog.` });
    const targets: Record<number, number | null> = {}, approved: Record<number, number | null> = {}, sources: Record<number, FundingSource[]> = {};
    for (const year of years) {
      const pt = line.physicalTargets.filter(t => t.fiscalYear === year);
      targets[year] = pt.length === 0 || pt.some(t => t.value === null) ? null : pt.reduce((n, t) => n + (t.value ?? 0), 0);
      const allocations = line.allocations.filter(a => a.fiscalYear === year);
      approved[year] = addKnown(allocations.map(a => a.approvedCentavos));
      sources[year] = [...new Set(allocations.map(a => a.source))];
    }
    const ppa = ppaById.get(line.ppaId);
    if (!ppa) issues.push({ severity: "error", message: `Financial line ${line.id} references missing PPA ${line.ppaId}.` });
    line.allocations.forEach(a => fundingRows.push(fundingRow("Financial Plan", `${line.objective} — ${ppa?.code ?? line.ppaId}`, a)));
    return { outcome: indicator && typeof indicator.outcome === "number" ? indicator.outcome : null,
      indicatorId: line.indicatorId, indicatorTitle: indicator?.title ?? "Indicator title not loaded",
      ppaName: ppa?.name ?? "PPA not found", ppaCode: ppa?.code ?? line.ppaId,
      strategy: line.strategy ?? "", objective: line.objective, expectedOutput: line.expectedOutput, performanceIndicator: line.performanceIndicator,
      physicalTargets: targets, approvedCentavos: approved, fundingSources: sources };
  });
  const aipRows: ExportAIPRow[] = sip.financialPlan.aipActivities.map(activity => {
    const ppa = ppaById.get(activity.ppaId);
    if (!ppa) issues.push({ severity: "error", message: `AIP activity ${activity.id} references missing PPA ${activity.ppaId}.` });
    const funding = activity.allocations;
    const sourceTotal = (sources: FundingSource[]) => funding.length === 0 ? null : funding.some(a => sources.includes(a.source)) ? addKnown(funding.filter(a => sources.includes(a.source)).map(a => a.approvedCentavos)) : 0;
    const mooe = sourceTotal(["MOOE"]);
    const sef = sourceTotal(["SEF"]);
    const others = sourceTotal(["LGU", "DONATIONS", "PARTNERSHIP", "OTHER"]);
    const total = funding.length === 0 ? null : addKnown(funding.map(a => a.approvedCentavos));
    activity.allocations.forEach(a => fundingRows.push(fundingRow("AIP", `${activity.activity} — ${ppa?.code ?? activity.ppaId}`, a)));
    return { fiscalYear: activity.fiscalYear, project: ppa?.name ?? "PPA not found", output: activity.output,
      activity: activity.activity, physicalTarget: activity.physicalTarget, mooeCentavos: mooe,
      sefCentavos: sef, othersCentavos: others, totalCentavos: total, linkedPPA: ppa?.code ?? "Unlinked",
      responsiblePerson: activity.responsiblePerson, meansOfVerification: activity.meansOfVerification,
      remarks: activity.remarks ?? "" };
  });
  let flagged = 0;
  for (const target of Object.values(sip.targets)) {
    if (target.source === "NA") continue;
    [target.baseline, ...target.targets].forEach(v => { if (v.status !== "verified") flagged++; });
  }
  const blankNarrativeField = (): SIPNarrativeField => ({ text: "", evidence: "", status: "draft" });
  const narrative: SIPNarrative = sip.narrative ?? {
    vision: blankNarrativeField(), mission: blankNarrativeField(), coreValues: blankNarrativeField(),
    schoolIntroduction: blankNarrativeField(), access: blankNarrativeField(), equityInclusion: blankNarrativeField(),
    quality: blankNarrativeField(), resilienceWellbeing: blankNarrativeField(), governance: blankNarrativeField(),
    monitoringEvaluation: blankNarrativeField(), riskManagement: blankNarrativeField(),
    planningTeam: [], monitoringItems: [], riskItems: [], crossSWOTItems: []
  };
  const narrativeFields: Array<[string, SIPNarrativeField]> = [
    ["vision", narrative.vision], ["mission", narrative.mission], ["coreValues", narrative.coreValues],
    ["schoolIntroduction", narrative.schoolIntroduction], ["access", narrative.access],
    ["equityInclusion", narrative.equityInclusion], ["quality", narrative.quality],
    ["resilienceWellbeing", narrative.resilienceWellbeing], ["governance", narrative.governance],
    ["monitoringEvaluation", narrative.monitoringEvaluation], ["riskManagement", narrative.riskManagement]
  ];
  for (const [key, field] of narrativeFields) {
    if (!field.text.trim() || field.status !== "reviewed") flagged++;
    if (field.status === "reviewed" && !field.evidence.trim()) issues.push({ severity: "warning", message: `Narrative section ${key} is marked reviewed but has no evidence reference.` });
  }
  return { school: sip.school, fiscalYears: years, swotRows, stockTakingRows, challengeRows, ppaRows, financialRows, aipRows, fundingRows, narrative,
    issues, generatedAt: new Date().toISOString(), missingOrFlaggedValues: flagged };
}
