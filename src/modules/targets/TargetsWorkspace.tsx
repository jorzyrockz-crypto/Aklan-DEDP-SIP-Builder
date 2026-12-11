import { useMemo, useState } from "react";
import { findIndicator } from "../../domain/indicatorCatalog";
import { isMissing } from "../../domain/validation";
import { getIndicators } from "../../domain/indicatorCatalog";
import type { DataSource, DataStatus, DataValue, SchoolSIP, TargetRecord } from "../../domain/sip";

const statusOptions: DataStatus[] = ["missing", "unverified", "verified", "estimated"];
const sourceOptions: DataSource[] = ["none", "school-record", "official-report", "previous-sip", "manual-entry", "system-estimate"];
function updateValue(value: DataValue, patch: Partial<DataValue>): DataValue {
  const next = { ...value, ...patch };
  if (patch.status === "missing") { next.value = null; next.source = "none"; }
  if (next.value === null || (typeof next.value === "string" && next.value.trim() === "")) {
    next.value = null; next.status = "missing"; if (next.source === "manual-entry") next.source = "none";
  } else if (patch.value !== undefined && next.status === "missing") {
    next.status = "unverified"; if (next.source === "none") next.source = "manual-entry";
  }
  if (next.source === "system-estimate" && next.status === "verified") next.status = "estimated";
  return next;
}
function DataValueEditor({ label, value, onChange }: { label: string; value: DataValue; onChange: (next: DataValue) => void }) {
  return <div className="data-value-editor">
    <div className="data-value-title"><strong>{label}</strong><span data-status={value.status}>{value.status}</span></div>
    <label>Value<input value={value.value === null ? "" : String(value.value)} onChange={e => onChange(updateValue(value,{value:e.target.value}))} placeholder="Enter value or leave blank"/></label>
    <div className="data-value-meta">
      <label>Status<select value={value.status} onChange={e => onChange(updateValue(value,{status:e.target.value as DataStatus}))}>{statusOptions.map(s => <option key={s} value={s}>{s}</option>)}</select></label>
      <label>Source<select value={value.source} onChange={e => onChange(updateValue(value,{source:e.target.value as DataSource}))}>{sourceOptions.map(s => <option key={s} value={s}>{s.replaceAll("-"," ")}</option>)}</select></label>
    </div>
    <label>Evidence / reference<input value={value.evidence ?? ""} onChange={e => onChange({...value,evidence:e.target.value})} placeholder="Document title, report, page, or record reference"/></label>
    {value.status === "estimated" && <p className="field-warning">Estimated value — it must be verified before official use.</p>}
    {value.status === "unverified" && <p className="field-warning">Unverified value — check against the source record.</p>}
  </div>;
}
export function TargetsWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [query,setQuery] = useState("");
  const years = Array.from({ length: Math.max(1, sip.school.planningEndYear - sip.school.planningStartYear + 1) }, (_, offset) => sip.school.planningStartYear + offset);
  const records = Object.values(sip.targets).filter(t => t.source !== "NA");
  const metrics = useMemo(() => {
    const values = records.flatMap(r => [r.baseline, ...years.map((_, index) => r.targets[index] ?? { value: null, status: "missing" as const, source: "none" as const })]);
    return { complete: values.filter(v => !isMissing(v) && v.status === "verified").length,
      missing: values.filter(isMissing).length, flagged: values.filter(v => !isMissing(v) && v.status !== "verified").length, total: values.length };
  }, [records]);
  const visible = Object.values(sip.targets).filter(t => {
    const indicator = findIndicator(sip.school.schoolLevel,t.indicatorId);
    const text = `${t.indicatorId} ${indicator?.title ?? ""}`.toLocaleLowerCase();
    return text.includes(query.trim().toLocaleLowerCase());
  }).sort((a,b) => a.indicatorId.localeCompare(b.indicatorId));
  function updateRecord(record: TargetRecord) {
    onChange({...sip,targets:{...sip.targets,[record.indicatorId]:record}});
  }
  return <section className="panel targets-workspace">
    <div className="section-head"><div><p className="eyebrow">BASELINES & ANNUAL TARGETS</p><h2>Set the measurable commitments</h2>
      <p className="muted">Planning years {years.join(" · ")}. Record the source and evidence for every value.</p></div></div>
    <div className="target-summary">
      <div><strong>{records.length}</strong><span>applicable indicators</span></div>
      <div><strong>{metrics.complete}/{metrics.total}</strong><span>verified values</span></div>
      <div><strong>{metrics.missing}</strong><span>missing values</span></div>
      <div><strong>{metrics.flagged}</strong><span>unverified / estimated</span></div>
    </div>
    <input className="target-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find selected indicator by ID or title…"/>
    {visible.map(record => {
      const indicator=findIndicator(sip.school.schoolLevel,record.indicatorId);
      const changeSource=(source: TargetRecord["source"])=>updateRecord({...record,source,naReason:source==="NA"?(record.naReason??""):""});
      return <article className="target-card" key={record.indicatorId}>
        <div className="target-card-head"><div><span className="target-id">{record.indicatorId}</span><h3>{indicator?.title ?? "Custom / unavailable catalog indicator"}</h3></div>
          <label>Applicability<select value={record.source} onChange={e=>changeSource(e.target.value as TargetRecord["source"])}><option value="SIP">From SIP</option><option value="NEW">New indicator</option><option value="NA">Not applicable</option></select></label>
        </div>
        {record.source === "NA" ? <label className="na-reason">Reason for not applicable<input value={record.naReason ?? ""} onChange={e=>updateRecord({...record,naReason:e.target.value})} placeholder="Explain why this indicator does not apply"/></label> :
          <div className="target-value-grid">
            <DataValueEditor label="Baseline" value={record.baseline} onChange={v=>updateRecord({...record,baseline:v})}/>
            {years.map((year,index)=><DataValueEditor key={year} label={String(year)+" target"} value={record.targets[index] ?? { value: null, status: "missing", source: "none" }} onChange={v=>{
              const next=years.map((_,i)=>record.targets[i] ?? { value: null, status: "missing" as const, source: "none" as const });next[index]=v;updateRecord({...record,targets:next});
            }}/>)}
          </div>}
        <label className="target-remarks">Remarks<input value={record.remarks} onChange={e=>updateRecord({...record,remarks:e.target.value})} placeholder="Clarification, assumptions, or notes"/></label>
      </article>;
    })}
    {visible.length===0 && <p className="muted">No selected indicators match your search. Add indicators first in the QBEDP Indicators page.</p>}
    <p className="muted small">A blank field is not zero. Zero is retained as a valid entered value. Estimated and unverified values remain visibly flagged in validation and exports.</p>
  </section>;
}
