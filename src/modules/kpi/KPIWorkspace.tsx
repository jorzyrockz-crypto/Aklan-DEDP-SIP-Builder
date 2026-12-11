import { useMemo, useState } from "react";
import { getIndicators, getOutcomeTitle } from "../../domain/indicatorCatalog";
import type { DataValue, SchoolSIP, TargetRecord } from "../../domain/sip";

const emptyValue = (): DataValue => ({ value: null, status: "missing", source: "none" });
export function KPIWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("all");
  const indicators = getIndicators(sip.school.schoolLevel);
  const filtered = useMemo(() => indicators.filter(item =>
    (outcome === "all" || item.outcome === Number(outcome)) &&
    (!query.trim() || [item.id, item.title, item.level ?? ""].some(value => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
  ), [indicators, outcome, query]);
  const selected = Object.keys(sip.targets).filter(id => sip.targets[id]?.source !== "NA").length;
  function addIndicator(id: string) {
    const existing = sip.targets[id];
    if (existing && existing.source !== "NA") return;
    const targetCount = Math.max(1, sip.school.planningEndYear - sip.school.planningStartYear + 1);
    const annualTargets = Array.from({ length: targetCount }, (_, index) => existing?.targets[index] ?? emptyValue());
    const target: TargetRecord = existing
      ? { ...existing, source: "SIP", targets: annualTargets, naReason: undefined }
      : { indicatorId: id, source: "SIP", baseline: emptyValue(), targets: annualTargets, remarks: "" };
    onChange({ ...sip, targets: { ...sip.targets, [id]: target } });
  }
  function setNotApplicable(id: string) {
    const existing = sip.targets[id];
    const target: TargetRecord = existing
      ? { ...existing, source: "NA", naReason: existing.naReason ?? "" }
      : { indicatorId: id, source: "NA", baseline: emptyValue(), targets: Array.from({ length: Math.max(1, sip.school.planningEndYear - sip.school.planningStartYear + 1) }, emptyValue), remarks: "", naReason: "" };
    onChange({ ...sip, targets: { ...sip.targets, [id]: target } });
  }
  return <section className="panel kpi-workspace">
    <div className="section-head"><div><p className="eyebrow">QBEDP INDICATOR LIBRARY</p><h2>Choose indicators for the school plan</h2>
      <p className="muted">Showing the original catalog for {sip.school.schoolLevel}. Descriptions remain specific to each school level.</p></div>
      <div className="kpi-count"><strong>{selected}</strong><span>selected</span></div>
    </div>
    <div className="kpi-filters">
      <input aria-label="Search indicators" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search indicator ID, title or level…"/>
      <select aria-label="Filter by outcome" value={outcome} onChange={e => setOutcome(e.target.value)}>
        <option value="all">All outcomes</option>{[1,2,3,4,5,6].map(n => <option key={n} value={String(n)}>Outcome {n}</option>)}
      </select>
    </div>
    <div className="kpi-results">
      {filtered.map(item => {
        const current = sip.targets[item.id];
        const isSelected = Boolean(current && current.source !== "NA");
        return <article className="kpi-item" key={item.id}>
          <div className="kpi-item-main"><div className="kpi-meta"><span>{item.id}</span><span>Outcome {item.outcome}</span>{item.level && <span>{item.level}</span>}</div>
            <h3>{item.title}</h3><p>{getOutcomeTitle(item.outcome)}</p></div>
          <div className="kpi-item-actions">
            <button type="button" disabled={isSelected} onClick={() => addIndicator(item.id)}>{isSelected ? "Added" : current?.source === "NA" ? "Restore to plan" : "Add to plan"}</button>
            <button type="button" className="text-button" onClick={() => setNotApplicable(item.id)}>{current?.source === "NA" ? "Marked N/A" : "Not applicable"}</button>
          </div>
          {current?.source === "NA" && <label className="na-reason">Reason this indicator is not applicable
            <input value={current.naReason ?? ""} onChange={e => onChange({...sip,targets:{...sip.targets,[item.id]:{...current,naReason:e.target.value}}})} placeholder="Explain why this indicator does not apply to the school"/>
          </label>}
        </article>;
      })}
      {filtered.length === 0 && <p className="muted">No indicators match your search.</p>}
    </div>
    <p className="muted small">Adding an indicator creates blank baseline and annual target fields. No values are prefilled or estimated. Marking an indicator N/A requires a reason before the plan can pass validation.</p>
  </section>;
}
