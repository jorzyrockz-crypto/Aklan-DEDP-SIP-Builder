import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import type { SchoolSIP } from "../../domain/sip";
import { buildDocumentExportModel } from "../../domain/documentExport";
import { patchMasterTemplate } from "./ooxmlTemplatePatcher";
import { appendSchoolDataToMaster } from "./appendSchoolDataToMaster";

type MasterState = { bytes: ArrayBuffer } | null;

export function DocumentStudio({ sip }: { sip: SchoolSIP }) {
  const [busy, setBusy] = useState<"word" | "excel" | "master" | null>(null);
  const [master, setMaster] = useState<MasterState>(null);
  const [masterMessage, setMasterMessage] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const model = useMemo(() => buildDocumentExportModel(sip), [sip]);

  async function chooseMaster(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setMaster(null);
    setMasterMessage("Checking the workbook structure…");
    try {
      if (!file.name.toLowerCase().endsWith(".xlsx")) throw new Error("Choose the official .xlsx master workbook.");
      const bytes = await file.arrayBuffer();
      // An empty patch validates the 13-sheet / 13-drawing structure without
      // touching Division reference data or any pre-populated template cells.
      const checked = patchMasterTemplate(bytes, {});
      setMaster({ bytes });
      setMasterMessage(`Verified: 13 worksheets and ${checked.drawingPartCount} DrawingML parts. No template cells were changed.`);
    } catch (error) {
      setMaster(null);
      setMasterMessage(error instanceof Error ? error.message : "The workbook could not be validated.");
    } finally {
      event.target.value = "";
    }
  }

  async function download(kind: "word" | "excel" | "master") {
    setBusy(kind);
    try {
      let blob: Blob;
      let filename: string;
      if (kind === "word") {
        blob = await (await import("./exportWord")).exportSipDocx(model);
        filename = `${safeName(sip.school.name)}-SIP.docx`;
      } else if (kind === "excel") {
        blob = await (await import("./exportWorkbook")).exportSipWorkbook(model);
        filename = `${safeName(sip.school.name)}-SIP.xlsx`;
      } else {
        if (!master) throw new Error("Upload and verify the official master template first.");
        const result = appendSchoolDataToMaster(master.bytes, model);
        const output = result.bytes.buffer.slice(result.bytes.byteOffset, result.bytes.byteOffset + result.bytes.byteLength) as ArrayBuffer;
        blob = new Blob([output], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
        filename = `${safeName(sip.school.name)}-DEDP-SIP-Master-with-School-Data.xlsx`;
        setMasterMessage(`Appended ${result.appendedRows} school-data records in "${result.worksheetName}". All 13 original worksheets and ${result.preservedDrawingParts} drawing parts were retained.`);
      }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setMasterMessage(error instanceof Error ? error.message : "The export could not be prepared. Please try again.");
    } finally { setBusy(null); }
  }

  return <section className="panel">
    <div className="section-head"><div><p className="eyebrow">DOCUMENT STUDIO</p><h2>Generate your SIP files</h2><p className="muted">Exports use saved values only. Missing funding and targets remain blank/NDA, not zero.</p></div></div>
    <div className="export-actions">
      <button disabled={busy !== null} onClick={() => void download("word")}>{busy === "word" ? "Preparing Word…" : "Download Word SIP"}</button>
      <button className="secondary" disabled={busy !== null} onClick={() => void download("excel")}>{busy === "excel" ? "Preparing Excel…" : "Download Excel SIP"}</button>
    </div>
    <div className="master-template-box">
      <h3>Official DEDP-SIP Excel master template</h3>
      <p className="muted">Upload the Division-issued workbook. The app checks its worksheet order and DrawingML parts then adds a separate school-data appendix without changing the original template worksheets.</p>
      <input ref={inputRef} type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={chooseMaster} aria-label="Upload official DEDP SIP master template" />
      {masterMessage && <p className={master ? "success-line small" : "issue-line small"} role="status">{masterMessage}</p>}
      {master && <button className="secondary" disabled={busy !== null} onClick={() => void download("master")}>{busy === "master" ? "Preparing master…" : "Download master + school data appendix"}</button>}
      <p className="muted small">School-specific information is placed in a clearly labelled appendix worksheet. The 13 official worksheets, pre-filled Division references, formulas, and drawings are not used as unverified write targets. This appendix supplements the official workbook; it does not replace the Division required cell-by-cell forms.</p>
    </div>
    <div className="quality-summary"><strong>{model.missingOrFlaggedValues}</strong><span>values missing or needing verification</span></div>
    {model.issues.length > 0 && <ul className="issue-list">{model.issues.map((issue, i) => <li key={i} data-severity={issue.severity}>{issue.message}</li>)}</ul>}
    <p className="muted small">Generated {new Date(model.generatedAt).toLocaleString()} · {model.financialRows.length} financial lines · {model.aipRows.length} AIP activities</p>
  </section>;
}
function safeName(value: string): string { return value.trim().replace(/[^a-z0-9-_]+/gi, "-") || "School"; }
