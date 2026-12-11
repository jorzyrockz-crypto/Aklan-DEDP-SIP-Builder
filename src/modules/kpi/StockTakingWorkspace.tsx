import { useMemo, useState } from "react";
import { getStockTakingIndicators, getStockTakingOutcomeTitle } from "../../domain/qbedpStocktaking";
import type { SchoolSIP, StockTakingReviewRecord } from "../../domain/sip";
import { validateStockTakingReview } from "../../domain/stockTaking";

const uid = () => `stock-review-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
const actions = [
  { id: "stop", label: "Stop" },
  { id: "continue", label: "Continue" },
  { id: "modify", label: "Modify" }
] as const;

export function StockTakingWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const indicators = useMemo(() => getStockTakingIndicators(), []);
  const [query, setQuery] = useState("");
  const [outcome, setOutcome] = useState("all");
  const [selectedId, setSelectedId] = useState(indicators[0]?.id ?? "");
  const [component, setComponent] = useState("");
  const [action, setAction] = useState<StockTakingReviewRecord["action"]>("continue");
  const [attributedPAPs, setAttributedPAPs] = useState("");
  const [reason, setReason] = useState("");
  const [applicability, setApplicability] = useState<"applicable" | "not-applicable" | undefined>(undefined);
  const [applicabilityReason, setApplicabilityReason] = useState("");
  const selected = indicators.find(item => item.id === selectedId);
  const reviews = sip.stockTakingReviews ?? [];
  const filtered = indicators.filter(item =>
    (outcome === "all" || item.outcome === Number(outcome)) &&
    (!query.trim() || [item.id, item.title, item.applicabilityNotes].some(value => value.toLowerCase().includes(query.trim().toLowerCase())))
  );
  const selectedReviews = reviews.filter(item => item.indicatorId === selectedId);
  const restricted = selected?.scope === "division" || selected?.scope === "regional";
  const conditional = selected?.scope === "conditional";
  const effectiveAction = conditional && applicability === "not-applicable" ? "not-applicable" : action;
  function addDecision() {
    const notApplicable = conditional && applicability === "not-applicable";
    const record: StockTakingReviewRecord = {
      id: uid(), indicatorId: selectedId, component,
      action: notApplicable ? "not-applicable" : action,
      attributedPAPs: notApplicable ? "" : attributedPAPs.trim(),
      reason: notApplicable ? applicabilityReason.trim() : reason.trim(),
      ...(conditional && applicability ? { applicability, applicabilityReason: applicabilityReason.trim() } : {})
    };
    if (validateStockTakingReview(record, Boolean(conditional)).length || restricted) return;
    onChange({ ...sip, stockTakingReviews: [...reviews, record] });
    setAttributedPAPs(""); setReason(""); setApplicability(undefined); setApplicabilityReason("");
  }
  function removeDecision(id: string) {
    onChange({ ...sip, stockTakingReviews: reviews.filter(item => item.id !== id) });
  }
  return <section className="panel stock-taking-workspace">
    <div className="section-head"><div><p className="eyebrow">QBEDP / REDP / DEDP ALIGNMENT WORKSHOP</p><h2>Stock Taking</h2>
      <p className="muted">Record the planning team's Stop, Continue, or Modify decisions for each applicable indicator, including attributed PAPs and the reason or justification.</p></div>
      <div className="kpi-count"><strong>{reviews.length}</strong><span>decisions recorded</span></div></div>
    <div className="kpi-filters">
      <input aria-label="Search stock-taking indicators" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search indicator ID or title…"/>
      <select aria-label="Filter stock-taking outcome" value={outcome} onChange={e=>setOutcome(e.target.value)}>
        <option value="all">All outcomes</option>{[1,2,3,4,5,6].map(n=><option key={n} value={String(n)}>{n===6?"Strategic Levers":getStockTakingOutcomeTitle(n)}</option>)}
      </select>
    </div>
    <div className="improvement-layout">
      <aside className="improvement-list">
        <strong>QBEDP indicators</strong>
        {filtered.map(item=><button type="button" key={item.id} className={selectedId===item.id?"active":""} onClick={()=>{setSelectedId(item.id);setComponent("");setApplicability(undefined);setApplicabilityReason("");setReason("");setAttributedPAPs("");}}>
          <span>{item.no}. {item.title}</span><small>{getStockTakingOutcomeTitle(item.outcome)} · {reviews.filter(r=>r.indicatorId===item.id).length} decisions</small>
        </button>)}
      </aside>
      <div className="improvement-main">
        {!selected ? <p className="muted">Select an indicator.</p> : <>
          <div className="challenge-title-row"><div><p className="eyebrow">SOURCE: {selected.sourceSheet}, ROW {selected.sourceRow}</p><h3>{selected.title}</h3></div><span className="swot-status-tag">{selected.scope}</span></div>
          <p className="muted small">{selected.applicabilityNotes}</p>
          {restricted ? <div className="field-warning">This is a {selected.scope}-level measure in the workbook, not a school-level result. It is retained for reference but cannot be entered as a school Stop / Continue / Modify decision.</div> : <>
            {selected.components && <label>Sub-indicator / school level<select value={component} onChange={e=>setComponent(e.target.value)}>
              <option value="">Whole indicator</option>{selected.components.map(item=><option key={item} value={item}>{item}</option>)}
            </select></label>}
            {conditional && <div className="challenge-subsection"><h4>School-level applicability</h4>
              <label>Does this indicator apply to this school?<select value={applicability ?? ""} onChange={e=>{setApplicability(e.target.value ? e.target.value as "applicable" | "not-applicable" : undefined);setReason("");setAttributedPAPs("");}}>
                <option value="">Select applicability</option><option value="applicable">Applicable to this school</option><option value="not-applicable">Not applicable to this school</option>
              </select></label>
              {applicability && <label>Applicability justification<textarea value={applicabilityReason} onChange={e=>setApplicabilityReason(e.target.value)} placeholder="Explain the school's grade offerings, program availability, or other basis."/></label>}
            </div>}
            {conditional && !applicability && <p className="field-warning">This is a conditional measure. Record and justify school-level applicability before making a stock-taking decision.</p>}
            {conditional && applicability === "not-applicable" ? <div className="challenge-subsection">
              <p className="muted small">This indicator will be retained in the record as Not Applicable and excluded from school-level Stop / Continue / Modify decisions.</p>
              <button type="button" disabled={validateStockTakingReview({indicatorId:selectedId,action:effectiveAction,reason:applicabilityReason,applicability,applicabilityReason},true).length>0} onClick={addDecision}>Record as not applicable</button>
            </div> : (!conditional || applicability === "applicable") && <div className="challenge-subsection"><h4>Decision</h4>
              <div className="finance-tabs">{actions.map(item=><button type="button" key={item.id} className={action===item.id?"active":""} onClick={()=>setAction(item.id)}>{item.label}</button>)}</div>
              <label>Interventions / attributed PAPs<textarea value={attributedPAPs} onChange={e=>setAttributedPAPs(e.target.value)} placeholder="List the existing or proposed intervention / attributed PAPs."/></label>
              <label>Reason / justification / modification<textarea value={reason} onChange={e=>setReason(e.target.value)} placeholder="Why should this be stopped, continued, or modified? Record the planning team's basis."/></label>
              <button type="button" disabled={validateStockTakingReview({indicatorId:selectedId,action,reason,applicability:conditional?applicability:undefined,applicabilityReason:conditional?applicabilityReason:undefined},Boolean(conditional)).length>0} onClick={addDecision}>Add decision</button>
            </div>}
          </>}
          <div className="challenge-subsection"><h4>Recorded decisions</h4>
            {selectedReviews.map(item=><article className="cause-card" key={item.id}><div><strong>{item.action === "not-applicable" ? "NOT APPLICABLE" : item.action.toUpperCase()} {item.component ? "· "+item.component : ""}</strong>
              {item.applicabilityReason && <p><strong>Applicability:</strong> {item.applicabilityReason}</p>}
              {item.attributedPAPs && <p><strong>Interventions / attributed PAPs:</strong> {item.attributedPAPs}</p>}
              <p>{item.reason}</p></div><button type="button" className="text-button" onClick={()=>removeDecision(item.id)}>Remove</button></article>)}
            {selectedReviews.length===0 && <p className="muted small">No decisions recorded for this indicator yet.</p>}
          </div>
        </>}
      </div>
    </div>
    <p className="muted small">The workbook allows indicators that do not apply to a school's offerings or grade levels to be removed. This app keeps the source catalog intact and separates school-level, conditional, SDO, and RO measures rather than deleting source indicators. A decision record does not imply approval or implementation.</p>
  </section>;
}
