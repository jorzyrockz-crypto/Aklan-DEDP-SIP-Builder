import Dexie, { type Table } from "dexie";
import type { SchoolSIP } from "../domain/sip";

export interface SchoolIndexRecord { id: string; name: string; schoolId: string; district: string; schoolLevel: string; updatedAt: string; }
export interface AuditRecord { id?: number; schoolSIPId: string; action: string; entity: string; entityId?: string; timestamp: string; actor?: string; summary: string; }
class AklanDatabase extends Dexie {
  schools!: Table<SchoolSIP, string>;
  schoolIndex!: Table<SchoolIndexRecord, string>;
  audit!: Table<AuditRecord, number>;
  constructor() {
    super("AklanDEDP");
    this.version(1).stores({
      schools: "id, school.schoolId, school.district, updatedAt",
      schoolIndex: "id, schoolId, district, schoolLevel, updatedAt",
      audit: "++id, schoolSIPId, timestamp, action"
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