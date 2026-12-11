import type { DataValue, SchoolSIP } from "./sip";
import { validateFundingAllocation } from "./finance";
import { findIndicator } from "./indicatorCatalog";
import { findStockTakingIndicator } from "./qbedpStocktaking";

export interface ValidationIssue {
  severity: "error" | "warning";
  path: string;
  message: string;
}
export function isMissing(v: DataValue): boolean {
  return v.status === "missing" || v.value === null || (typeof v.value === "string" && v.value.trim() === "");
}
export function validateDataValue(v: DataValue, path: string): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  if (v.status === "missing" && !isMissing(v)) out.push({ severity: "error", path, message: "Missing status conflicts with a populated value." });
  if (v.status !== "missing" && isMissing(v)) out.push({ severity: "error", path, message: "A non-missing status requires a value. Use 0 when zero is the actual value." });
  if (v.status === "verified" && (v.source === "system-estimate" || v.source === "none")) out.push({ severity: "error", path, message: "A system estimate or no source cannot be marked verified." });
  if (v.status === "verified" && !v.evidence?.trim()) out.push({ severity: "warning", path, message: "Verified value has no evidence reference." });
  if (v.status === "estimated") out.push({ severity: "warning", path, message: "Estimated value must be visibly labelled in reports." });
  if (v.status === "unverified") out.push({ severity: "warning", path, message: "Value has not been verified." });


  return out;
}
export function validateSchoolSIP(sip: SchoolSIP): ValidationIssue[] {
  const out: ValidationIssue[] = [];
  if (!sip.school.name.trim()) out.push({ severity: "error", path: "school.name", message: "School name is required." });
  if (!sip.school.schoolId.trim()) out.push({ severity: "error", path: "school.schoolId", message: "School ID is required." });
  for (const [id, target] of Object.entries(sip.targets)) {
    if (target.source === "NA" && !target.naReason?.trim()) out.push({ severity: "error", path: `targets.${id}.naReason`, message: "Not-applicable indicators require a reason." });
    if (target.source !== "NA") {
      out.push(...validateDataValue(target.baseline, `targets.${id}.baseline`));
      target.targets.forEach((v, i) => out.push(...validateDataValue(v, `targets.${id}.targets.${i}`)));
    }
  }
  const stockReviewIds = new Set<string>();
  for (const [i, review] of (sip.stockTakingReviews ?? []).entries()) {
    if (stockReviewIds.has(review.id)) out.push({ severity: "error", path: `stockTakingReviews.${i}.id`, message: "Duplicate stock-taking decision IDs are not allowed." });
    stockReviewIds.add(review.id);
    const indicator = findStockTakingIndicator(review.indicatorId);
    if (!indicator) out.push({ severity: "error", path: `stockTakingReviews.${i}.indicatorId`, message: "Stock-taking decision references an indicator outside the source workbook." });
    else if (indicator.scope === "division" || indicator.scope === "regional") out.push({ severity: "error", path: `stockTakingReviews.${i}.indicatorId`, message: "Division and Regional Office indicators cannot be entered as school-level stock-taking decisions." });
    if (!review.reason.trim()) out.push({ severity: "error", path: `stockTakingReviews.${i}.reason`, message: "Each Stop / Continue / Modify decision requires a reason or justification." });
    if (!["stop", "continue", "modify"].includes(review.action)) out.push({ severity: "error", path: `stockTakingReviews.${i}.action`, message: "Stock-taking action must be Stop, Continue, or Modify." });
  }
  const ppaIds = new Set(sip.planningPPAs.map(p => p.id));
  const challengeIds = new Set(sip.challenges.map(challenge => challenge.id));
  const allSwotEntries = [...(sip.swotEntries ?? []), ...(sip.organizationalSwotEntries ?? [])];
  const swotIds = new Set(allSwotEntries.map(entry => entry.id));
  for (const [id, target] of Object.entries(sip.targets)) {
    if (target.indicatorId !== id) out.push({ severity: "error", path: "targets." + id + ".indicatorId", message: "Target record key and indicator ID must match." });
    if (target.source !== "NEW" && !findIndicator(sip.school.schoolLevel, target.indicatorId)) {
      out.push({ severity: "warning", path: "targets." + id + ".indicatorId", message: "Selected indicator is not present in the current school-level QBEDP catalog; verify the catalog mapping or mark the indicator as new." });
    }
  }
  for (const [i, challenge] of sip.challenges.entries()) {
    if (!findIndicator(sip.school.schoolLevel, challenge.indicatorId)) out.push({ severity: "error", path: "challenges." + i + ".indicatorId", message: "Improvement challenge must reference a valid QBEDP indicator for this school level." });
    if (challenge.sourceSwotEntryId && !swotIds.has(challenge.sourceSwotEntryId)) out.push({ severity: "error", path: "challenges." + i + ".sourceSwotEntryId", message: "Improvement challenge references a SWOT entry that does not exist." });
    if (!sip.targets[challenge.indicatorId]) out.push({ severity: "warning", path: "challenges." + i + ".indicatorId", message: "Add the linked QBEDP indicator to Targets & Baselines so the challenge can be traced to a baseline and annual targets." });
  }
  for (const [i, ppa] of sip.planningPPAs.entries()) {
    for (const id of ppa.linkedChallengeIds) if (!challengeIds.has(id)) out.push({ severity: "error", path: "planningPPAs." + i + ".linkedChallengeIds", message: "PPA references missing improvement challenge " + id + "." });
    for (const id of ppa.linkedIndicatorIds) if (!findIndicator(sip.school.schoolLevel, id)) out.push({ severity: "error", path: "planningPPAs." + i + ".linkedIndicatorIds", message: "PPA references QBEDP indicator " + id + " that is not in the current school-level catalog." });
    for (const challengeId of ppa.linkedChallengeIds) {
      const challenge = sip.challenges.find(item => item.id === challengeId);
      if (challenge && !ppa.linkedIndicatorIds.includes(challenge.indicatorId)) out.push({ severity: "warning", path: "planningPPAs." + i + ".linkedIndicatorIds", message: "PPA should include the QBEDP indicator " + challenge.indicatorId + " linked to challenge " + challengeId + "." });
    }
  }
  for (const [i, line] of sip.financialPlan.lines.entries()) {
    const linkedPPA = sip.planningPPAs.find(ppa => ppa.id === line.ppaId);
    if (!ppaIds.has(line.ppaId)) out.push({ severity: "error", path: "financialPlan.lines." + i + ".ppaId", message: "Financial plan line must link to an existing planning PPA." });
    if (!findIndicator(sip.school.schoolLevel, line.indicatorId)) out.push({ severity: "error", path: "financialPlan.lines." + i + ".indicatorId", message: "Financial Plan line must reference a valid QBEDP indicator for this school level." });
    if (linkedPPA && !linkedPPA.linkedIndicatorIds.includes(line.indicatorId)) out.push({ severity: "warning", path: "financialPlan.lines." + i + ".indicatorId", message: "Financial Plan indicator is not listed among the linked indicators of its PPA." });
    for (const allocation of line.allocations) {
      for (const field of ["proposedCentavos", "approvedCentavos", "obligatedCentavos", "disbursedCentavos", "actualExpenseCentavos", "liquidatedCentavos"] as const) {
        const amount = allocation[field];
        if (amount !== null && (!Number.isSafeInteger(amount) || amount < 0)) out.push({ severity: "error", path: `financialPlan.lines.${i}.allocations.${field}`, message: "Funding amounts must be non-negative integer centavos or null." });
      }
    }
  }
  const lineIds = new Set(sip.financialPlan.lines.map(line => line.id));
  for (const [i, activity] of sip.financialPlan.aipActivities.entries()) {
    if (!ppaIds.has(activity.ppaId)) out.push({ severity: "error", path: `financialPlan.aipActivities.${i}.ppaId`, message: "AIP activity must link to an existing planning PPA." });
    if (activity.financialPlanLineId && !lineIds.has(activity.financialPlanLineId)) out.push({ severity: "error", path: "financialPlan.aipActivities." + i + ".financialPlanLineId", message: "AIP activity references a missing financial plan line." });
    if (activity.financialPlanLineId) {
      const linkedLine = sip.financialPlan.lines.find(line => line.id === activity.financialPlanLineId);
      if (linkedLine && linkedLine.ppaId !== activity.ppaId) out.push({ severity: "error", path: "financialPlan.aipActivities." + i + ".financialPlanLineId", message: "AIP activity and linked Financial Plan line must reference the same PPA." });
    }
    activity.allocations.forEach((allocation, j) => validateFundingAllocation(allocation).forEach(message => out.push({ severity: "error", path: `financialPlan.aipActivities.${i}.allocations.${j}`, message })));
  }
  const ids = sip.financialPlan.aipActivities.map(a => a.id);
  if (new Set(ids).size !== ids.length) out.push({ severity: "error", path: "financialPlan.aipActivities", message: "Duplicate AIP activity IDs are not allowed." });
  if (sip.narrative) {
    const swotById = new Map(allSwotEntries.map(entry => [entry.id, entry]));
    const quadrantCategories = {
      SO: ["strength", "opportunity"], ST: ["strength", "threat"],
      WO: ["weakness", "opportunity"], WT: ["weakness", "threat"]
    } as const;
    const monitoringItemIds = new Set<string>();
    for (const [i, item] of sip.narrative.monitoringItems.entries()) {
      if (monitoringItemIds.has(item.id)) out.push({ severity: "error", path: `narrative.monitoringItems.${i}.id`, message: "Duplicate SMEA measure IDs are not allowed." });
      monitoringItemIds.add(item.id);
      if (!item.indicatorId.trim() || !item.measure.trim() || !item.reviewSchedule.trim() || !item.responsiblePerson.trim()) {
        out.push({ severity: "warning", path: `narrative.monitoringItems.${i}`, message: "SMEA measure should identify its indicator, measure, schedule, and responsible person." });
      }
      if (item.indicatorId.trim() && !findIndicator(sip.school.schoolLevel, item.indicatorId.trim())) {
        out.push({ severity: "warning", path: `narrative.monitoringItems.${i}.indicatorId`, message: "SMEA indicator ID is not in the current school-level QBEDP catalog; verify it against the approved stock-taking source." });
      }
      if (item.indicatorId.trim() && !sip.targets[item.indicatorId.trim()]) {
        out.push({ severity: "warning", path: `narrative.monitoringItems.${i}.indicatorId`, message: "Add this SMEA indicator to Targets & Baselines to keep monitoring linked to its baseline and annual targets." });
      }
    }
    const monitoringIds = new Set(sip.narrative.monitoringItems.map(item => item.id));
    const reviewIds = new Set<string>();
    for (const [i, review] of (sip.narrative.monitoringReviews ?? []).entries()) {
      if (reviewIds.has(review.id)) out.push({ severity: "error", path: `narrative.monitoringReviews.${i}.id`, message: "Duplicate monitoring review IDs are not allowed." });
      reviewIds.add(review.id);
      if (!monitoringIds.has(review.monitoringItemId)) out.push({ severity: "error", path: `narrative.monitoringReviews.${i}.monitoringItemId`, message: "Monitoring review references a measure that no longer exists." });
      if (!review.reviewDate || !/^\d{4}-\d{2}-\d{2}$/.test(review.reviewDate)) out.push({ severity: "warning", path: `narrative.monitoringReviews.${i}.reviewDate`, message: "Monitoring review should have a valid review date." });
      if (review.status === "completed" && !review.evidence.trim()) out.push({ severity: "warning", path: `narrative.monitoringReviews.${i}.evidence`, message: "Completed monitoring reviews should include evidence." });
      if (review.status === "needs-adjustment" && !review.correctiveAction.trim()) out.push({ severity: "warning", path: `narrative.monitoringReviews.${i}.correctiveAction`, message: "A review marked as needing adjustment should record the agreed corrective action." });
    }
    for (const [i, item] of sip.narrative.riskItems.entries()) {
      if (!item.risk.trim() || !item.mitigation.trim() || !item.owner.trim()) {
        out.push({ severity: "warning", path: `narrative.riskItems.${i}`, message: "Risk entry should include a risk statement, mitigation, and owner." });
      }
    }
    for (const [i, item] of sip.narrative.crossSWOTItems.entries()) {
      const allowed = quadrantCategories[item.quadrant];
      if (!item.strategy.trim() || !item.evidence.trim() || item.linkedEntryIds.length < 2) {
        out.push({ severity: "warning", path: `narrative.crossSWOTItems.${i}`, message: "Cross-SWOT strategy needs at least two linked SWOT entries, a strategy, and supporting rationale." });
      }
      for (const id of item.linkedEntryIds) {
        const entry = swotById.get(id);
        if (!entry) out.push({ severity: "error", path: `narrative.crossSWOTItems.${i}.linkedEntryIds`, message: `Linked SWOT entry ${id} does not exist.` });
        else if (!allowed.some(category => category === entry.category)) out.push({ severity: "error", path: `narrative.crossSWOTItems.${i}.linkedEntryIds`, message: `SWOT category ${entry.category} does not belong in the ${item.quadrant} quadrant.` });
      }
    }
  }
  return out;
}