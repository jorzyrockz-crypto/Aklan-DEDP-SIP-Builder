import { useMemo, useState } from "react";
import { getDistricts, searchSchools, type SchoolDirectoryEntry } from "../../domain/schoolDirectory";
import type { SchoolSIP } from "../../domain/sip";

export function SchoolProfileEditor({ sip, onChange }: { sip: SchoolSIP; onChange: (next: SchoolSIP) => void }) {
  const [query, setQuery] = useState("");
  const [district, setDistrict] = useState("");
  const [showResults, setShowResults] = useState(false);
  const results = useMemo(() => searchSchools(query, district).slice(0, 30), [query, district]);
  function updateProfile(patch: Partial<SchoolSIP["school"]>) {
    const nextSchool = { ...sip.school, ...patch };
    if (nextSchool.planningEndYear < nextSchool.planningStartYear) nextSchool.planningEndYear = nextSchool.planningStartYear;
    const targetCount = Math.max(1, nextSchool.planningEndYear - nextSchool.planningStartYear + 1);
    const nextTargets = Object.fromEntries(Object.entries(sip.targets).map(([id, record]) => [
      id, { ...record, targets: Array.from({ length: targetCount }, (_, index) => record.targets[index] ?? { value: null, status: "missing" as const, source: "none" as const }) }
    ]));
    onChange({ ...sip, school: nextSchool, targets: nextTargets,
      financialPlan: { ...sip.financialPlan, periodStart: nextSchool.planningStartYear, periodEnd: nextSchool.planningEndYear } });
  }
  function chooseSchool(school: SchoolDirectoryEntry) {
    updateProfile({ name: school.name, schoolId: school.schoolId, district: school.district });
    setQuery(`${school.name} · ${school.schoolId}`);
    setShowResults(false);
  }
  return <section className="panel">
    <p className="eyebrow">SCHOOL PROFILE</p><h2>Identify your school</h2>
    <p className="muted">Choose from the imported SDO Aklan directory (source: SY 2024–2025). Confirm current details before using them in an official plan.</p>
    <div className="school-search-grid">
      <label>Search by school name or ID<input value={query} onFocus={() => setShowResults(true)} onChange={e => { setQuery(e.target.value); setShowResults(true); }} placeholder="e.g. Oquendo or 114656"/></label>
      <label>District<select value={district} onChange={e => { setDistrict(e.target.value); setShowResults(true); }}><option value="">All districts</option>{getDistricts().map(d => <option key={d} value={d}>{d}</option>)}</select></label>
    </div>
    {showResults && <div className="school-results">{results.map(school => <button type="button" key={school.schoolId} onClick={() => chooseSchool(school)}>
      <span><strong>{school.name}</strong><small>{school.district} District · {school.schoolId}</small></span><span className="source-tag">SY 2024–25</span>
    </button>)}{results.length === 0 && <p className="muted">No matching schools. Try a shorter search or another district.</p>}
    {results.length === 30 && <p className="muted small">Showing the first 30 matches. Refine your search to narrow the list.</p>}</div>}
    <div className="profile-fields">
      <label>School name<input value={sip.school.name} onChange={e => updateProfile({name:e.target.value})}/></label>
      <label>School ID<input value={sip.school.schoolId} onChange={e => updateProfile({schoolId:e.target.value})}/></label>
      <label>District<input value={sip.school.district} onChange={e => updateProfile({district:e.target.value})}/></label>
      <label>School head<input value={sip.school.schoolHead} onChange={e => updateProfile({schoolHead:e.target.value})}/></label>
      <label>School level<select value={sip.school.schoolLevel} onChange={e => updateProfile({schoolLevel:e.target.value as SchoolSIP["school"]["schoolLevel"]})}><option value="K6">K–6</option><option value="K10">K–10</option><option value="K12">K–12</option><option value="SEC">Secondary</option></select></label>
      <label>SIP planning start year<input type="number" min="2000" max="2100" value={sip.school.planningStartYear} onChange={e => updateProfile({planningStartYear:Math.min(2100,Math.max(2000,Number(e.target.value || sip.school.planningStartYear)))})}/></label>
      <label>SIP planning end year<input type="number" min={sip.school.planningStartYear} max="2100" value={sip.school.planningEndYear} onChange={e => updateProfile({planningEndYear:Math.min(2100,Math.max(sip.school.planningStartYear,Number(e.target.value || sip.school.planningEndYear)))})}/></label>
    </div>
    <p className="muted small">Changing the planning period resizes annual target fields and the Financial Plan while preserving existing entries by year position. Newly added years start blank.</p>
    <p className="muted small">Directory entries remain marked for review because the source is SY 2024–2025. Selection does not certify that the details are current.</p>
  </section>;
}
