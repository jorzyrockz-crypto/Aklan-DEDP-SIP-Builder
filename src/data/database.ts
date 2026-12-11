import Dexie, { type Table } from "dexie";
import type { SchoolSIP } from "../domain/sip";

export interface SchoolIndexRecord { id: string; name: string; schoolId: string; district: string; schoolLevel: string; updatedAt: string; }
export interface AuditRecord { id?: number; schoolSIPId: string; action: string; entity: string; entityId?: string; timestamp: string; actor?: string; summary: string; }
interface AppMetaRecord { key: string; value: string; }
class AklanDatabase extends Dexie {
  schools!: Table<SchoolSIP, string>;
  schoolIndex!: Table<SchoolIndexRecord, string>;
  audit!: Table<AuditRecord, number>;
  appMeta!: Table<AppMetaRecord, string>;
  constructor() {
    super("AklanDEDP");
    this.version(1).stores({
      schools: "id, school.schoolId, school.district, updatedAt",
      schoolIndex: "id, schoolId, district, schoolLevel, updatedAt",
      audit: "++id, schoolSIPId, timestamp, action"
    });
    this.version(2).stores({
      schools: "id, school.schoolId, school.district, updatedAt",
      schoolIndex: "id, schoolId, district, schoolLevel, updatedAt",
      audit: "++id, schoolSIPId, timestamp, action",
      appMeta: "&key"
    }).upgrade(async tx => {
      await tx.table("appMeta").put({ key: "databaseSchemaVersion", value: "2" });
      const schools = await tx.table("schools").toArray() as SchoolSIP[];
      for (const sip of schools) {
        await tx.table("schoolIndex").put({
          id: sip.id, name: sip.school.name, schoolId: sip.school.schoolId,
          district: sip.school.district, schoolLevel: sip.school.schoolLevel, updatedAt: sip.updatedAt
        });
      }
    });
    this.version(3).stores({
      schools: "id, school.schoolId, school.district, updatedAt",
      schoolIndex: "id, schoolId, district, schoolLevel, updatedAt",
      audit: "++id, schoolSIPId, timestamp, action",
      appMeta: "&key"
    }).upgrade(async tx => {
      const schools = await tx.table("schools").toArray() as SchoolSIP[];
      for (const sip of schools) {
        const start = sip.school.planningStartYear;
        const end = Math.max(start, sip.school.planningEndYear);
        const count = Math.max(1, end - start + 1);
        sip.targets = Object.fromEntries(Object.entries(sip.targets ?? {}).map(([id, record]) => [
          id, { ...record, targets: Array.from({ length: count }, (_, index) => record.targets?.[index] ?? { value: null, status: "missing" as const, source: "none" as const }) }
        ]));
        sip.financialPlan = { ...sip.financialPlan, periodStart: start, periodEnd: end };
        await tx.table("schools").put(sip);
        await tx.table("schoolIndex").put({
          id: sip.id, name: sip.school.name, schoolId: sip.school.schoolId,
          district: sip.school.district, schoolLevel: sip.school.schoolLevel, updatedAt: sip.updatedAt
        });
      }
      await tx.table("appMeta").put({ key: "databaseSchemaVersion", value: "3" });
    });
  }
}
export const db = new AklanDatabase();
export async function saveSchool(sip: SchoolSIP, audit?: Omit<AuditRecord, "id" | "timestamp" | "schoolSIPId">): Promise<void> {
  await db.transaction("rw", db.schools, db.schoolIndex, db.audit, async () => {
    await db.schools.put(sip);
    await db.schoolIndex.put({
      id: sip.id, name: sip.school.name, schoolId: sip.school.schoolId,
      district: sip.school.district, schoolLevel: sip.school.schoolLevel, updatedAt: sip.updatedAt
    });
    if (audit) await db.audit.add({ ...audit, schoolSIPId: sip.id, timestamp: new Date().toISOString() });
  });
}
export async function loadSchool(id: string): Promise<SchoolSIP | undefined> { return db.schools.get(id); }
export async function listSchools(): Promise<SchoolIndexRecord[]> { return db.schoolIndex.orderBy("name").toArray(); }
export async function listAudit(id: string): Promise<AuditRecord[]> { return db.audit.where("schoolSIPId").equals(id).sortBy("timestamp"); }
export async function restoreSchools(records: SchoolSIP[], mode: "merge" | "replace"): Promise<{ imported: number; skipped: number }> {
  return db.transaction("rw", db.schools, db.schoolIndex, db.audit, async () => {
    const existing = await db.schools.toArray();
    const existingKeys = new Set(existing.map(s => [s.school.schoolId.trim().toLowerCase(), s.school.schoolYear.trim().toLowerCase()].join("::")));
    const existingIds = new Set(existing.map(s => s.id));
    if (mode === "replace") {
      await db.schools.clear();
      await db.schoolIndex.clear();
      await db.audit.clear();
      existingKeys.clear();
      existingIds.clear();
    }
    let imported = 0;
    let skipped = 0;
    for (const sip of records) {
      const key = [sip.school.schoolId.trim().toLowerCase(), sip.school.schoolYear.trim().toLowerCase()].join("::");
      if (existingIds.has(sip.id) || existingKeys.has(key)) { skipped++; continue; }
      await db.schools.put(sip);
      await db.schoolIndex.put({
        id: sip.id, name: sip.school.name, schoolId: sip.school.schoolId,
        district: sip.school.district, schoolLevel: sip.school.schoolLevel, updatedAt: sip.updatedAt
      });
      await db.audit.add({
        schoolSIPId: sip.id, action: "backup-restore", entity: "school-sip",
        timestamp: new Date().toISOString(), summary: "School record restored from a validated JSON backup."
      });
      existingIds.add(sip.id);
      existingKeys.add(key);
      imported++;
    }
    return { imported, skipped };
  });
}
