export type SchoolLevel = "K6" | "K10" | "K12" | "SEC";
export type DataStatus = "verified" | "unverified" | "estimated" | "missing";
export type DataSource = "school-record" | "official-report" | "previous-sip" | "manual-entry" | "system-estimate" | "none";

export interface DataValue {
  value: string | number | null;
  status: DataStatus;
  source: DataSource;
  evidence?: string;
  updatedAt?: string;
  updatedBy?: string;
}
export interface TargetRecord {
  indicatorId: string;
  source: "SIP" | "NEW" | "NA";
  baseline: DataValue;
  targets: DataValue[];
  remarks: string;
  naReason?: string;
}
export interface SchoolProfile {
  id: string;
  name: string;
  schoolId: string;
  schoolLevel: SchoolLevel;
  district: string;
  division: string;
  region: string;
  schoolHead: string;
  schoolYear: string;
  planningStartYear: number;
  planningEndYear: number;
}
export interface PPARecord {
  id: string;
  code: string;
  name: string;
  acronym: string;
  outcome: number;
  lead: string;
  description: string;
  status: "draft" | "for-review" | "approved" | "archived";
}
export type SWOTCategory = "strength" | "weakness" | "opportunity" | "threat";
export interface StockTakingReviewRecord {
  id: string;
  indicatorId: string;
  component: string;
  action: "stop" | "continue" | "modify" | "not-applicable";
  attributedPAPs: string;
  reason: string;
  applicability?: "applicable" | "not-applicable";
  applicabilityReason?: string;
}
export interface SWOTEntry {
  id: string;
  category: SWOTCategory;
  title: string;
  description: string;
  evidence: string;
  indicatorId?: string;
  rootCause: string;
  strategicResponse: string;
  status: "draft" | "validated";
  scope?: "indicator" | "organizational";
  attributedInterventions?: string;
}
export interface SIPNarrativeField { text: string; evidence: string; status: "draft" | "reviewed"; }
export interface SIPPlanningTeamMember { name: string; role: string; sector: string; }
export interface SIPMonitoringItem { id: string; indicatorId: string; measure: string; reviewSchedule: string; responsiblePerson: string; evidenceSource: string; adjustmentTrigger: string; }
export interface SIPMonitoringReview { id: string; monitoringItemId: string; reviewDate: string; actual: string; status: "not-started" | "on-track" | "needs-adjustment" | "completed"; analysis: string; correctiveAction: string; evidence: string; }
export function getActiveMonitoringItemId(items: SIPMonitoringItem[], selectedId: string): string {
  return items.some(item => item.id === selectedId) ? selectedId : items[0]?.id ?? "";
}
export interface SIPRiskItem { id: string; risk: string; likelihood: string; impact: string; mitigation: string; contingency: string; owner: string; reviewTrigger: string; evidence: string; }
export interface SIPCrossSWOTItem { id: string; quadrant: "SO" | "ST" | "WO" | "WT"; linkedEntryIds: string[]; strategy: string; evidence: string; }
export interface SIPNarrative {
  vision: SIPNarrativeField; mission: SIPNarrativeField; coreValues: SIPNarrativeField;
  schoolIntroduction: SIPNarrativeField; access: SIPNarrativeField; equityInclusion: SIPNarrativeField;
  quality: SIPNarrativeField; resilienceWellbeing: SIPNarrativeField; governance: SIPNarrativeField;
  monitoringEvaluation: SIPNarrativeField; riskManagement: SIPNarrativeField;
  planningTeam: SIPPlanningTeamMember[]; monitoringItems: SIPMonitoringItem[]; monitoringReviews?: SIPMonitoringReview[]; riskItems: SIPRiskItem[]; crossSWOTItems: SIPCrossSWOTItem[];
}
export function createEmptyNarrative(): SIPNarrative {
  const blank = (): SIPNarrativeField => ({ text: "", evidence: "", status: "draft" });
  return { vision: blank(), mission: blank(), coreValues: blank(), schoolIntroduction: blank(), access: blank(),
    equityInclusion: blank(), quality: blank(), resilienceWellbeing: blank(), governance: blank(),
    monitoringEvaluation: blank(), riskManagement: blank(), planningTeam: [], monitoringItems: [], monitoringReviews: [], riskItems: [], crossSWOTItems: [] };
}
export interface SchoolSIP {
  id: string;
  version: number;
  school: SchoolProfile;
  targets: Record<string, TargetRecord>;
  ppas: PPARecord[];
  challenges: ImprovementChallenge[];
  swotEntries?: SWOTEntry[];
  organizationalSwotEntries?: SWOTEntry[];
  stockTakingReviews?: StockTakingReviewRecord[];
  narrative?: SIPNarrative;
  planningPPAs: PlanningPPA[];
  financialPlan: FinancialPlan;
  legacyPayload?: Record<string, unknown>;
  updatedAt: string;
}
export interface ImprovementChallenge {
  id: string;
  indicatorId: string;
  sourceSwotEntryId?: string;
  title: string;
  baseline: DataValue;
  target: DataValue;
  actual: DataValue;
  gapAnalysis: string;
  challengeStatement: string;
  keyMajorChallenge?: string;
  immediateChallenge?: string;
  rootCauses: { id: string; statement: string; evidence: string; category: string }[];
  strategicDirections: string[];
  status: "draft" | "for-review" | "approved" | "archived";
}
export interface PlanningPPA {
  id: string;
  code: string;
  name: string;
  acronym: string;
  description: string;
  strategicDirection?: string;
  strategicIntervention?: string;
  linkedChallengeIds: string[];
  linkedIndicatorIds: string[];
  outcome: number;
  leadPerson: string;
  beneficiaries: string;
  startDate: string;
  endDate: string;
  outputs: { id: string; description: string; measure: string; target: string; verificationSource: string }[];
  status: "draft" | "for-review" | "approved" | "archived";
}
export interface AnnualPhysicalTarget {
  fiscalYear: number;
  value: number | null;
  unit: string;
  status: DataStatus;
  evidence?: string;
}
export type FundingSource = "MOOE" | "SEF" | "LGU" | "DONATIONS" | "PARTNERSHIP" | "OTHER";
export interface FundingAllocation {
  id: string;
  fiscalYear: number;
  source: FundingSource;
  proposedCentavos: number | null;
  approvedCentavos: number | null;
  obligatedCentavos: number | null;
  disbursedCentavos: number | null;
  actualExpenseCentavos: number | null;
  liquidatedCentavos: number | null;
  evidence?: string;
  referenceNumber?: string;
  remarks?: string;
}
export interface FinancialPlanLine {
  id: string;
  ppaId: string;
  indicatorId: string;
  objective: string;
  strategy?: string;
  expectedOutput: string;
  performanceIndicator: string;
  physicalTargets: AnnualPhysicalTarget[];
  allocations: FundingAllocation[];
}
export interface AIPActivity {
  id: string;
  fiscalYear: number;
  ppaId: string;
  financialPlanLineId?: string;
  output: string;
  activity: string;
  physicalTarget: string;
  allocations: FundingAllocation[];
  responsiblePerson: string;
  meansOfVerification: string;
  remarks?: string;
}
export interface FinancialPlan {
  periodStart: number;
  periodEnd: number;
  lines: FinancialPlanLine[];
  aipActivities: AIPActivity[];
}
export function createEmptyFinancialPlan(start: number, end: number): FinancialPlan {
  return { periodStart: start, periodEnd: end, lines: [], aipActivities: [] };
}
export function createEmptySchoolSIP(school: SchoolProfile): SchoolSIP {
  return {
    id: school.id, version: 1, school, targets: {}, ppas: [], challenges: [],
    planningPPAs: [], narrative: createEmptyNarrative(), financialPlan: createEmptyFinancialPlan(school.planningStartYear, Math.min(school.planningStartYear + 2, school.planningEndYear)),
    updatedAt: new Date().toISOString()
  };
}