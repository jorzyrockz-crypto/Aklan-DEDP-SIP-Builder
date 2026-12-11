import { useEffect, useRef, useState } from "react";
import { createLocalBackup, restoreLocalBackup } from "../../data/backup";
import { parseBackup, type BackupEnvelope } from "../../domain/backup";
import { db, type AuditRecord } from "../../data/database";

type Inspection = { backup: BackupEnvelope; warnings: string[] } | { errors: string[] };

export function SettingsWorkspace() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [inspection, setInspection] = useState<Inspection | null>(null);
  const [mode, setMode] = useState<"skip-existing" | "replace-existing">("skip-existing");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [recentAudit, setRecentAudit] = useState<Array<AuditRecord & { schoolName: string }>>([]);
  useEffect(() => {
    void Promise.all([db.audit.orderBy("timestamp").reverse().limit(25).toArray(), db.schools.toArray()]).then(([events, schools]) => {
      const names = new Map(schools.map(school => [school.id, school.school.name]));
      setRecentAudit(events.map(event => ({ ...event, schoolName: names.get(event.schoolSIPId) ?? "Workspace" })));
    });
  }, [message]);

  async function downloadBackup() {
    setBusy(true); setMessage("");
    try {
      const backup = await createLocalBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `aklan-dedp-backup-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      setMessage(`Backup created with ${backup.schools.length} school record(s).`);
    } catch {
      setMessage("Backup could not be created. Your local data has not been changed.");
    } finally { setBusy(false); }
  }

  async function inspectFile(file?: File) {
    setMessage(""); setInspection(null);
    if (!file) return;
    try {
      const result = parseBackup(await file.text());
      setInspection(result.ok ? { backup: result.backup, warnings: result.warnings } : { errors: result.issues.map(issue => issue.message) });
    } catch {
      setInspection({ errors: ["The selected file could not be read."] });
    }
  }

  async function restore() {
    if (!inspection || !("backup" in inspection)) return;
    if (mode === "replace-existing" && !window.confirm("Replace matching school records with the selected backup? This cannot be undone from this screen.")) return;
    setBusy(true); setMessage("");
    try {
      const result = await restoreLocalBackup(inspection.backup, mode);
      setMessage(`Restore complete: ${result.imported} added, ${result.replaced} replaced, ${result.skipped} skipped, ${result.conflicts} school/year conflicts skipped.`);
      setInspection(null);
      if (inputRef.current) inputRef.current.value = "";
    } catch {
      setMessage("Restore failed. The database transaction was rolled back; existing records were not partially imported.");
    } finally { setBusy(false); }
  }

  return <section className="panel">
    <p className="eyebrow">LOCAL DATA & PORTABILITY</p>
    <h2>Backup and restore</h2>
    <p className="muted">Your SIP records are stored in this browser on this device. Export a backup regularly and keep a copy in a secure location. A backup is a versioned JSON file and does not require an internet connection.</p>
    <div className="settings-card">
      <h3>Export local records</h3>
      <p>Download all school SIP records currently saved in this browser.</p>
      <button type="button" disabled={busy} onClick={() => void downloadBackup()}>{busy ? "Working…" : "Download backup (.json)"}</button>
    </div>
    <div className="settings-card">
      <h3>Restore from backup</h3>
      <p>Choose a backup file to inspect it before importing. Existing records are skipped by default.</p>
      <input ref={inputRef} type="file" accept=".json,application/json" onChange={event => void inspectFile(event.target.files?.[0])}/>
      {inspection && "errors" in inspection && inspection.errors.map((error, index) => <p className="field-warning" key={index}>{error}</p>)}
      {inspection && "warnings" in inspection && inspection.warnings.map((warning, index) => <p className="muted" key={index}>{warning}</p>)}
      {inspection && "backup" in inspection && <div className="restore-preview">
        <strong>{inspection.backup.schools.length} school record(s) found</strong>
        <span>Exported: {inspection.backup.exportedAt ? new Date(inspection.backup.exportedAt).toLocaleString() : "Unknown"}</span>
        <label>When a school record already exists
          <select value={mode} onChange={event => setMode(event.target.value as typeof mode)}>
            <option value="skip-existing">Skip existing records (safer)</option>
            <option value="replace-existing">Replace existing records</option>
          </select>
        </label>
        <button type="button" disabled={busy || inspection.backup.schools.length === 0} onClick={() => void restore()}>{busy ? "Restoring…" : "Restore inspected backup"}</button>
      </div>}
    </div>
    {message && <p role="status" className="success-line">{message}</p>}
    <p className="muted small">Restore does not merge individual fields. A matching School ID and School Year is treated as a duplicate even if its internal record ID differs. Keep the original backup unchanged until you verify restored data.</p>
    <div className="settings-card">
      <h3>Recent data events</h3>
      <p className="muted small">This log currently records restore and replacement events. It is not a complete edit-by-edit revision history.</p>
      {recentAudit.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>School</th><th>Event</th><th>Details</th></tr></thead><tbody>
        {recentAudit.map(event => <tr key={event.id}><td>{new Date(event.timestamp).toLocaleString()}</td><td>{event.schoolName}</td><td>{event.action}</td><td>{event.summary}</td></tr>)}
      </tbody></table></div> : <p className="muted small">No logged data events yet.</p>}
    </div>
  </section>;
}
