import { useState } from "react";
import type { AIPActivity, AnnualPhysicalTarget, FinancialPlanLine, FundingAllocation, FundingSource, SchoolSIP } from "../../domain/sip";
import { findIndicator } from "../../domain/indicatorCatalog";
import { centavosToPHP, phpToCentavos, sumKnown, validateFundingAllocation } from "../../domain/finance";

const uid = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const sources: FundingSource[] = ["MOOE", "SEF", "LGU", "DONATIONS", "PARTNERSHIP", "OTHER"];
const stages = [
  ["proposedCentavos", "Proposed"], ["approvedCentavos", "Approved"], ["obligatedCentavos", "Obligated"],
  ["disbursedCentavos", "Disbursed"], ["actualExpenseCentavos", "Actual expense"], ["liquidatedCentavos", "Liquidated"]
] as const;
const yearsFor = (start: number, end: number) => Array.from({ length: Math.max(1, Math.min(10, end - start + 1)) }, (_, i) => start + i);
const blankAllocation = (year: number, source: FundingSource): FundingAllocation => ({
  id: uid("fund"), fiscalYear: year, source, proposedCentavos: null, approvedCentavos: null,
  obligatedCentavos: null, disbursedCentavos: null, actualExpenseCentavos: null, liquidatedCentavos: null
});
const blankPhysical = (year: number): AnnualPhysicalTarget => ({ fiscalYear: year, value: null, unit: "", status: "missing" });
const blankLine = (ppaId: string, years: number[]): FinancialPlanLine => ({
  id: uid("line"), ppaId, indicatorId: "", objective: "", strategy: "", expectedOutput: "", performanceIndicator: "",
  physicalTargets: years.map(blankPhysical), allocations: []
});
const blankActivity = (ppaId: string, year: number, line?: FinancialPlanLine): AIPActivity => ({
  id: uid("aip"), fiscalYear: year, ppaId, financialPlanLineId: line?.id, output: line?.expectedOutput ?? "",
  activity: "", physicalTarget: "", allocations: [], responsiblePerson: "", meansOfVerification: ""
});
const peso = (cents: number | null) => cents === null ? "Incomplete / not entered" : (cents / 100).toLocaleString("en-PH", { style: "currency", currency: "PHP" });

export function FinanceWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [tab, setTab] = useState<"plan" | "aip">("plan");
  const [lineId, setLineId] = useState<string | null>(sip.financialPlan.lines[0]?.id ?? null);
  const [activityId, setActivityId] = useState<string | null>(sip.financialPlan.aipActivities[0]?.id ?? null);
  const [source, setSource] = useState<FundingSource>("MOOE");
  const plan = sip.financialPlan, ppas = sip.planningPPAs, years = yearsFor(plan.periodStart, plan.periodEnd);
  const line = plan.lines.find(item => item.id === lineId) ?? null;
  const activity = plan.aipActivities.find(item => item.id === activityId) ?? null;
  const ppaTitle = (id: string) => ppas.find(p => p.id === id)?.name || "PPA not found";
  const commit = (lines: FinancialPlanLine[], aipActivities = plan.aipActivities) =>
    onChange({ ...sip, financialPlan: { ...plan, lines, aipActivities } });
  const updateLine = (next: FinancialPlanLine) => commit(plan.lines.map(item => item.id === next.id ? next : item));
  const updateActivity = (next: AIPActivity) => commit(plan.lines, plan.aipActivities.map(item => item.id === next.id ? next : item));
  const addLine = () => { if (!ppas.length) return; const next = blankLine(ppas[0].id, years); commit([...plan.lines, next]); setLineId(next.id); };
  const addActivity = () => { if (!ppas.length) return; const linkedLine = plan.lines[0]; const next = blankActivity(linkedLine?.ppaId ?? ppas[0].id, years[0], linkedLine); commit(plan.lines, [...plan.aipActivities, next]); setActivityId(next.id); };
  const addFunding = (owner: "line" | "activity", year: number) => {
    if (owner === "line" && line) updateLine({ ...line, allocations: [...line.allocations, blankAllocation(year, source)] });
    if (owner === "activity" && activity) updateActivity({ ...activity, allocations: [...activity.allocations, blankAllocation(year, source)] });
  };
  const proposed = sumKnown(plan.lines.flatMap(item => item.allocations).map(a => a.proposedCentavos));
  const approved = sumKnown(plan.lines.flatMap(item => item.allocations).map(a => a.approvedCentavos));
  return <section className="panel finance-workspace">
    <div className="section-head"><div><p className="eyebrow">RESOURCE PLANNING</p><h2>Financial Plan & AIP</h2><p className="muted">Match the workbook's Financial Plan columns: strategy and objectives / PPAs, expected end outputs, performance indicators, annual physical targets, and annual financial targets. Unknown values stay blank; zero is a valid value.</p></div><div className="kpi-count"><strong>{plan.lines.length + plan.aipActivities.length}</strong><span>records</span></div></div>
    <div className="finance-summary"><div><span>Proposed budget (financial plan)</span><strong>{peso(proposed)}</strong></div><div><span>Approved budget (financial plan)</span><strong>{peso(approved)}</strong></div><div><span>Financial plan lines</span><strong>{plan.lines.length}</strong></div><div><span>AIP activities</span><strong>{plan.aipActivities.length}</strong></div></div>
    <div className="finance-period"><label>Period start<input type="number" value={plan.periodStart} onChange={e => { const v = Number(e.target.value); if (Number.isInteger(v)) onChange({ ...sip, financialPlan: { ...plan, periodStart: v, periodEnd: Math.max(v, plan.periodEnd) } }); }}/></label><label>Period end<input type="number" value={plan.periodEnd} onChange={e => { const v = Number(e.target.value); if (Number.isInteger(v)) onChange({ ...sip, financialPlan: { ...plan, periodEnd: Math.max(plan.periodStart, v) } }); }}/></label><span className="muted small">Currency: Philippine peso. Stored as integer centavos.</span></div>
    <div className="finance-tabs"><button type="button" className={tab === "plan" ? "active" : ""} onClick={() => setTab("plan")}>Financial Plan</button><button type="button" className={tab === "aip" ? "active" : ""} onClick={() => setTab("aip")}>Annual Implementation Plan</button></div>
    {tab === "plan" ? <div className="finance-layout">
      <aside className="finance-list"><div className="finance-list-head"><strong>Financial plan lines</strong><button type="button" disabled={!ppas.length} onClick={addLine}>+ Add line</button></div>{plan.lines.map(item => <button type="button" key={item.id} className={lineId === item.id ? "active" : ""} onClick={() => setLineId(item.id)}><strong>{item.objective || "Untitled objective"}</strong><small>{ppaTitle(item.ppaId)}</small></button>)}{!plan.lines.length && <p className="muted small">No financial plan lines yet.</p>}</aside>
      <div className="finance-editor">{!line ? <div className="swot-empty"><strong>Create a financial plan line</strong><p>Start by linking it to an existing PPA.</p></div> : <>
        <div className="finance-editor-head"><div><p className="eyebrow">FINANCIAL PLAN LINE</p><h3>{line.objective || "New line"}</h3></div><button type="button" className="danger-button" onClick={() => { commit(plan.lines.filter(x => x.id !== line.id)); setLineId(plan.lines.find(x => x.id !== line.id)?.id ?? null); }}>Delete line</button></div>
        <div className="finance-fields">
          <label>Linked PPA<select value={line.ppaId} onChange={e => updateLine({ ...line, ppaId: e.target.value, indicatorId: ppas.find(p => p.id === e.target.value)?.linkedIndicatorIds[0] ?? "" })}>{ppas.map(p => <option key={p.id} value={p.id}>{p.code ? p.code + " — " : ""}{p.name || "Untitled PPA"}</option>)}</select></label>
          <label>QBEDP indicator<select value={line.indicatorId} onChange={e => updateLine({ ...line, indicatorId: e.target.value })}><option value="">Not linked</option>{(ppas.find(p => p.id === line.ppaId)?.linkedIndicatorIds ?? []).map(id => <option key={id} value={id}>{id} — {findIndicator(sip.school.schoolLevel, id)?.title ?? "Indicator"}</option>)}</select></label>
          <label className="wide">Strategy<textarea value={line.strategy ?? ""} onChange={e => updateLine({ ...line, strategy: e.target.value })} placeholder="Strategy aligned with the QBEDP outcome and identified challenges"/></label>
          <label className="wide">Objectives and PPAs / interventions<textarea value={line.objective} onChange={e => updateLine({ ...line, objective: e.target.value })} placeholder="Objectives and the PPAs / interventions that will deliver the strategy"/></label>
          <label>Expected output<input value={line.expectedOutput} onChange={e => updateLine({ ...line, expectedOutput: e.target.value })} placeholder="Expected deliverable"/></label>
          <label>Performance indicator<input value={line.performanceIndicator} onChange={e => updateLine({ ...line, performanceIndicator: e.target.value })} placeholder="How will success be measured?"/></label>
        </div>
        <div className="finance-subhead"><div><h4>Annual physical targets</h4><p className="muted small">Leave unknown target values blank. Zero is not used as a placeholder.</p></div></div>
        <div className="finance-target-grid">{years.map(year => { const target = line.physicalTargets.find(t => t.fiscalYear === year) ?? blankPhysical(year); return <div className="finance-target" key={year}><strong>{year}</strong><label>Target<input type="number" min="0" value={target.value ?? ""} onChange={e => { const raw=e.target.value, next={...target,value:raw===""?null:Number(raw),status:raw===""?"missing" as const:target.status==="missing"?"unverified" as const:target.status}; updateLine({...line,physicalTargets:line.physicalTargets.some(t=>t.fiscalYear===year)?line.physicalTargets.map(t=>t.fiscalYear===year?next:t):[...line.physicalTargets,next]}); }}/></label><label>Unit<input value={target.unit} onChange={e => { const next={...target,unit:e.target.value}; updateLine({...line,physicalTargets:line.physicalTargets.some(t=>t.fiscalYear===year)?line.physicalTargets.map(t=>t.fiscalYear===year?next:t):[...line.physicalTargets,next]}); }} placeholder="learners, kits, sessions"/></label></div>; })}</div>
        <FundingSection rows={line.allocations} source={source} setSource={setSource} years={years} onAdd={year => addFunding("line", year)} onChange={rows => updateLine({...line,allocations:rows})}/>
      </>}</div>
    </div> : <div className="finance-layout">
      <aside className="finance-list"><div className="finance-list-head"><strong>AIP activities</strong><button type="button" disabled={!ppas.length} onClick={addActivity}>+ Add activity</button></div>{plan.aipActivities.map(item => <button type="button" key={item.id} className={activityId === item.id ? "active" : ""} onClick={() => setActivityId(item.id)}><strong>{item.activity || "Untitled activity"}</strong><small>{item.fiscalYear} · {ppaTitle(item.ppaId)}</small></button>)}{!plan.aipActivities.length && <p className="muted small">No AIP activities yet.</p>}</aside>
      <div className="finance-editor">{!activity ? <div className="swot-empty"><strong>Create an AIP activity</strong><p>Choose a PPA and fiscal year to begin.</p></div> : <>
        <div className="finance-editor-head"><div><p className="eyebrow">ANNUAL IMPLEMENTATION ACTIVITY</p><h3>{activity.activity || "New activity"}</h3></div><button type="button" className="danger-button" onClick={() => { commit(plan.lines,plan.aipActivities.filter(x=>x.id!==activity.id)); setActivityId(plan.aipActivities.find(x=>x.id!==activity.id)?.id??null); }}>Delete activity</button></div>
        <div className="finance-fields">
          <label>Linked PPA<select value={activity.ppaId} onChange={e=>updateActivity({...activity,ppaId:e.target.value,financialPlanLineId:undefined})}>{ppas.map(p=><option key={p.id} value={p.id}>{p.code ? p.code+" — ":""}{p.name||"Untitled PPA"}</option>)}</select></label>
          <label>Fiscal year<select value={activity.fiscalYear} onChange={e=>updateActivity({...activity,fiscalYear:Number(e.target.value)})}>{years.map(y=><option key={y}>{y}</option>)}</select></label>
          <label>Financial plan line<select value={activity.financialPlanLineId??""} onChange={e=>{const selected=plan.lines.find(x=>x.id===e.target.value);updateActivity({...activity,financialPlanLineId:selected?.id,ppaId:selected?.ppaId??activity.ppaId,output:selected?.expectedOutput??activity.output});}}><option value="">No linked line</option>{plan.lines.map(x=><option key={x.id} value={x.id}>{x.objective||x.expectedOutput||"Untitled line"}</option>)}</select></label>
          <label>Expected output<input value={activity.output} onChange={e=>updateActivity({...activity,output:e.target.value})}/></label>
          <label className="wide">Activity / implementation step<textarea value={activity.activity} onChange={e=>updateActivity({...activity,activity:e.target.value})} placeholder="Describe the activity"/></label>
          <label>Physical target<input value={activity.physicalTarget} onChange={e=>updateActivity({...activity,physicalTarget:e.target.value})} placeholder="Quantity and unit"/></label>
          <label>Responsible person<input value={activity.responsiblePerson} onChange={e=>updateActivity({...activity,responsiblePerson:e.target.value})} placeholder="Person or position"/></label>
          <label className="wide">Means of verification<textarea value={activity.meansOfVerification} onChange={e=>updateActivity({...activity,meansOfVerification:e.target.value})} placeholder="Records used to verify implementation"/></label>
          <label className="wide">Remarks<textarea value={activity.remarks??""} onChange={e=>updateActivity({...activity,remarks:e.target.value})}/></label>
        </div>
        <FundingSection rows={activity.allocations} source={source} setSource={setSource} years={[activity.fiscalYear]} onAdd={year => addFunding("activity", year)} onChange={rows=>updateActivity({...activity,allocations:rows})}/>
      </>}</div>
    </div>}
  </section>;
}

function FundingSection({ rows, source, setSource, years, onAdd, onChange }: { rows: FundingAllocation[]; source: FundingSource; setSource: (s: FundingSource)=>void; years: number[]; onAdd: (year: number)=>void; onChange: (rows: FundingAllocation[])=>void }) {
  const [selectedYear, setSelectedYear] = useState(years[0]);
  return <div className="finance-funding"><div className="finance-subhead"><div><h4>Funding allocations</h4><p className="muted small">Track proposed, approved, obligated, disbursed, actual expense, and liquidated amounts separately by source and year.</p></div></div>
    <div className="finance-add-row"><select value={source} onChange={e=>setSource(e.target.value as FundingSource)}>{sources.map(s=><option key={s}>{s}</option>)}</select><select aria-label="Allocation fiscal year" value={selectedYear} onChange={e=>setSelectedYear(Number(e.target.value))}>{years.map(y=><option key={y}>{y}</option>)}</select><button type="button" onClick={()=>onAdd(selectedYear)}>+ Add source allocation</button></div>
    {rows.map(row=><article className="allocation-card" key={row.id}><div className="allocation-head"><strong>{row.source} · {row.fiscalYear}</strong><button type="button" className="text-button" onClick={()=>onChange(rows.filter(x=>x.id!==row.id))}>Remove</button></div>
      <label>Fiscal year<select value={row.fiscalYear} onChange={e=>onChange(rows.map(x=>x.id===row.id?{...x,fiscalYear:Number(e.target.value)}:x))}>{years.map(y=><option key={y}>{y}</option>)}</select></label>
      <div className="allocation-fields">{stages.map(([field,label])=><label key={field}>{label} (PHP)<input inputMode="decimal" value={centavosToPHP(row[field])} placeholder="Unknown" onChange={e=>{const value=phpToCentavos(e.target.value);if(e.target.value.trim()===""||value!==null)onChange(rows.map(x=>x.id===row.id?{...x,[field]:value}:x));}}/></label>)}</div>
      <div className="allocation-fields allocation-meta"><label>Reference number<input value={row.referenceNumber??""} onChange={e=>onChange(rows.map(x=>x.id===row.id?{...x,referenceNumber:e.target.value}:x))}/></label><label>Evidence / remarks<input value={row.evidence??row.remarks??""} onChange={e=>onChange(rows.map(x=>x.id===row.id?{...x,evidence:e.target.value,remarks:e.target.value}:x))}/></label></div>
      {validateFundingAllocation(row).map(issue=><p className="issue-line" key={issue}>{issue}</p>)}
    </article>)}
    {!rows.length&&<p className="muted small">No funding allocations recorded. Add only when there is a documented amount.</p>}
  </div>;
}
