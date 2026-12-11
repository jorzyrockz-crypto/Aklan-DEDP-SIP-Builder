import { useState } from "react";
import type { SchoolSIP, SIPMonitoringReview } from "../../domain/sip";
import { createEmptyNarrative, getActiveMonitoringItemId } from "../../domain/sip";

const newReview = (monitoringItemId: string): SIPMonitoringReview => ({
  id: crypto.randomUUID(), monitoringItemId, reviewDate: new Date().toISOString().slice(0, 10),
  actual: "", status: "not-started", analysis: "", correctiveAction: "", evidence: ""
});

export function MonitoringWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const narrative = sip.narrative ?? createEmptyNarrative();
  const [selectedId, setSelectedId] = useState(narrative.monitoringItems[0]?.id ?? "");
  const reviews = narrative.monitoringReviews ?? [];
  const activeSelectedId = getActiveMonitoringItemId(narrative.monitoringItems, selectedId);
  const selected = narrative.monitoringItems.find(item => item.id === activeSelectedId);
  function updateReview(review: SIPMonitoringReview) {
    const exists = reviews.some(item => item.id === review.id);
    const next = exists ? reviews.map(item => item.id === review.id ? review : item) : [...reviews, review];
    onChange({ ...sip, narrative: { ...narrative, monitoringReviews: next } });
  }
  function addReview() {
    if (!selected) return;
    const review = newReview(selected.id);
    onChange({ ...sip, narrative: { ...narrative, monitoringReviews: [...reviews, review] } });
  }
  function removeReview(id: string) {
    onChange({ ...sip, narrative: { ...narrative, monitoringReviews: reviews.filter(item => item.id !== id) } });
  }
  return <section className="panel">
    <p className="eyebrow">SCHOOL MONITORING, EVALUATION & ADJUSTMENT</p>
    <h2>SMEA accomplishment tracker</h2>
    <p className="muted">Define the monitoring measures in SIP Narrative Chapters first. Record actual progress for each review cycle, compare it with the measure or target, document evidence, and specify an adjustment when needed. Blank actuals remain blank—not zero.</p>
    {narrative.monitoringItems.length === 0 ? <div className="settings-card"><strong>No monitoring measures yet.</strong><p>Add QBEDP-linked measures in SIP Narrative Chapters before recording accomplishments.</p></div> : <>
      <div className="settings-card">
        <label>Select SMEA measure
          <select value={activeSelectedId} onChange={event => setSelectedId(event.target.value)}>
            {narrative.monitoringItems.map(item => <option key={item.id} value={item.id}>{item.indicatorId || "No indicator"} — {item.measure || "Untitled measure"}</option>)}
          </select>
        </label>
        {selected && <div className="monitoring-measure-summary">
          <p><strong>Review schedule:</strong> {selected.reviewSchedule || "Not specified"}</p>
          <p><strong>Responsible person:</strong> {selected.responsiblePerson || "Not specified"}</p>
          <p><strong>Evidence source:</strong> {selected.evidenceSource || "Not specified"}</p>
          <p><strong>Adjustment trigger:</strong> {selected.adjustmentTrigger || "Not specified"}</p>
        </div>}
        <button type="button" disabled={!selected} onClick={addReview}>+ Record monitoring review</button>
      </div>
      {reviews.filter(review => review.monitoringItemId === activeSelectedId).sort((a,b)=>b.reviewDate.localeCompare(a.reviewDate)).map(review => <article className="narrative-structured-card" key={review.id}>
        <div className="section-head"><strong>Review dated {review.reviewDate || "Date not set"}</strong><button type="button" className="text-button" onClick={()=>removeReview(review.id)}>Remove</button></div>
        <div className="narrative-meta">
          <label>Review date<input type="date" value={review.reviewDate} onChange={event=>updateReview({...review,reviewDate:event.target.value})}/></label>
          <label>Actual accomplishment<input value={review.actual} onChange={event=>updateReview({...review,actual:event.target.value})} placeholder="Enter actual result; leave blank if not yet available"/></label>
          <label>Status<select value={review.status} onChange={event=>updateReview({...review,status:event.target.value as SIPMonitoringReview["status"]})}>
            <option value="not-started">Not started</option><option value="on-track">On track</option><option value="needs-adjustment">Needs adjustment</option><option value="completed">Completed</option>
          </select></label>
          <label>Evidence / means of verification<input value={review.evidence} onChange={event=>updateReview({...review,evidence:event.target.value})} placeholder="Record title, date, page, or link"/></label>
        </div>
        <label>Analysis of actual vs. target<textarea rows={3} value={review.analysis} onChange={event=>updateReview({...review,analysis:event.target.value})} placeholder="Explain the progress, variance, barriers, or reasons. Avoid unsupported conclusions."/></label>
        <label>Corrective action / adjustment<textarea rows={3} value={review.correctiveAction} onChange={event=>updateReview({...review,correctiveAction:event.target.value})} placeholder="Document the agreed action, responsible person, and follow-through. Leave blank if no adjustment is required."/></label>
      </article>)}
      {reviews.filter(review => review.monitoringItemId === selectedId).length===0 && <p className="muted small">No review records for this measure yet.</p>}
    </>}
    <div className="settings-card">
      <h3>Monitoring coverage</h3>
      <p>{narrative.monitoringItems.length} defined measure(s) · {reviews.length} recorded review(s) across the SIP.</p>
      <p className="muted small">A completed activity is not automatically an achieved outcome. Use actual results and supporting evidence to assess progress.</p>
    </div>
  </section>;
}
