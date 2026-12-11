import rawDirectory from "../data/school-directory.json";

export interface SchoolDirectoryEntry {
  schoolId: string; name: string; district: string;
  sourceSchoolYear: string; verificationStatus: "needs-review" | "verified";
}
interface SchoolDirectoryDocument {
  metadata: { sourceRepository: string; sourceFile: string; blobSha: string; sourceSchoolYear: string; verificationStatus: string; importedAt: string };
  schools: SchoolDirectoryEntry[];
}
const directory = rawDirectory as SchoolDirectoryDocument;
export function listDirectorySchools(): SchoolDirectoryEntry[] { return directory.schools; }
export function getDirectoryMetadata(): SchoolDirectoryDocument["metadata"] { return directory.metadata; }
export function getDistricts(): string[] { return [...new Set(directory.schools.map(s => s.district))].sort((a,b) => a.localeCompare(b)); }
export function findSchoolById(schoolId: string): SchoolDirectoryEntry | undefined { return directory.schools.find(s => s.schoolId === schoolId.trim()); }
export function searchSchools(query: string, district = ""): SchoolDirectoryEntry[] {
  const q = query.trim().toLocaleLowerCase();
  return directory.schools.filter(s => (!district || s.district === district) &&
    (!q || s.schoolId.toLocaleLowerCase().includes(q) || s.name.toLocaleLowerCase().includes(q) || s.district.toLocaleLowerCase().includes(q)))
    .sort((a,b) => a.name.localeCompare(b.name));
}
export function validateSchoolDirectory(rows: SchoolDirectoryEntry[] = directory.schools): string[] {
  const errors: string[] = [], ids = rows.map(s => s.schoolId);
  if (new Set(ids).size !== ids.length) errors.push("Duplicate school IDs found.");
  if (rows.some(s => !s.schoolId.trim() || !s.name.trim() || !s.district.trim())) errors.push("School record has a missing required field.");
  return errors;
}
