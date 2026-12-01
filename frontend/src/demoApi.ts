import type { Activity, Approval, AuthUser, Change, ImpactAssessment } from "./api/client";

const DEMO_USER: AuthUser = { username: "admin.demo", role: "admin" };

let demoChanges: Change[] = [
  {
    id: "CHG-1001",
    title: "Upgrade LIMS audit-trail retention threshold to 7 years",
    description: "Align archive policy configuration with 21 CFR Part 11 retention guidance.",
    system_name: "LIMS-Core",
    change_type: "configuration",
    priority: "high",
    status: "pending_approval",
    requester: "requester.demo",
    business_justification: "Maintain regulatory audit readiness across QC labs.",
    target_implementation_date: "2026-12-15",
    created_at: "2026-11-10T14:20:00Z",
    updated_at: "2026-11-14T09:15:00Z",
  },
  {
    id: "CHG-1002",
    title: "Update bioreactor temperature alarm threshold tolerance",
    description: "Adjust alert band from +/- 1.5C to +/- 1.0C for upstream suite B.",
    system_name: "SCADA-Bio-02",
    change_type: "standard",
    priority: "medium",
    status: "verification",
    requester: "requester.demo",
    business_justification: "Earlier excursion detection during fermentation phase.",
    target_implementation_date: "2026-12-05",
    created_at: "2026-11-02T10:00:00Z",
    updated_at: "2026-11-22T16:40:00Z",
  },
  {
    id: "CHG-1003",
    title: "Add dual-signoff check for batch release override",
    description: "Require secondary QA reviewer confirmation before release exception.",
    system_name: "MES-Release",
    change_type: "emergency",
    priority: "critical",
    status: "draft",
    requester: "requester.demo",
    business_justification: "Prevent single-user override without independent review.",
    target_implementation_date: "2026-12-01",
    created_at: "2026-11-24T11:30:00Z",
    updated_at: "2026-11-24T11:30:00Z",
  },
];

const demoImpacts = new Map<string, ImpactAssessment>([
  [
    "CHG-1001",
    {
      id: "IMP-1001",
      change_id: "CHG-1001",
      affects_validated_state: true,
      affects_part11_controls: true,
      affects_data_integrity: true,
      affects_training: false,
      affects_sops: true,
      risk_summary: "Impacts Part 11 archive retention; requires OQ regression test.",
      residual_risk: "medium",
      assessor: "qa.demo",
      assessed_at: "2026-11-12T15:00:00Z",
    },
  ],
  [
    "CHG-1002",
    {
      id: "IMP-1002",
      change_id: "CHG-1002",
      affects_validated_state: true,
      affects_part11_controls: false,
      affects_data_integrity: true,
      affects_training: true,
      affects_sops: true,
      risk_summary: "Tightens alarm band; requires IQ/OQ alarm verification.",
      residual_risk: "low",
      assessor: "qa.demo",
      assessed_at: "2026-11-05T13:20:00Z",
    },
  ],
]);

const demoActivities = new Map<string, Activity[]>([
  [
    "CHG-1001",
    [
      { id: 1, change_id: "CHG-1001", actor: "requester.demo", action: "created", detail: "Drafted change request", created_at: "2026-11-10T14:20:00Z" },
      { id: 2, change_id: "CHG-1001", actor: "requester.demo", action: "submitted", detail: "Moved to impact_assessment", created_at: "2026-11-11T09:00:00Z" },
      { id: 3, change_id: "CHG-1001", actor: "qa.demo", action: "impact_assessed", detail: "Residual risk: medium", created_at: "2026-11-12T15:00:00Z" },
    ],
  ],
  [
    "CHG-1002",
    [
      { id: 4, change_id: "CHG-1002", actor: "requester.demo", action: "created", detail: "Drafted change request", created_at: "2026-11-02T10:00:00Z" },
      { id: 5, change_id: "CHG-1002", actor: "qa.demo", action: "approved", detail: "Approved for implementation", created_at: "2026-11-08T11:10:00Z" },
      { id: 6, change_id: "CHG-1002", actor: "eng.demo", action: "verification", detail: "Ready for post-change verification", created_at: "2026-11-22T16:40:00Z" },
    ],
  ],
]);

let loggedIn = true;

function pushActivity(changeId: string, actor: string, action: string, detail: string) {
  const list = demoActivities.get(changeId) ?? [];
  list.push({ id: Date.now(), change_id: changeId, actor, action, detail, created_at: new Date().toISOString() });
  demoActivities.set(changeId, list);
}

export const demoApi = {
  sessionUser: (): AuthUser | null => (loggedIn ? DEMO_USER : null),
  login: async (username: string, _password: string): Promise<AuthUser> => {
    loggedIn = true;
    return { username: username || DEMO_USER.username, role: "admin" };
  },
  logout: () => {
    loggedIn = false;
  },
  health: async () => ({ status: "ok", data_classification: "synthetic portfolio data" }),
  listChanges: async (status?: string) => (status ? demoChanges.filter((c) => c.status === status) : [...demoChanges]),
  getChange: async (id: string) => {
    const found = demoChanges.find((c) => c.id === id);
    if (!found) throw new Error("Change not found");
    return found;
  },
  createChange: async (body: Record<string, unknown>): Promise<Change> => {
    const id = `CHG-${1000 + demoChanges.length + 1}`;
    const now = new Date().toISOString();
    const created: Change = {
      id,
      title: String(body.title ?? "Untitled change"),
      description: String(body.description ?? ""),
      system_name: String(body.system_name ?? "LIMS-Demo"),
      change_type: String(body.change_type ?? "standard"),
      priority: String(body.priority ?? "medium"),
      status: "draft",
      requester: DEMO_USER.username,
      business_justification: String(body.business_justification ?? ""),
      target_implementation_date: String(body.target_implementation_date ?? "2026-12-30"),
      created_at: now,
      updated_at: now,
    };
    demoChanges = [created, ...demoChanges];
    pushActivity(id, DEMO_USER.username, "created", "Created in synthetic demo mode");
    return created;
  },
  submit: async (id: string, actor: string): Promise<Change> => {
    const c = await demoApi.getChange(id);
    c.status = "impact_assessment";
    c.updated_at = new Date().toISOString();
    pushActivity(id, actor || DEMO_USER.username, "submitted", "Submitted for impact assessment");
    return { ...c };
  },
  impact: async (id: string, body: Record<string, unknown>): Promise<ImpactAssessment> => {
    const c = await demoApi.getChange(id);
    const imp: ImpactAssessment = {
      id: `IMP-${id}`,
      change_id: id,
      affects_validated_state: Boolean(body.affects_validated_state),
      affects_part11_controls: Boolean(body.affects_part11_controls),
      affects_data_integrity: Boolean(body.affects_data_integrity),
      affects_training: Boolean(body.affects_training),
      affects_sops: Boolean(body.affects_sops),
      risk_summary: String(body.risk_summary ?? ""),
      residual_risk: (body.residual_risk as "low" | "medium" | "high") ?? "low",
      assessor: DEMO_USER.username,
      assessed_at: new Date().toISOString(),
    };
    demoImpacts.set(id, imp);
    c.status = "pending_approval";
    c.updated_at = new Date().toISOString();
    pushActivity(id, DEMO_USER.username, "impact_assessed", `Residual risk: ${imp.residual_risk}`);
    return imp;
  },
  getImpact: async (id: string): Promise<ImpactAssessment> => {
    const imp = demoImpacts.get(id);
    if (!imp) throw new Error("Impact assessment not found");
    return imp;
  },
  approve: async (id: string, body: Record<string, unknown>): Promise<Approval> => {
    const c = await demoApi.getChange(id);
    const decision = (body.decision as "approve" | "reject" | "request_info") ?? "approve";
    if (decision === "approve") c.status = "approved";
    if (decision === "reject") c.status = "rejected";
    c.updated_at = new Date().toISOString();
    pushActivity(id, DEMO_USER.username, decision, String(body.comment ?? ""));
    return {
      id: `APR-${Date.now()}`,
      change_id: id,
      role: String(body.role ?? "Quality"),
      decision,
      comment: String(body.comment ?? ""),
      actor: DEMO_USER.username,
      decided_at: new Date().toISOString(),
    };
  },
  advance: async (id: string, actor: string): Promise<Change> => {
    const c = await demoApi.getChange(id);
    const nextMap: Record<string, string> = {
      approved: "implementing",
      implementing: "verification",
      verification: "closed",
    };
    c.status = nextMap[c.status] ?? "closed";
    c.updated_at = new Date().toISOString();
    pushActivity(id, actor || DEMO_USER.username, c.status, `Transitioned to ${c.status}`);
    return { ...c };
  },
  activity: async (id: string): Promise<Activity[]> => [...(demoActivities.get(id) ?? [])],
  getSchema: async (_name: string): Promise<Record<string, unknown>> => ({}),
};
