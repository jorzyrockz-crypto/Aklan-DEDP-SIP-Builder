import { useMemo, useState } from "react";
import type { PlanningPPA, SchoolSIP } from "../../domain/sip";
import { findIndicator } from "../../domain/indicatorCatalog";
import { validatePlanningPPA } from "../../domain/ppa";

const makeId = () => `ppa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const makeOutput = () => ({ id: `output-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, description: "", measure: "", target: "", verificationSource: "" });
const blankPPA = (): PlanningPPA => ({
  id: makeId(), code: "", name: "", acronym: "", description: "", strategicDirection: "", strategicIntervention: "", linkedChallengeIds: [], linkedIndicatorIds: [],
  outcome: 0, leadPerson: "", beneficiaries: "", startDate: "", endDate: "", outputs: [makeOutput()], status: "draft"
});

export function PPADirectory({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [activeId, setActiveId] = useState<string | null>(sip.planningPPAs[0]?.id ?? null);
  const [query, setQuery] = useState("");
  const ppas = sip.planningPPAs;
  const active = ppas.find(item => item.id === activeId) ?? null;
  const filtered = useMemo(() => ppas.filter(item => `${item.code} ${item.name} ${item.acronym}`.toLowerCase().includes(query.toLowerCase())), [ppas, query]);
  const challenges = sip.challenges;
  function update(next: PlanningPPA) { onChange({ ...sip, planningPPAs: ppas.map(item => item.id === next.id ? next : item) }); }
  function add() { const next = blankPPA(); onChange({ ...sip, planningPPAs: [...ppas, next] }); setActiveId(next.id); }
  function remove() {
    if (!active) return;
    onChange({ ...sip, planningPPAs: ppas.filter(item => item.id !== active.id) });
    setActiveId(ppas.find(item => item.id !== active.id)?.id ?? null);
  }
  function toggleLink(field: "linkedChallengeIds" | "linkedIndicatorIds", value: string) {
    if (!active) return;
    const current = active[field];
    update({ ...active, [field]: current.includes(value) ? current.filter(item => item !== value) : [...current, value] });
  }
  function addOutput() { if (active) update({ ...active, outputs: [...active.outputs, makeOutput()] }); }
  function updateOutput(outputId: string, patch: Partial<PlanningPPA["outputs"][number]>) {
    if (active) update({ ...active, outputs: active.outputs.map(output => output.id === outputId ? { ...output, ...patch } : output) });
  }
  const issues = active ? validatePlanningPPA(active) : [];
  return <section className="panel ppa-workspace">
    <div className="section-head"><div><p className="eyebrow">PROGRAMS, PROJECTS & ACTIVITIES</p><h2>PPA Directory</h2>
      <p className="muted">Develop the intervention details and expected outputs linked to school improvement challenges and QBEDP indicators.</p></div>
      <div className="kpi-count"><strong>{ppas.length}</strong><span>PPAs</span></div></div>
    <div className="ppa-layout">
      <aside className="ppa-list">
        <div className="ppa-list-head"><strong>School PPAs</strong><button type="button" onClick={add}>+ New PPA</button></div>
        <input aria-label="Search PPAs" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search code or PPA name…"/>
        {filtered.map(item => <button type="button" key={item.id} className={activeId === item.id ? "active" : ""} onClick={() => setActiveId(item.id)}>
          <strong>{item.name || "Untitled PPA"}</strong><small>{item.code || "No code"} · {item.status.replaceAll("-", " ")}</small><small>{item.outputs.length} expected outputs</small>
        </button>)}
        {filtered.length === 0 && <p className="muted small">{ppas.length ? "No matching PPAs." : "No PPAs yet. Create one to begin."}</p>}
      </aside>
      <div className="ppa-editor">
        {!active ? <div className="swot-empty"><strong>Select or create a PPA</strong><p>Draft PPAs can be prepared here without implying approval or funding.</p></div> : <>
          <div className="ppa-editor-head"><div><p className="eyebrow">PPA RECORD</p><h3>{active.name || "New PPA"}</h3></div>
            <label>Status<select value={active.status} onChange={e => {
              const status = e.target.value as PlanningPPA["status"];
              if ((status === "for-review" || status === "approved") && issues.length) return;
              update({ ...active, status });
            }}>
              <option value="draft">Draft</option><option value="for-review" disabled={issues.length > 0}>For review</option><option value="approved" disabled={issues.length > 0}>Approved</option><option value="archived">Archived</option>
            </select></label></div>
          <p className="ppa-draft-note">A PPA remains a proposal until it has been reviewed and formally approved through the school's process. This editor does not assign funding.</p>
          <div className="ppa-fields">
            <label>PPA code<input value={active.code} onChange={e => update({ ...active, code: e.target.value })} placeholder="Optional local reference"/></label>
            <label>PPA acronym<input value={active.acronym} onChange={e => update({ ...active, acronym: e.target.value })} placeholder="Optional acronym"/></label>
            <label className="wide">PPA name<input value={active.name} onChange={e => update({ ...active, name: e.target.value })} placeholder="Program, project, or activity name"/></label>
            <label className="wide">Strategic direction<textarea value={active.strategicDirection ?? ""} onChange={e => update({ ...active, strategicDirection: e.target.value })} placeholder="Strategic direction responding to the identified challenges"/></label>
            <label className="wide">Strategic intervention<textarea value={active.strategicIntervention ?? ""} onChange={e => update({ ...active, strategicIntervention: e.target.value })} placeholder="Specific strategic intervention proposed by the planning team"/></label>
            <label className="wide">Description<textarea value={active.description} onChange={e => update({ ...active, description: e.target.value })} placeholder="Purpose, rationale, and major implementation approach"/></label>
            <label>QBEDP outcome<select value={active.outcome || ""} onChange={e => update({ ...active, outcome: Number(e.target.value) || 0 })}>
              <option value="">Select outcome</option>{[1,2,3,4,5,6].map(value => <option key={value} value={value}>{value === 6 ? "Strategic Levers" : `Outcome ${value}`}</option>)}
            </select></label>
            <label>Lead person / position<input value={active.leadPerson} onChange={e => update({ ...active, leadPerson: e.target.value })} placeholder="Responsible person or position"/></label>
            <label className="wide">Intended beneficiaries<input value={active.beneficiaries} onChange={e => update({ ...active, beneficiaries: e.target.value })} placeholder="Learners, teachers, parents, or other target group"/></label>
            <label>Start date<input type="date" value={active.startDate} onChange={e => update({ ...active, startDate: e.target.value })}/></label>
            <label>End date<input type="date" value={active.endDate} onChange={e => update({ ...active, endDate: e.target.value })}/></label>
          </div>
          <div className="ppa-link-grid">
            <fieldset><legend>Linked improvement challenges</legend>
              {challenges.length ? challenges.map(challenge => <label className="ppa-check" key={challenge.id}><input type="checkbox" checked={active.linkedChallengeIds.includes(challenge.id)} onChange={() => toggleLink("linkedChallengeIds", challenge.id)}/><span>{challenge.title || "Untitled challenge"}</span></label>) : <p className="muted small">Create a challenge in Improvement Planning to link it here.</p>}
            </fieldset>
            <fieldset><legend>Linked QBEDP indicators</legend>
              {Object.values(sip.targets).filter(target => target.source !== "NA").map(target => <label className="ppa-check" key={target.indicatorId}><input type="checkbox" checked={active.linkedIndicatorIds.includes(target.indicatorId)} onChange={() => toggleLink("linkedIndicatorIds", target.indicatorId)}/><span>{target.indicatorId} — {findIndicator(sip.school.schoolLevel, target.indicatorId)?.title ?? "Custom indicator"}</span></label>)}
              {Object.values(sip.targets).filter(target => target.source !== "NA").length === 0 && <p className="muted small">Add indicators in QBEDP Indicators to link them here.</p>}
            </fieldset>
          </div>
          <div className="ppa-outputs-head"><div><h4>Expected outputs</h4><p className="muted small">Define the deliverable, measure, target, and verification source. Use a clearly stated planning target; do not enter invented accomplishments.</p></div><button type="button" onClick={addOutput}>+ Add output</button></div>
          {active.outputs.map((output, index) => <article className="ppa-output" key={output.id}>
            <div className="ppa-output-title"><strong>Output {index + 1}</strong><button type="button" className="text-button" disabled={active.outputs.length === 1} onClick={() => update({ ...active, outputs: active.outputs.filter(item => item.id !== output.id) })}>Remove</button></div>
            <label>Expected output / deliverable<textarea value={output.description} onChange={e => updateOutput(output.id, { description: e.target.value })} placeholder="What will be produced or delivered?"/></label>
            <div className="ppa-output-fields">
              <label>Measure<input value={output.measure} onChange={e => updateOutput(output.id, { measure: e.target.value })} placeholder="How will it be counted or assessed?"/></label>
              <label>Target<input value={output.target} onChange={e => updateOutput(output.id, { target: e.target.value })} placeholder="Quantity, quality, or defined milestone"/></label>
              <label>Means / source of verification<input value={output.verificationSource} onChange={e => updateOutput(output.id, { verificationSource: e.target.value })} placeholder="Records, reports, attendance, assessment…"/></label>
            </div>
          </article>)}
          <div className="ppa-validation">
            <div><strong>{issues.length ? `${issues.length} item(s) to complete before review` : "Core PPA details are complete"}</strong><span>{issues.length ? "The record can remain a draft while you complete the fields." : "You may now mark this PPA for review."}</span></div>
            {issues.length > 0 && <ul>{issues.slice(0, 5).map(issue => <li key={issue}>{issue}</li>)}</ul>}
          </div>
          <div className="ppa-footer"><span className="muted small">Saved automatically to this school's local SIP workspace.</span><button type="button" className="danger-button" onClick={remove}>Delete PPA</button></div>
        </>}
      </div>
    </div>
  </section>;
}
