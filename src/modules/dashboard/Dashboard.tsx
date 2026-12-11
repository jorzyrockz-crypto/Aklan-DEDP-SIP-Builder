import type { SchoolSIP } from "../../domain/sip";
import { validateSchoolSIP } from "../../domain/validation";
export function Dashboard({ sip }: { sip: SchoolSIP }) {
  const issues = validateSchoolSIP(sip);
  const errors = issues.filter(i => i.severity === "error").length;
  const warnings = issues.filter(i => i.severity === "warning").length;
  const count = Object.values(sip.targets).filter(t => t.source !== "NA").length;
  const complete = Object.values(sip.targets).filter(t => t.source !== "NA" && t.baseline.value !== null && t.targets.every(v => v.value !== null)).length;
  return <div className="dashboard">
    <div className="welcome"><p className="eyebrow">SCHOOL PLANNING WORKSPACE</p><h2>{sip.school.name || "Your school"} SIP workspace</h2><p>Planning period {sip.school.planningStartYear}–{sip.school.planningEndYear}. Your work is stored locally on this device.</p></div>
    <div className="stat-grid">
      <Stat label="Indicators selected" value={count} />
      <Stat label="Targets complete" value={`${complete} / ${count}`} />
      <Stat label="PPAs" value={sip.planningPPAs.length} />
      <Stat label="AIP activities" value={sip.financialPlan.aipActivities.length} />
    </div>
    <section className="panel"><div className="section-head"><div><h3>Data quality</h3><p className="muted">Fix errors before exporting an official planning document.</p></div></div>
      <div className="quality-row"><span>Errors</span><strong>{errors}</strong></div>
      <div className="quality-row"><span>Warnings</span><strong>{warnings}</strong></div>
      {issues.slice(0, 5).map((issue, i) => <p className="issue-line" key={i}>{issue.message}</p>)}
      {issues.length === 0 && <p className="success-line">No validation issues found in entered data.</p>}
    </section>
  </div>;
}
function Stat({ label, value }: { label: string; value: string | number }) {
  return <div className="stat-card"><span>{label}</span><strong>{value}</strong></div>;
}