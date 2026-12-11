import type { StockTakingReviewRecord } from "./sip";

export function validateStockTakingReview(record: Pick<StockTakingReviewRecord, "indicatorId" | "action" | "reason">): string[] {
  const issues: string[] = [];
  if (!record.indicatorId.trim()) issues.push("Select a QBEDP indicator.");
  if (!["stop", "continue", "modify"].includes(record.action)) issues.push("Choose Stop, Continue, or Modify.");
  if (!record.reason.trim()) issues.push("Add the reason, justification, or modification.");
  return issues;
}
