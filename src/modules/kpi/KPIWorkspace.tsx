import { useMemo, useState } from "react";
import { getIndicators, getOutcomeTitle } from "../../domain/indicatorCatalog";
import { getStockTakingIndicators, getStockTakingOutcomeTitle, isStockTakingIndicatorApplicableToLevel } from "../../domain/qbedpStocktaking";
import type { DataValue, SchoolSIP, TargetRecord } from "../../domain/sip";

const emptyValue = (): DataValue => ({ value: null, status: "missing", source: "none" });
export function KPIWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("all");
  const [catalogView, setCatalogView] = useState<"stock-taking" | "legacy">("stock-taking");
  const indicators = useMemo(() => catalogView === "stock-taking"
    ? getStockTakingIndicators().map(item => ({ ...item, level: item.scope }))
    : getIndicators(sip.school.schoolLevel).map(item => ({ ...item, scope: undefined, applicabilityNotes: undefined, sourceSheet: undefined })),
    [catalogView, sip.school.schoolLevel]);
  const filtered = useMemo(() => indicators.filter(item =>
    (outcome === "all" || item.outcome === Number(outcome)) &&
    (!query.trim() || [item.id, item.title, item.level ?? "", item.applicabilityNotes ?? ""].some(value => value.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())))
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
      <p className="muted">{catalogView === "stock-taking" ? "Using the user-provided DEDP-SIP-FINAL TEMPLATE workbook as the QBEDP stock-taking reference. Original indicator wording is retained." : `Showing the legacy imported catalog for ${sip.school.schoolLevel}; retained for comparison and backward compatibility.`}</p></div>
      <div className="kpi-count"><strong>{selected}</strong><span>selected</span></div>
    </div>
    <div className="kpi-filters">
      <div className="catalog-switch" role="group" aria-label="Indicator catalog source">
        <button type="button" aria-pressed={catalogView === "stock-taking"} onClick={() => { setCatalogView("stock-taking"); setOutcome("all"); }}>QBEDP stock-taking</button>
        <button type="button" aria-pressed={catalogView === "legacy"} onClick={() => { setCatalogView("legacy"); setOutcome("all"); }}>Legacy catalog</button>
      </div>
      <input aria-label="Search indicators" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search indicator ID, title or applicability…"/>
      <select aria-label="Filter by outcome" value={outcome} onChange={e => setOutcome(e.target.value)}>
        <option value="all">All outcomes</option>{[1,2,3,4,5,6].map(n => <option key={n} value={String(n)}>Outcome {n}</option>)}
      </select>
    </div>
    <div className="kpi-results">
      {filtered.map(item => {
        const current = sip.targets[item.id];
        const isSelected = Boolean(current && current.source !== "NA");
        const stockItem = catalogView === "stock-taking" ? getStockTakingIndicators().find(entry => entry.id === item.id) : undefined;
        const schoolApplicable = stockItem ? isStockTakingIndicatorApplicableToLevel(stockItem, sip.school.schoolLevel) : true;
        const divisionMeasure = stockItem?.scope === "division" || stockItem?.scope === "regional";
        return <article className="kpi-item" key={item.id}>
          <div className="kpi-item-main"><div className="kpi-meta"><span>{item.id}</span><span>Outcome {item.outcome}</span>{item.level && <span>{item.level}</span>}</div>
            <h3>{item.title}</h3><p>{catalogView === "stock-taking" ? getStockTakingOutcomeTitle(item.outcome) : getOutcomeTitle(item.outcome)}</p>
            {stockItem && <p className="muted small"><strong>Applicability:</strong> {stockItem.applicabilityNotes} <span>Source: {stockItem.sourceSheet}, row {stockItem.sourceRow}</span></p>}\n            {stockItem?.components && <p className="muted small"><strong>Workbook components:</strong> {stockItem.components.join(" • ")}</p>}
            {stockItem && !schoolApplicable && <p className="muted small">This item is not automatically included in a {sip.school.schoolLevel} school plan. Confirm the school’s actual offerings and reporting authority before use.</p>}
          </div>
          <div className="kpi-item-actions">
            <button type="button" disabled={isSelected || divisionMeasure} onClick={() => addIndicator(item.id)}>{divisionMeasure ? "Division / regional measure" : isSelected ? "Added" : current?.source === "NA" ? "Restore to plan" : "Add to plan"}</button>
            {!divisionMeasure && <button type="button" className="text-button" onClick={() => setNotApplicable(item.id)}>{current?.source === "NA" ? "Marked N/A" : "Not applicable"}</button>}
          </div>
          {current?.source === "NA" && <label className="na-reason">Reason this indicator is not applicable
            <input value={current.naReason ?? ""} onChange={e => onChange({...sip,targets:{...sip.targets,[item.id]:{...current,naReason:e.target.value}}})} placeholder="Explain why this indicator does not apply to the school"/>
          </label>}
        </article>;
      })}
      {filtered.length === 0 && <p className="muted">No indicators match your search.</p>}
    </div>
    <p className="muted small">Adding an indicator creates blank baseline and annual target fields. No values are prefilled or estimated. Conditional items require a school-level applicability decision. Division and Regional Office measures are shown for reference but cannot be added as school targets. Marking an indicator N/A requires a reason before the plan can pass validation.</p>
  </section>;
}
