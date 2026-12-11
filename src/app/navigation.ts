export const navigation = [
  { id: "dashboard", label: "Overview", group: "Workspace" },
  { id: "school", label: "School Profile", group: "Workspace" },
  { id: "kpi", label: "QBEDP Indicators", group: "Planning" },
  { id: "stock-taking", label: "Stock Taking", group: "Planning" },
  { id: "targets", label: "Targets & Baselines", group: "Planning" },
  { id: "swot", label: "SWOT Studio", group: "Planning" },
  { id: "improvement", label: "Improvement Planning", group: "Planning" },
  { id: "narrative", label: "SIP Narrative Chapters", group: "Planning" },
  { id: "ppas", label: "PPA Directory", group: "Planning" },
  { id: "finance", label: "Financial Plan & AIP", group: "Resources" },
  { id: "documents", label: "Document Studio", group: "Resources" },
  { id: "monitoring", label: "Monitoring", group: "Management" },
  { id: "settings", label: "Settings", group: "Management" }
] as const;
export type NavigationId = typeof navigation[number]["id"];
