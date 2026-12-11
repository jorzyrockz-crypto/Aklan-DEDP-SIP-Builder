import type { StockTakingReviewRecord } from "./sip";

type StockTakingValidationRecord = Pick<StockTakingReviewRecord, "indicatorId" | "action" | "reason"> &
  Partial<Pick<StockTakingReviewRecord, "applicability" | "applicabilityReason">>;

export function validateStockTakingReview(record: StockTakingValidationRecord, requiresApplicability = false): string[] {
  const issues: string[] = [];
  if (!record.indicatorId.trim()) issues.push("Select a QBEDP indicator.");
  if (!["stop", "continue", "modify", "not-applicable"].includes(record.action)) issues.push("Choose a valid stock-taking decision.");
  if (!record.reason.trim()) issues.push("Add the reason, justification, or modification.");
  if (requiresApplicability && !record.applicability) issues.push("Record whether this indicator applies to the school.");
  if (requiresApplicability && !record.applicabilityReason?.trim()) issues.push("Explain the school-level applicability decision.");
  if (record.applicability === "not-applicable" && record.action !== "not-applicable") {
    issues.push("A non-applicable indicator cannot receive a Stop, Continue, or Modify decision.");
  }
  if (record.action === "not-applicable" && record.applicability !== "not-applicable") {
    issues.push("Mark the indicator as not applicable before recording this decision.");
  }
  return issues;
}
