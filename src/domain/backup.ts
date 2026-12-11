import type { SchoolSIP } from "./sip";

export const BACKUP_FORMAT = "aklan-dedp-sip-backup" as const;
export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupEnvelope {
  format: typeof BACKUP_FORMAT;
  schemaVersion: number;
  exportedAt: string;
  appVersion: string;
  schools: SchoolSIP[];
}

export interface BackupIssue {
  code: "INVALID_JSON" | "INVALID_FORMAT" | "UNSUPPORTED_VERSION" | "INVALID_RECORD" | "DUPLICATE_ID" | "DUPLICATE_SCHOOL_YEAR";
  message: string;
  recordIndex?: number;
}

export type BackupParseResult =
  | { ok: true; backup: BackupEnvelope; warnings: string[] }
  | { ok: false; issues: BackupIssue[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isDataValue(value: unknown): boolean {
  return isRecord(value)
    && (value.value === null || typeof value.value === "string" || typeof value.value === "number")
    && ["verified", "unverified", "estimated", "missing"].includes(String(value.status))
    && ["school-record", "official-report", "previous-sip", "manual-entry", "system-estimate", "none"].includes(String(value.source));
}

function isSchoolSIP(value: unknown): value is SchoolSIP {
  if (!isRecord(value) || !isRecord(value.school) || !isRecord(value.financialPlan) || !isRecord(value.targets)) return false;
  const school = value.school;
  const financial = value.financialPlan;
  if (typeof value.id !== "string" || !value.id.trim() || typeof value.version !== "number"
    || typeof value.updatedAt !== "string" || typeof school.id !== "string"
    || typeof school.name !== "string" || typeof school.schoolId !== "string"
    || typeof school.schoolYear !== "string" || !Number.isInteger(school.planningStartYear)
    || !Number.isInteger(school.planningEndYear) || !Array.isArray(value.ppas)
    || !Array.isArray(value.challenges) || !Array.isArray(value.planningPPAs)
    || (value.stockTakingReviews !== undefined && (!Array.isArray(value.stockTakingReviews) || !value.stockTakingReviews.every(item => isRecord(item) && typeof item.id === "string" && typeof item.indicatorId === "string" && typeof item.component === "string" && ["stop", "continue", "modify"].includes(String(item.action)) && typeof item.attributedPAPs === "string" && typeof item.reason === "string")))
    || !Number.isInteger(financial.periodStart) || !Number.isInteger(financial.periodEnd)
    || !Array.isArray(financial.lines) || !Array.isArray(financial.aipActivities)) return false;

  for (const [id, target] of Object.entries(value.targets)) {
    if (!isRecord(target) || target.indicatorId !== id
      || !["SIP", "NEW", "NA"].includes(String(target.source))
      || !isDataValue(target.baseline) || !Array.isArray(target.targets)
      || !target.targets.every(isDataValue) || typeof target.remarks !== "string") return false;
  }
  for (const line of financial.lines) {
    if (!isRecord(line) || typeof line.id !== "string" || typeof line.ppaId !== "string"
      || typeof line.indicatorId !== "string" || typeof line.objective !== "string"
      || !Array.isArray(line.physicalTargets) || !Array.isArray(line.allocations)) return false;
    if (!line.physicalTargets.every(item => isRecord(item) && Number.isInteger(item.fiscalYear)
      && (item.value === null || typeof item.value === "number") && typeof item.unit === "string")) return false;
    if (!line.allocations.every(item => isRecord(item) && typeof item.id === "string"
      && Number.isInteger(item.fiscalYear) && typeof item.source === "string"
      && ["proposedCentavos", "approvedCentavos", "obligatedCentavos", "disbursedCentavos", "actualExpenseCentavos", "liquidatedCentavos"]
        .every(key => item[key] === null || Number.isSafeInteger(item[key])))) return false;
  }
  for (const activity of financial.aipActivities) {
    if (!isRecord(activity) || typeof activity.id !== "string" || !Number.isInteger(activity.fiscalYear)
      || typeof activity.ppaId !== "string" || !Array.isArray(activity.allocations)
      || typeof activity.activity !== "string" || typeof activity.output !== "string") return false;
  }
  if (value.narrative !== undefined) {
    if (!isRecord(value.narrative) || !Array.isArray(value.narrative.planningTeam)
      || !Array.isArray(value.narrative.monitoringItems) || !Array.isArray(value.narrative.riskItems)
      || !Array.isArray(value.narrative.crossSWOTItems)
      || (value.narrative.monitoringReviews !== undefined && !Array.isArray(value.narrative.monitoringReviews))) return false;
  }
  return true;
}

export function createBackup(schools: SchoolSIP[], appVersion: string, exportedAt = new Date().toISOString()): BackupEnvelope {
  const ids = new Set<string>();
  for (const [index, school] of schools.entries()) {
    if (!isSchoolSIP(school)) throw new Error(`Invalid school record at index ${index}.`);
    if (ids.has(school.id)) throw new Error(`Duplicate school record ID: ${school.id}.`);
    ids.add(school.id);
  }
  return {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt,
    appVersion,
    schools: structuredClone(schools)
  };
}

export function serializeBackup(schools: SchoolSIP[], appVersion: string): string {
  return JSON.stringify(createBackup(schools, appVersion), null, 2);
}

export function parseBackup(input: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(input);
  } catch {
    return { ok: false, issues: [{ code: "INVALID_JSON", message: "The selected file is not valid JSON." }] };
  }
  if (!isRecord(parsed) || parsed.format !== BACKUP_FORMAT || !Array.isArray(parsed.schools)) {
    return { ok: false, issues: [{ code: "INVALID_FORMAT", message: "This is not an Aklan DEDP SIP Builder backup." }] };
  }
  if (parsed.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, issues: [{ code: "UNSUPPORTED_VERSION", message: `Backup schema version ${String(parsed.schemaVersion)} is not supported by this app version.` }] };
  }
  const issues: BackupIssue[] = [];
  const ids = new Set<string>();
  const schoolYearKeys = new Set<string>();
  const schools: SchoolSIP[] = [];
  parsed.schools.forEach((item, index) => {
    if (!isSchoolSIP(item)) {
      issues.push({ code: "INVALID_RECORD", recordIndex: index, message: `School record ${index + 1} is incomplete or malformed.` });
      return;
    }
    if (ids.has(item.id)) issues.push({ code: "DUPLICATE_ID", recordIndex: index, message: `Duplicate internal school record ID: ${item.id}.` });
    ids.add(item.id);
    const schoolYearKey = [item.school.schoolId.trim().toLowerCase(), item.school.schoolYear.trim().toLowerCase()].join("::");
    if (schoolYearKeys.has(schoolYearKey)) issues.push({ code: "DUPLICATE_SCHOOL_YEAR", recordIndex: index, message: `More than one record exists for School ID ${item.school.schoolId} and School Year ${item.school.schoolYear}.` });
    schoolYearKeys.add(schoolYearKey);
    schools.push(item);
  });
  if (issues.length) return { ok: false, issues };
  const warnings: string[] = [];
  if (schools.length === 0) warnings.push("The backup contains no school records.");
  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      schemaVersion: BACKUP_SCHEMA_VERSION,
      exportedAt: typeof parsed.exportedAt === "string" ? parsed.exportedAt : "",
      appVersion: typeof parsed.appVersion === "string" ? parsed.appVersion : "unknown",
      schools
    },
    warnings
  };
}
