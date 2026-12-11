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
  targets: [DataValue, DataValue, DataValue];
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
}
export interface SchoolSIP {
  id: string;
  version: number;
  school: SchoolProfile;
  targets: Record<string, TargetRecord>;
  ppas: PPARecord[];
  challenges: ImprovementChallenge[];
  swotEntries?: SWOTEntry[];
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
    planningPPAs: [], financialPlan: createEmptyFinancialPlan(school.planningStartYear, school.planningEndYear),
    updatedAt: new Date().toISOString()
  };
}