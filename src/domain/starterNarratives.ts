import rawStarters from "../data/starter-narratives.json";

export type StarterStrategy = [action: string, intervention: string, reason: string];
export type StarterNarrative = [
  role: string,
  strategies: StarterStrategy[],
  contextPrompts: [strength: string, weakness: string, opportunity: string, threat: string],
  challenge: string,
  weaknessPrompts: string[],
  directions: [direction: string, intervention: string, role: string][]
];
interface StarterDocument {
  metadata: { sourceRepository: string; sourceFile: string; blobSha: string; importedAt: string; note: string };
  aliases: Record<string, string>;
  entries: Record<string, StarterNarrative>;
}
const source = rawStarters as unknown as StarterDocument;
export function getStarterNarrative(indicatorId: string): StarterNarrative | undefined {
  return source.entries[indicatorId] ?? source.entries[source.aliases[indicatorId]];
}
export function getStarterNarrativeIds(): string[] { return Object.keys(source.entries).sort(); }
export function getStarterAliases(): Record<string, string> { return source.aliases; }
export function getStarterMetadata(): StarterDocument["metadata"] { return source.metadata; }
export function validateStarterNarratives(): string[] {
  const errors: string[] = [];
  for (const [id, item] of Object.entries(source.entries)) {
    if (item.length !== 6) errors.push(`${id}: expected six starter fields`);
    if (!Array.isArray(item[1]) || !Array.isArray(item[2]) || item[2].length !== 4 || !Array.isArray(item[4]) || !Array.isArray(item[5])) errors.push(`${id}: malformed starter narrative structure`);
  }
  for (const [alias, target] of Object.entries(source.aliases)) if (!source.entries[target]) errors.push(`${alias}: alias target ${target} does not exist`);
  return errors;
}
