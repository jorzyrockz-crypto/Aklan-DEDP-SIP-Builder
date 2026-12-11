import { useMemo, useState } from "react";
import type { SchoolSIP } from "../../domain/sip";
import { buildDocumentExportModel } from "../../domain/documentExport";
import { exportSipDocx } from "./exportWord";
import { exportSipWorkbook } from "./exportWorkbook";

export function DocumentStudio({ sip }: { sip: SchoolSIP }) {
  const [busy, setBusy] = useState<"word" | "excel" | null>(null);
  const model = useMemo(() => buildDocumentExportModel(sip), [sip]);
  async function download(kind: "word" | "excel") {
    setBusy(kind);
    try {
      const blob = kind === "word" ? await exportSipDocx(model) : await exportSipWorkbook(model);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = kind === "word" ? `${safeName(sip.school.name)}-SIP.docx` : `${safeName(sip.school.name)}-SIP.xlsx`;
      anchor.click();
      URL.revokeObjectURL(url);
    } finally { setBusy(null); }
  }
  return <section className="panel">
    <div className="section-head"><div><p className="eyebrow">DOCUMENT STUDIO</p><h2>Generate your SIP files</h2><p className="muted">Exports use saved values only. Missing funding and targets remain blank/NDA, not zero.</p></div></div>
    <div className="export-actions">
      <button disabled={busy !== null} onClick={() => void download("word")}>{busy === "word" ? "Preparing Word…" : "Download Word SIP"}</button>
      <button className="secondary" disabled={busy !== null} onClick={() => void download("excel")}>{busy === "excel" ? "Preparing Excel…" : "Download Excel SIP"}</button>
    </div>
    <div className="quality-summary"><strong>{model.missingOrFlaggedValues}</strong><span>values missing or needing verification</span></div>
    {model.issues.length > 0 && <ul className="issue-list">{model.issues.map((issue, i) => <li key={i} data-severity={issue.severity}>{issue.message}</li>)}</ul>}
    <p className="muted small">Generated {new Date(model.generatedAt).toLocaleString()} · {model.financialRows.length} financial lines · {model.aipRows.length} AIP activities</p>
  </section>;
}
function safeName(value: string): string { return value.trim().replace(/[^a-z0-9-_]+/gi, "-") || "School"; }