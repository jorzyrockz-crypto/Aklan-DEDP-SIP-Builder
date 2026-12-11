import type { SchoolSIP, SIPNarrativeField, SIPPlanningTeamMember } from "../../domain/sip";

const sections: { key: keyof Omit<NonNullable<SchoolSIP["narrative"]>, "planningTeam" | "monitoringItems" | "monitoringReviews" | "riskItems" | "crossSWOTItems">; title: string; prompt: string }[] = [
  { key: "vision", title: "DepEd Vision", prompt: "Enter the official DepEd Vision text used by the school." },
  { key: "mission", title: "DepEd Mission", prompt: "Enter the official DepEd Mission text used by the school." },
  { key: "coreValues", title: "DepEd Core Values", prompt: "Enter the official DepEd Core Values." },
  { key: "schoolIntroduction", title: "Introducing the School", prompt: "School history, location, context, facilities, staffing, curriculum offering, and community profile. Cite the source and date." },
  { key: "access", title: "School Concerns on Access", prompt: "Describe evidence-supported access concerns, affected groups, contributing conditions, and available data." },
  { key: "equityInclusion", title: "School Concerns on Equity and Inclusion", prompt: "Describe barriers and inclusion concerns using validated school records and stakeholder evidence." },
  { key: "quality", title: "School Concerns on Quality", prompt: "Describe learning outcomes, curriculum delivery, assessment, and instructional quality concerns with evidence." },
  { key: "resilienceWellbeing", title: "School Concerns on Resilience and Wellbeing", prompt: "Describe safety, health, disaster resilience, protection, and wellbeing concerns with evidence." },
  { key: "governance", title: "School Concerns on Governance", prompt: "Describe leadership, management, stakeholder participation, resource management, and school governance concerns." },
  { key: "monitoringEvaluation", title: "School Monitoring, Evaluation and Adjustment (SMEA)", prompt: "Describe the monitoring schedule, responsible persons, measures, evidence sources, review process, and how findings inform adjustments." },
  { key: "riskManagement", title: "Risk Management", prompt: "Identify specific risks, likelihood/impact, mitigation, contingency actions, owners, and review triggers. Do not enter assumed risks as confirmed incidents." }
];

const emptyField = (): SIPNarrativeField => ({ text: "", evidence: "", status: "draft" });

export function SIPNarrativeWorkspace({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const narrative = sip.narrative ?? {
    vision: emptyField(), mission: emptyField(), coreValues: emptyField(), schoolIntroduction: emptyField(),
    access: emptyField(), equityInclusion: emptyField(), quality: emptyField(), resilienceWellbeing: emptyField(),
    governance: emptyField(), monitoringEvaluation: emptyField(), riskManagement: emptyField(), planningTeam: [], monitoringItems: [], riskItems: [], crossSWOTItems: []
  };
  function updateField(key: typeof sections[number]["key"], patch: Partial<SIPNarrativeField>) {
    onChange({ ...sip, narrative: { ...narrative, [key]: { ...narrative[key], ...patch } } });
  }
  function addMember() {
    onChange({ ...sip, narrative: { ...narrative, planningTeam: [...narrative.planningTeam, { name: "", role: "", sector: "" }] } });
  }
  function updateMember(index: number, patch: Partial<SIPPlanningTeamMember>) {
    onChange({ ...sip, narrative: { ...narrative, planningTeam: narrative.planningTeam.map((m, i) => i === index ? { ...m, ...patch } : m) } });
  }
  function removeMember(index: number) {
    onChange({ ...sip, narrative: { ...narrative, planningTeam: narrative.planningTeam.filter((_, i) => i !== index) } });
  }
  const completed = sections.filter(s => narrative[s.key].text.trim()).length;
  const addMonitoring = () => onChange({ ...sip, narrative: { ...narrative, monitoringItems: [...narrative.monitoringItems, { id: `smea-${crypto.randomUUID()}`, indicatorId: "", measure: "", reviewSchedule: "", responsiblePerson: "", evidenceSource: "", adjustmentTrigger: "" }] } });
  const addRisk = () => onChange({ ...sip, narrative: { ...narrative, riskItems: [...narrative.riskItems, { id: `risk-${crypto.randomUUID()}`, risk: "", likelihood: "", impact: "", mitigation: "", contingency: "", owner: "", reviewTrigger: "", evidence: "" }] } });
  const removeMonitoring = (id: string) => onChange({ ...sip, narrative: {
    ...narrative,
    monitoringItems: narrative.monitoringItems.filter(item => item.id !== id),
    monitoringReviews: (narrative.monitoringReviews ?? []).filter(review => review.monitoringItemId !== id)
  } });
  const addCross = (quadrant: "SO" | "ST" | "WO" | "WT") => onChange({ ...sip, narrative: { ...narrative, crossSWOTItems: [...narrative.crossSWOTItems, { id: `cross-${crypto.randomUUID()}`, quadrant, linkedEntryIds: [], strategy: "", evidence: "" }] } });
  return <section className="panel narrative-workspace">
    <div className="section-head"><div><p className="eyebrow">SIP CHAPTER BUILDER</p><h2>School Situation & Governance Narrative</h2>
      <p className="muted">Build the narrative chapters of the elementary SIP. Enter school-specific facts only when supported by records or stakeholder evidence. Empty sections remain marked for completion in exports.</p></div>
      <div className="kpi-count"><strong>{completed}/{sections.length}</strong><span>sections drafted</span></div>
    </div>
    <div className="narrative-section-list">
      {sections.map(section => {
        const value = narrative[section.key];
        return <article className="narrative-section" key={section.key}>
          <div className="narrative-section-head"><div><h3>{section.title}</h3><span className={value.text.trim() ? "narrative-filled" : "narrative-empty"}>{value.text.trim() ? value.status : "Needs content"}</span></div></div>
          <p className="muted small">{section.prompt}</p>
          <textarea value={value.text} onChange={e => updateField(section.key, { text: e.target.value })} placeholder="Enter the school's narrative here. Leave blank if information is not yet available." rows={4}/>
          <div className="narrative-meta">
            <label>Evidence / source reference<input value={value.evidence} onChange={e => updateField(section.key, { evidence: e.target.value })} placeholder="Document title, school record, date, page, or consultation"/></label>
            <label>Review status<select value={value.status} onChange={e => updateField(section.key, { status: e.target.value as SIPNarrativeField["status"] })}><option value="draft">Draft</option><option value="reviewed">Reviewed by planning team</option></select></label>
          </div>
          {value.status === "reviewed" && !value.evidence.trim() && <p className="field-warning">Add an evidence reference before treating this narrative as reviewed.</p>}
        </article>;
      })}
    </div>
    <div className="narrative-team">
      <div className="section-head"><div><h3>School Planning Team</h3><p className="muted">Record actual members and their roles. Do not use placeholder names in the final approved plan.</p></div><button type="button" onClick={addMember}>+ Add member</button></div>
      {narrative.planningTeam.map((member, index) => <div className="narrative-member" key={index}>
        <label>Name<input value={member.name} onChange={e => updateMember(index, { name: e.target.value })}/></label>
        <label>Role / designation<input value={member.role} onChange={e => updateMember(index, { role: e.target.value })}/></label>
        <label>Sector<input value={member.sector} onChange={e => updateMember(index, { sector: e.target.value })} placeholder="School / Parent / LGU / Community"/></label>
        <button type="button" className="text-button" onClick={() => removeMember(index)}>Remove</button>
      </div>)}
      {narrative.planningTeam.length === 0 && <p className="muted small">No planning team members entered.</p>}
    </div>

    <div className="narrative-team">
      <div className="section-head"><div><h3>SMEA Monitoring Register</h3><p className="muted">Define measures, review schedules, owners, evidence, and adjustment triggers.</p></div><button type="button" onClick={addMonitoring}>+ Add measure</button></div>
      {narrative.monitoringItems.map((item, index) => <article className="narrative-structured-card" key={item.id}>
        <div className="narrative-member">
          {(["indicatorId","measure","reviewSchedule","responsiblePerson","evidenceSource","adjustmentTrigger"] as const).map(key => <label key={key}>{({indicatorId:"QBEDP Indicator ID",measure:"Measure / Target",reviewSchedule:"Review Schedule",responsiblePerson:"Responsible Person",evidenceSource:"Evidence Source",adjustmentTrigger:"Adjustment Trigger"})[key]}<input value={item[key]} onChange={e=>onChange({...sip,narrative:{...narrative,monitoringItems:narrative.monitoringItems.map((v,i)=>i===index?{...v,[key]:e.target.value}:v)}})}/></label>)}
          <button type="button" className="text-button" onClick={()=>removeMonitoring(item.id)}>Remove</button>
        </div>
      </article>)}
      {narrative.monitoringItems.length===0 && <p className="muted small">No SMEA measures entered.</p>}
    </div>
    <div className="narrative-team">
      <div className="section-head"><div><h3>Risk Register</h3><p className="muted">Record risks and responses as planning assumptions; do not present them as incidents without evidence.</p></div><button type="button" onClick={addRisk}>+ Add risk</button></div>
      {narrative.riskItems.map((item,index)=><article className="narrative-structured-card" key={item.id}>
        <div className="narrative-member">
          {(["risk","likelihood","impact","mitigation","contingency","owner","reviewTrigger","evidence"] as const).map(key=><label key={key}>{({risk:"Risk Statement",likelihood:"Likelihood",impact:"Impact",mitigation:"Mitigation",contingency:"Contingency Action",owner:"Risk Owner",reviewTrigger:"Review Trigger",evidence:"Evidence / Source"})[key]}<input value={item[key]} onChange={e=>onChange({...sip,narrative:{...narrative,riskItems:narrative.riskItems.map((v,i)=>i===index?{...v,[key]:e.target.value}:v)}})}/></label>)}
          <button type="button" className="text-button" onClick={()=>onChange({...sip,narrative:{...narrative,riskItems:narrative.riskItems.filter(v=>v.id!==item.id)}})}>Remove</button>
        </div>
      </article>)}
      {narrative.riskItems.length===0 && <p className="muted small">No risks entered.</p>}
    </div>
    <div className="narrative-team">
      <div className="section-head"><div><h3>Cross-SWOT Strategy Matrix</h3><p className="muted">Select saved SWOT entries and author the strategy with supporting rationale.</p></div></div>
      {(["SO","ST","WO","WT"] as const).map(quadrant=><div className="narrative-structured-card" key={quadrant}>
        <div className="section-head"><strong>{quadrant} Strategy</strong><button type="button" onClick={()=>addCross(quadrant)}>+ Add strategy</button></div>
        {narrative.crossSWOTItems.filter(item=>item.quadrant===quadrant).map(item=><div className="cross-swot-editor" key={item.id}>
          <div className="cross-swot-links">{(sip.swotEntries??[]).filter(entry => quadrant==="SO" ? ["strength","opportunity"].includes(entry.category) : quadrant==="ST" ? ["strength","threat"].includes(entry.category) : quadrant==="WO" ? ["weakness","opportunity"].includes(entry.category) : ["weakness","threat"].includes(entry.category)).map(entry=><label key={entry.id}><input type="checkbox" checked={item.linkedEntryIds.includes(entry.id)} onChange={e=>onChange({...sip,narrative:{...narrative,crossSWOTItems:narrative.crossSWOTItems.map(v=>v.id===item.id?{...v,linkedEntryIds:e.target.checked?[...v.linkedEntryIds,entry.id]:v.linkedEntryIds.filter(id=>id!==entry.id)}:v)}})}/>{entry.category.toUpperCase()}: {entry.title}</label>)}</div>
          <label>Strategy<input value={item.strategy} onChange={e=>onChange({...sip,narrative:{...narrative,crossSWOTItems:narrative.crossSWOTItems.map(v=>v.id===item.id?{...v,strategy:e.target.value}:v)}})}/></label>
          <label>Evidence / rationale<input value={item.evidence} onChange={e=>onChange({...sip,narrative:{...narrative,crossSWOTItems:narrative.crossSWOTItems.map(v=>v.id===item.id?{...v,evidence:e.target.value}:v)}})}/></label>
          <button type="button" className="text-button" onClick={()=>onChange({...sip,narrative:{...narrative,crossSWOTItems:narrative.crossSWOTItems.filter(v=>v.id!==item.id)}})}>Remove strategy</button>
        </div>)}
      </div>)}
      {narrative.crossSWOTItems.length===0 && <p className="muted small">No Cross-SWOT strategies entered.</p>}
    </div>
  </section>;
}