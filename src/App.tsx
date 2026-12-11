import { useEffect, useState } from "react";
import { createEmptySchoolSIP, type SchoolSIP } from "./domain/sip";
import { loadSchool, saveSchool } from "./data/database";
import { navigation, type NavigationId } from "./app/navigation";
import { Dashboard } from "./modules/dashboard/Dashboard";
import { DocumentStudio } from "./modules/documents/DocumentStudio";
import { SchoolProfileEditor } from "./modules/school/SchoolProfileEditor";
import { KPIWorkspace } from "./modules/kpi/KPIWorkspace";
import { TargetsWorkspace } from "./modules/targets/TargetsWorkspace";
import { SWOTWorkspace } from "./modules/swot/SWOTWorkspace";
import { ImprovementPlanner } from "./modules/improvement/ImprovementPlanner";
import { PPADirectory } from "./modules/ppa/PPADirectory";
import { FinanceWorkspace } from "./modules/finance/FinanceWorkspace";
import { SIPNarrativeWorkspace } from "./modules/narrative/SIPNarrativeWorkspace";
import { SettingsWorkspace } from "./modules/settings/SettingsWorkspace";

const initialSchool = {
  id: "new-school", name: "Your School Name", schoolId: "", schoolLevel: "K6" as const,
  district: "", division: "Aklan", region: "VI", schoolHead: "",
  schoolYear: "2026-2027", planningStartYear: 2026, planningEndYear: 2028
};
export default function App() {
  const [sip, setSip] = useState<SchoolSIP>(() => createEmptySchoolSIP(initialSchool));
  const [page, setPage] = useState<NavigationId>("dashboard");
  const [ready, setReady] = useState(false);
  useEffect(() => { void loadSchool(sip.id).then(saved => { if (saved) setSip(saved); setReady(true); }); }, []);
  useEffect(() => { if (ready) void saveSchool({ ...sip, updatedAt: new Date().toISOString() }); }, [sip, ready]);
  const groups = [...new Set(navigation.map(n => n.group))];
  return <div className="app-shell">
    <aside className="sidebar"><div className="brand"><span className="brand-mark">A</span><div><strong>Aklan DEDP</strong><small>SIP Builder</small></div></div>
      {groups.map(group => <div className="nav-group" key={group}><p>{group}</p>{navigation.filter(n => n.group === group).map(item => <button key={item.id} className={page === item.id ? "active" : ""} onClick={() => setPage(item.id)}>{item.label}</button>)}</div>)}
      <div className="sidebar-foot"><span className="offline-dot"/> Offline-first workspace</div>
    </aside>
    <main className="main-area"><header className="topbar"><span>Schools Division of Aklan</span><span className="save-state">{ready ? "Local workspace" : "Loading…"}</span></header>
      <div className="page-wrap">
        {page === "dashboard" && <Dashboard sip={sip}/>}
        {page === "documents" && <DocumentStudio sip={sip}/>}
        {page === "kpi" && <KPIWorkspace sip={sip} onChange={setSip}/>}
        {page === "targets" && <TargetsWorkspace sip={sip} onChange={setSip}/>}
        {page === "swot" && <SWOTWorkspace sip={sip} onChange={setSip}/>}
        {page === "improvement" && <ImprovementPlanner sip={sip} onChange={setSip}/>}
        {page === "narrative" && <SIPNarrativeWorkspace sip={sip} onChange={setSip}/>}
        {page === "ppas" && <PPADirectory sip={sip} onChange={setSip}/>}
        {page === "finance" && <FinanceWorkspace sip={sip} onChange={setSip}/>}
        {page === "school" && <SchoolProfileEditor sip={sip} onChange={setSip}/>}
        {page === "settings" && <SettingsWorkspace/>}
        {page === "monitoring" && <section className="panel"><p className="eyebrow">MONITORING & EVALUATION</p><h2>School monitoring</h2><p className="muted">Use the structured SMEA register in SIP Narrative Chapters to define monitoring measures, responsible persons, review schedules, and adjustment triggers. Accomplishment tracking is the next workspace to be completed.</p></section>}
      </div>
    </main>
  </div>;
}
