import { useMemo, useState } from "react";
import { findIndicator } from "../../domain/indicatorCatalog";
import type { DataValue, ImprovementChallenge, SchoolSIP, SWOTEntry, PlanningPPA } from "../../domain/sip";
import { validateSWOTEntry } from "../../domain/swot";
import { validateRootCause } from "../../domain/improvement";

const id = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2,7)}`;
const blankValue = (): DataValue => ({ value: null, status: "missing", source: "none" });
const rootCategories = ["Learner-related", "Teacher-related", "School management", "Learning resources", "Family / community", "Environment / external", "Other"];

function createChallenge(entry: SWOTEntry, sip: SchoolSIP): ImprovementChallenge {
  const record = entry.indicatorId ? sip.targets[entry.indicatorId] : undefined;
  return {
    id: id("challenge"), indicatorId: entry.indicatorId ?? "", sourceSwotEntryId: entry.id,
    title: entry.title, keyMajorChallenge: entry.title, baseline: record?.baseline ? {...record.baseline} : blankValue(),
    target: record?.targets?.[0] ? {...record.targets[0]} : blankValue(), actual: blankValue(),
    gapAnalysis: "", challengeStatement: entry.description, immediateChallenge: entry.description, rootCauses: [],
    strategicDirections: entry.strategicResponse.trim() ? [entry.strategicResponse] : [], status: "draft"
  };
}
function createIntervention(challenge: ImprovementChallenge): PlanningPPA {
  return {
    id: id("ppa"), code: "", name: challenge.title, acronym: "", description: "", strategicDirection: challenge.strategicDirections[0] ?? "", strategicIntervention: "",
    linkedChallengeIds: [challenge.id], linkedIndicatorIds: challenge.indicatorId ? [challenge.indicatorId] : [],
    outcome: 0, leadPerson: "", beneficiaries: "", startDate: "", endDate: "",
    outputs: [], status: "draft"
  };
}

export function ImprovementPlanner({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [activeId, setActiveId] = useState<string | null>(sip.challenges[0]?.id ?? null);
  const [causeText, setCauseText] = useState("");
  const [causeEvidence, setCauseEvidence] = useState("");
  const [causeCategory, setCauseCategory] = useState(rootCategories[0]);
  const [direction, setDirection] = useState("");
  const validatedWeaknesses = useMemo(() => [...(sip.swotEntries ?? []), ...(sip.organizationalSwotEntries ?? [])].filter(entry =>
    entry.category === "weakness" && entry.status === "validated" && validateSWOTEntry(entry).length === 0
  ), [sip.swotEntries, sip.organizationalSwotEntries]);
  const challenges = sip.challenges;
  const active = challenges.find(item => item.id === activeId) ?? null;
  const indicator = active?.indicatorId ? findIndicator(sip.school.schoolLevel, active.indicatorId) : undefined;
  function updateChallenge(next: ImprovementChallenge) {
    onChange({...sip, challenges: challenges.map(item => item.id === next.id ? next : item)});
  }
  function addFromSWOT(entry: SWOTEntry) {
    if (challenges.some(item => item.sourceSwotEntryId === entry.id)) return;
    const next = createChallenge(entry, sip);
    onChange({...sip, challenges: [...challenges, next]});
    setActiveId(next.id);
  }
  function addManualChallenge() {
    const next: ImprovementChallenge = {
      id: id("challenge"), indicatorId: "", title: "", keyMajorChallenge: "", baseline: blankValue(), target: blankValue(), actual: blankValue(),
      gapAnalysis: "", challengeStatement: "", immediateChallenge: "", rootCauses: [], strategicDirections: [], status: "draft"
    };
    onChange({...sip, challenges: [...challenges, next]});
    setActiveId(next.id);
  }
  function addCause() {
    if (!active || validateRootCause({ statement: causeText, evidence: causeEvidence, category: causeCategory }).length > 0) return;
    updateChallenge({...active, rootCauses: [...active.rootCauses, {
      id: id("cause"), statement: causeText.trim(), evidence: causeEvidence.trim(), category: causeCategory
    }]});
    setCauseText(""); setCauseEvidence("");
  }
  function addDirection() {
    if (!active || !direction.trim()) return;
    updateChallenge({...active, strategicDirections: [...active.strategicDirections, direction.trim()]});
    setDirection("");
  }
  function createPPA() {
    if (!active) return;
    const ppa = createIntervention(active);
    onChange({...sip, planningPPAs: [...sip.planningPPAs, ppa]});
  }
  const linkedPPAs = active ? sip.planningPPAs.filter(ppa => ppa.linkedChallengeIds.includes(active.id)) : [];
  return <section className="panel improvement-workspace">
    <div className="section-head"><div><p className="eyebrow">CHALLENGE ANALYSIS & INTERVENTION DESIGN</p><h2>Improvement Planning</h2>
      <p className="muted">Follow the workbook sequence: identify key major challenges (strategic / systemic), immediate challenges (operational), then define strategic directions and interventions.</p></div>
      <div className="kpi-count"><strong>{challenges.length}</strong><span>challenges</span></div></div>
    <div className="improvement-layout">
      <aside className="improvement-list">
        <div className="improvement-list-head"><strong>School challenges</strong><button type="button" onClick={addManualChallenge}>+ New</button></div>
        {challenges.map(item=><button type="button" key={item.id} className={activeId===item.id?"active":""} onClick={()=>setActiveId(item.id)}>
          <span>{item.title.trim() || "Untitled challenge"}</span><small>{item.status.replaceAll("-"," ")} · {item.rootCauses.length} causes</small>
        </button>)}
        {challenges.length===0 && <p className="muted small">No challenges created yet.</p>}
      </aside>
      <div className="improvement-main">
        <div className="improvement-source">
          <div><strong>Validated weaknesses from SWOT</strong><p className="muted small">Only validated entries with evidence are available for conversion. Existing linked challenges are not duplicated.</p></div>
          {validatedWeaknesses.length===0 ? <p className="muted small">No eligible weaknesses yet. Validate an evidence-supported weakness in SWOT Studio first.</p> :
            validatedWeaknesses.map(entry=><div className="improvement-source-row" key={entry.id}><div><strong>{entry.title}</strong><small>{entry.indicatorId || "No QBEDP indicator"} · {entry.evidence}</small></div>
              <button type="button" disabled={challenges.some(item=>item.sourceSwotEntryId===entry.id)} onClick={()=>addFromSWOT(entry)}>{challenges.some(item=>item.sourceSwotEntryId===entry.id)?"Added":"Create challenge"}</button></div>)}
        </div>
        {!active ? <div className="swot-empty"><strong>Select or create a challenge</strong><p>Use a validated SWOT weakness or start a documented challenge manually.</p></div> :
          <div className="challenge-editor">
            <div className="challenge-title-row"><div><p className="eyebrow">CHALLENGE RECORD</p><h3>{active.title || "New school improvement challenge"}</h3></div>
              <label>Status<select value={active.status} onChange={e=>updateChallenge({...active,status:e.target.value as ImprovementChallenge["status"]})}>
                <option value="draft">Draft</option><option value="for-review">For review</option><option value="approved">Approved</option><option value="archived">Archived</option></select></label></div>
            <label>Key major challenge (strategic / systemic level)<input value={active.keyMajorChallenge ?? active.title} onChange={e=>updateChallenge({...active,title:e.target.value,keyMajorChallenge:e.target.value})} placeholder="Why is the QBEDP outcome not achieved?"/></label>
            <label>Related QBEDP indicator<select value={active.indicatorId} onChange={e=>updateChallenge({...active,indicatorId:e.target.value})}>
              <option value="">No indicator linked</option>{Object.values(sip.targets).filter(t=>t.source!=="NA").map(t=><option key={t.indicatorId} value={t.indicatorId}>{t.indicatorId} — {findIndicator(sip.school.schoolLevel,t.indicatorId)?.title ?? "Custom indicator"}</option>)}</select></label>
            {active.indicatorId && <p className="challenge-indicator">{active.indicatorId} · {indicator?.title ?? "Indicator not found for selected level"}</p>}
            <label>Immediate challenge (operational level)<textarea value={active.immediateChallenge ?? active.challengeStatement} onChange={e=>updateChallenge({...active,challengeStatement:e.target.value,immediateChallenge:e.target.value})} placeholder="Describe the specific, short-term operational issue."/></label>
            <label>Gap analysis<textarea value={active.gapAnalysis} onChange={e=>updateChallenge({...active,gapAnalysis:e.target.value})} placeholder="Compare available baseline, target, and actual evidence. Do not estimate missing figures."/></label>
            <div className="challenge-value-grid">
              {(["baseline","target","actual"] as const).map(field=><label key={field}>{field[0].toUpperCase()+field.slice(1)} value<input value={active[field].value===null?"":String(active[field].value)} onChange={e=>{
                const raw=e.target.value; updateChallenge({...active,[field]:{...active[field],value:raw===""?null:raw,status:raw===""?"missing":active[field].status==="missing"?"unverified":active[field].status,source:raw===""?"none":active[field].source==="none"?"manual-entry":active[field].source}});
              }} placeholder="Leave blank if unknown"/></label>)}
            </div>
            <div className="challenge-subsection"><div><h4>Root-cause analysis</h4><p className="muted small">SWOT evidence supports the weakness, not automatically its cause. Add each contributing factor separately with its own evidence.</p></div>
              <div className="cause-entry">
                <label>Cause category<select value={causeCategory} onChange={e=>setCauseCategory(e.target.value)}>{rootCategories.map(item=><option key={item}>{item}</option>)}</select></label>
                <label>Possible root cause<input value={causeText} onChange={e=>setCauseText(e.target.value)} placeholder="What condition contributes to the challenge?"/></label>
                <label>Evidence / validation reference<input value={causeEvidence} onChange={e=>setCauseEvidence(e.target.value)} placeholder="Record, interview, observation, assessment…"/></label>
                <button type="button" disabled={validateRootCause({ statement: causeText, evidence: causeEvidence, category: causeCategory }).length > 0} onClick={addCause}>Add cause</button>
              </div>
              {active.rootCauses.map(cause=><article className="cause-card" key={cause.id}><div><strong>{cause.category}</strong><p>{cause.statement}</p><small>Evidence: {cause.evidence}</small></div>
                <button type="button" className="text-button" onClick={()=>updateChallenge({...active,rootCauses:active.rootCauses.filter(item=>item.id!==cause.id)})}>Remove</button></article>)}
              {active.rootCauses.length===0 && <p className="muted small">No root causes documented.</p>}
            </div>
            <div className="challenge-subsection"><div><h4>Strategic directions</h4><p className="muted small">Capture the strategic direction that responds to the key major and immediate challenges. These are planning directions, not approved activities.</p></div>
              <div className="direction-entry"><input value={direction} onChange={e=>setDirection(e.target.value)} placeholder="Add a strategic direction"/><button type="button" disabled={!direction.trim()} onClick={addDirection}>Add</button></div>
              {active.strategicDirections.map((item,index)=><div className="direction-row" key={index}><span>{item}</span><button type="button" className="text-button" onClick={()=>updateChallenge({...active,strategicDirections:active.strategicDirections.filter((_,i)=>i!==index)})}>Remove</button></div>)}
            </div>
            <div className="challenge-subsection"><div><h4>Intervention / PPA drafts</h4><p className="muted small">Create a linked draft in the Planning PPA data model. Complete its outputs, lead, beneficiaries, and dates before review.</p></div>
              <button type="button" onClick={createPPA}>+ Create linked PPA draft</button>
              {linkedPPAs.map(ppa=><div className="linked-ppa" key={ppa.id}><strong>{ppa.name || "Untitled PPA"}</strong><span>{ppa.status} · {ppa.outputs.length} outputs</span></div>)}
            </div>
            <div className="challenge-footer"><span className="muted small">Changes are saved automatically to this school's local SIP.</span><button type="button" className="danger-button" onClick={()=>{onChange({...sip,challenges:challenges.filter(item=>item.id!==active.id)});setActiveId(challenges.find(item=>item.id!==active.id)?.id??null);}}>Delete challenge</button></div>
          </div>}
      </div>
    </div>
  </section>;
}
