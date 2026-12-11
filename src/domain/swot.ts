import type { SWOTEntry } from "./sip";

export function validateSWOTEntry(entry: Pick<SWOTEntry, "title" | "description" | "evidence">): string[] {
  const issues: string[] = [];
  if (!entry.title.trim()) issues.push("Add a short title.");
  if (!entry.description.trim()) issues.push("Describe the situation.");
  if (!entry.evidence.trim()) issues.push("Add an evidence or source reference.");
  return issues;
}

export function countSWOTByCategory(entries: SWOTEntry[]) {
  return {
    strength: entries.filter(item => item.category === "strength").length,
    weakness: entries.filter(item => item.category === "weakness").length,
    opportunity: entries.filter(item => item.category === "opportunity").length,
    threat: entries.filter(item => item.category === "threat").length
  };
}
