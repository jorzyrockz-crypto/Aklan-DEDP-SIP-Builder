import { db, type AuditRecord, type SchoolIndexRecord } from "./database";
import { createBackup, type SchoolBackup } from "../domain/backup";

export async function createLocalBackup(): Promise<SchoolBackup> {
  const schools = await db.schools.toArray();
  return createBackup(schools);
}

export async function restoreLocalBackup(
  backup: SchoolBackup,
  mode: "skip-existing" | "replace-existing" = "skip-existing"
): Promise<{ imported: number; skipped: number; replaced: number }> {
  let imported = 0;
  let skipped = 0;
  let replaced = 0;
  await db.transaction("rw", db.schools, db.schoolIndex, db.audit, async () => {
    for (const sip of backup.schools) {
      const existing = await db.schools.get(sip.id);
      if (existing && mode === "skip-existing") { skipped += 1; continue; }
      await db.schools.put(sip);
      const index: SchoolIndexRecord = {
        id: sip.id, name: sip.school.name, schoolId: sip.school.schoolId,
        district: sip.school.district, schoolLevel: sip.school.schoolLevel, updatedAt: sip.updatedAt
      };
      await db.schoolIndex.put(index);
      const audit: AuditRecord = {
        schoolSIPId: sip.id, action: existing ? "backup-replace" : "backup-restore",
        entity: "school-sip", entityId: sip.id, timestamp: new Date().toISOString(),
        summary: existing ? "School SIP replaced from imported backup." : "School SIP restored from imported backup."
      };
      await db.audit.add(audit);
      if (existing) replaced += 1; else imported += 1;
    }
  });
  return { imported, skipped, replaced };
}
