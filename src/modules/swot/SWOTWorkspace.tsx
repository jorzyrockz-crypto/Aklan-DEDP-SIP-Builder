import { useMemo, useState } from "react";
import { getIndicators } from "../../domain/indicatorCatalog";
import type { SchoolSIP, SWOTCategory, SWOTEntry } from "../../domain/sip";

const categories: { id: SWOTCategory; title: string; hint: string }[] = [
  { id: "strength", title: "Strengths", hint: "Internal capabilities or practices supported by evidence." },
  { id: "weakness", title: "Weaknesses", hint: "Internal gaps or constraints that the school can address." },
  { id: "opportunity", title: "Opportunities", hint: "External conditions or partnerships the school can use." },
  { id: "threat", title: "Threats", hint: "External risks or conditions that may affect outcomes." }
];
const makeId = () => `swot-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
const blank = (category: SWOTCategory): SWOTEntry => ({
  id: makeId(), category, title: "", description: "", evidence: "", indicatorId: "",
  rootCause: "", strategicResponse: "", status: "draft"
});

export function SWOTWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [category, setCategory] = useState<SWOTCategory>("strength");
  const [editing, setEditing] = useState<SWOTEntry | null>(null);
  const entries = sip.swotEntries ?? [];
  const indicators = useMemo(() => getIndicators(sip.school.schoolLevel), [sip.school.schoolLevel]);
  const selectedIndicator = (id?: string) => id ? indicators.find(item => item.id === id) : undefined;
  function saveEntry() {
    if (!editing || !editing.title.trim() || !editing.description.trim() || !editing.evidence.trim()) return;
    const next = entries.some(item => item.id === editing.id)
      ? entries.map(item => item.id === editing.id ? editing : item)
      : [...entries, editing];
    onChange({ ...sip, swotEntries: next });
    setEditing(null);
  }
  function removeEntry(id: string) {
    onChange({ ...sip, swotEntries: entries.filter(item => item.id !== id) });
    if (editing?.id === id) setEditing(null);
  }
  const counts = categories.map(item => ({ ...item, count: entries.filter(entry => entry.category === item.id).length }));
  return <section className="panel swot-workspace">
    <div className="section-head"><div><p className="eyebrow">EVIDENCE-BASED SITUATION ANALYSIS</p><h2>SWOT Studio</h2>
      <p className="muted">Record what is actually known about the school. Every entry needs supporting evidence before it can be validated.</p></div>
      <div className="kpi-count"><strong>{entries.length}</strong><span>SWOT entries</span></div>
    </div>
    <div className="swot-counts">{counts.map(item => <button type="button" key={item.id} className={category === item.id ? "selected" : ""} onClick={() => {setCategory(item.id);setEditing(null);}}>
      <strong>{item.count}</strong><span>{item.title}</span></button>)}</div>
    <div className="swot-category-intro"><h3>{categories.find(item => item.id === category)?.title}</h3><p>{categories.find(item => item.id === category)?.hint}</p>
      <button type="button" onClick={() => setEditing(blank(category))}>+ Add {category}</button></div>
    {editing && <div className="swot-editor">
      <div className="swot-editor-head"><h3>{entries.some(item => item.id === editing.id) ? "Edit entry" : "New entry"}</h3><button type="button" className="text-button" onClick={() => setEditing(null)}>Cancel</button></div>
      <label>Short title<input value={editing.title} onChange={e=>setEditing({...editing,title:e.target.value})} placeholder="Describe the key point"/></label>
      <label>Situation / analysis<textarea value={editing.description} onChange={e=>setEditing({...editing,description:e.target.value})} placeholder="Explain the condition and how it affects school outcomes."/></label>
      <label>Evidence / source reference<input value={editing.evidence} onChange={e=>setEditing({...editing,evidence:e.target.value})} placeholder="e.g. SMEA report, school record, assessment, meeting minutes"/></label>
      <label>Related QBEDP indicator <select value={editing.indicatorId ?? ""} onChange={e=>setEditing({...editing,indicatorId:e.target.value})}>
        <option value="">Not linked to an indicator</option>{indicators.map(item=><option key={item.id} value={item.id}>{item.id} — {item.title}</option>)}</select></label>
      <label>Possible root cause / contributing factor<input value={editing.rootCause} onChange={e=>setEditing({...editing,rootCause:e.target.value})} placeholder="Leave blank if not yet established"/></label>
      <label>Strategic response / implication<input value={editing.strategicResponse} onChange={e=>setEditing({...editing,strategicResponse:e.target.value})} placeholder="Possible response for further planning"/></label>
      <div className="swot-editor-actions"><label className="swot-status">Review status<select value={editing.status} onChange={e=>setEditing({...editing,status:e.target.value as SWOTEntry["status"]})}><option value="draft">Draft</option><option value="validated">Validated</option></select></label>
        <button type="button" onClick={saveEntry} disabled={!editing.title.trim() || !editing.description.trim() || !editing.evidence.trim()}>Save entry</button></div>
      <p className="field-warning">Validation is a planning review status, not automatic proof. Confirm the evidence and interpretation with the school planning team.</p>
    </div>}
    <div className="swot-entry-list">{entries.filter(item=>item.category===category).map(item=><article className="swot-entry" key={item.id}>
      <div className="swot-entry-heading"><div><span className="swot-status-tag">{item.status}</span><h3>{item.title}</h3></div><div className="swot-entry-actions"><button type="button" onClick={()=>setEditing(item)}>Edit</button><button type="button" className="text-button" onClick={()=>removeEntry(item.id)}>Delete</button></div></div>
      <p>{item.description}</p><p className="swot-evidence"><strong>Evidence:</strong> {item.evidence}</p>
      {item.indicatorId && <p className="swot-linked"><strong>QBEDP:</strong> {item.indicatorId} — {selectedIndicator(item.indicatorId)?.title ?? "Indicator not found for current school level"}</p>}
      {item.rootCause && <p><strong>Possible cause:</strong> {item.rootCause}</p>}
      {item.strategicResponse && <p><strong>Strategic response:</strong> {item.strategicResponse}</p>}
    </article>)}
    {entries.filter(item=>item.category===category).length===0 && <div className="swot-empty"><strong>No {category} entries yet</strong><p>Add an evidence-supported observation. Do not enter assumed statistics or generic statements as school facts.</p></div>}</div>
    <p className="muted small">SWOT entries are saved with this school's local SIP record. Starter narratives are not inserted as facts. Link an entry to a QBEDP indicator when relevant; baseline and target values remain managed separately in Targets & Baselines.</p>
  </section>;
}
