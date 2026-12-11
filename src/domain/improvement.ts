export interface RootCauseDraft { statement: string; evidence: string; category: string; }

export function validateRootCause(cause: RootCauseDraft): string[] {
  const issues: string[] = [];
  if (!cause.statement.trim()) issues.push("Describe the contributing factor.");
  if (!cause.evidence.trim()) issues.push("Add evidence specific to this root cause.");
  if (!cause.category.trim()) issues.push("Choose a cause category.");
  return issues;
}

export function validateChallengeDraft(title: string, statement: string): string[] {
  const issues: string[] = [];
  if (!title.trim()) issues.push("Add a challenge title.");
  if (!statement.trim()) issues.push("Describe the challenge.");
  return issues;
}
