import type { PlanningPPA } from "./sip";

export function validatePPAOutput(output: Pick<PlanningPPA["outputs"][number], "description" | "measure" | "target" | "verificationSource">): string[] {
  const issues: string[] = [];
  if (!output.description.trim()) issues.push("Describe the expected output.");
  if (!output.measure.trim()) issues.push("Specify how the output will be measured.");
  if (!output.target.trim()) issues.push("Enter a target or mark it as to be determined.");
  if (!output.verificationSource.trim()) issues.push("Identify the means or source of verification.");
  return issues;
}

export function validatePlanningPPA(ppa: PlanningPPA): string[] {
  const issues: string[] = [];
  if (!ppa.name.trim()) issues.push("Enter a PPA name.");
  if (!ppa.description.trim()) issues.push("Describe the proposed PPA.");
  if (!Number.isInteger(ppa.outcome) || ppa.outcome < 1) issues.push("Select a QBEDP outcome.");
  if (!ppa.leadPerson.trim()) issues.push("Identify a lead person or position.");
  if (!ppa.beneficiaries.trim()) issues.push("Identify the intended beneficiaries.");
  if (!ppa.startDate || !ppa.endDate) issues.push("Enter both start and end dates.");
  else if (ppa.endDate < ppa.startDate) issues.push("End date cannot be earlier than start date.");
  if (ppa.outputs.length === 0) issues.push("Add at least one expected output.");
  ppa.outputs.forEach((output, index) => validatePPAOutput(output).forEach(issue => issues.push(`Output ${index + 1}: ${issue}`)));
  return issues;
}
