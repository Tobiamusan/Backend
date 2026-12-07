const crypto = require("crypto");
const prisma = require("../config/prisma");

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const wsId = (req) => req.auth?.workspaceId || req.workspaceId;

const listModel = (model, orderBy = { createdAt: "desc" }, take) =>
  wrap(async (req, res) => {
    const data = await prisma[model].findMany({ where: { workspaceId: wsId(req) }, orderBy, ...(take && { take }) });
    res.json({ success: true, data });
  });

const findOne = (model, label) =>
  wrap(async (req, res) => {
    const data = await prisma[model].findFirst({ where: { id: req.params.id, workspaceId: wsId(req) } });
    if (!data) return res.status(404).json({ success: false, message: `${label} not found` });
    res.json({ success: true, data });
  });

const delOne = (model, message) =>
  wrap(async (req, res) => {
    await prisma[model].deleteMany({ where: { id: req.params.id, workspaceId: wsId(req) } });
    res.json({ success: true, message });
  });

// 1. WORKSPACES
exports.getWorkspace = wrap(async (req, res) => {
  const workspace = await prisma.workspace.findUnique({ where: { id: wsId(req) } });
  if (!workspace) return res.status(404).json({ success: false, message: "Workspace not found" });
  res.json({ success: true, data: workspace });
});

exports.updateWorkspace = wrap(async (req, res) => {
  const { name, slug } = req.body;
  const data = await prisma.workspace.update({
    where: { id: wsId(req) },
    data: { ...(name !== undefined && { name }), ...(slug !== undefined && { slug }) },
  });
  res.json({ success: true, data });
});

// 2. ROLES
exports.getRoles = wrap(async (req, res) =>
  res.json({
    success: true,
    data: [
      { id: "OWNER", name: "OWNER", permissions: ["*"] },
      { id: "ADMIN", name: "ADMIN", permissions: ["manage_workspace", "manage_members", "manage_leave", "manage_documents"] },
      { id: "MANAGER", name: "MANAGER", permissions: ["approve_leave", "view_employees", "view_checkins"] },
      { id: "EMPLOYEE", name: "EMPLOYEE", permissions: ["self_service", "request_leave", "submit_checkin"] },
    ],
  })
);

exports.createRole = wrap(async (req, res) => {
  const slug = req.body.name.toUpperCase().replace(/\s+/g, "_");
  res.status(201).json({ success: true, data: { id: slug, name: slug, permissions: req.body.permissions || [] } });
});

// 3. INVITES
exports.getInvites = listModel("invite");

exports.createInvite = wrap(async (req, res) => {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const invite = await prisma.invite.create({
    data: {
      workspaceId: wsId(req),
      email: req.body.email.toLowerCase().trim(),
      role: req.body.role || req.body.roleId || "EMPLOYEE",
      tokenHash,
      expiresAt: new Date(Date.now() + 7 * 86400000),
    },
  });
  res.status(201).json({ success: true, message: "Invite created successfully", data: { ...invite, token: rawToken } });
});

exports.acceptInvite = wrap(async (req, res) => {
  const userId = req.auth?.userId || req.user?.id;
  const tokenHash = crypto.createHash("sha256").update(req.body.token).digest("hex");
  const invite = await prisma.invite.findUnique({ where: { tokenHash } });
  if (!invite || invite.acceptedAt || invite.expiresAt <= new Date()) {
    return res.status(400).json({ success: false, message: "Invalid, already used, or expired invite token" });
  }
  const role = invite.role || "EMPLOYEE";
  await prisma.workspaceMember.upsert({
    where: { workspaceId_userId: { workspaceId: invite.workspaceId, userId } },
    update: { role },
    create: { workspaceId: invite.workspaceId, userId, role },
  });
  await prisma.invite.update({ where: { id: invite.id }, data: { acceptedAt: new Date() } });
  res.json({ success: true, message: "Invite accepted successfully" });
});

exports.revokeInvite = wrap(async (req, res) => {
  const deleted = await prisma.invite.deleteMany({ where: { id: req.params.id, workspaceId: wsId(req) } });
  if (!deleted.count) return res.status(404).json({ success: false, message: "Invite not found" });
  res.json({ success: true, message: "Invite revoked successfully" });
});

// 4. EMPLOYEES
exports.getEmployees = listModel("employee", { createdAt: "asc" });
exports.getEmployeeById = findOne("employee", "Employee");
exports.deleteEmployee = delOne("employee", "Employee removed");

exports.createEmployee = wrap(async (req, res) => {
  const { userId, employeeCode, fullName, department, jobTitle, workMode } = req.body;
  const data = await prisma.employee.create({
    data: {
      workspaceId: wsId(req),
      userId,
      employeeCode: employeeCode || `EMP-${Date.now().toString().slice(-4)}`,
      fullName: fullName || "New Employee",
      department,
      jobTitle,
      workMode: workMode || "HYBRID",
    },
  });
  res.status(201).json({ success: true, data });
});

exports.updateEmployee = wrap(async (req, res) => {
  const { fullName, department, jobTitle, workMode, leaveBalance } = req.body;
  const data = await prisma.employee.updateMany({
    where: { id: req.params.id, workspaceId: wsId(req) },
    data: {
      ...(fullName !== undefined && { fullName }),
      ...(department !== undefined && { department }),
      ...(jobTitle !== undefined && { jobTitle }),
      ...(workMode !== undefined && { workMode }),
      ...(leaveBalance !== undefined && { leaveBalance: Number(leaveBalance) }),
    },
  });
  res.json({ success: true, data });
});

// 5. ONBOARDING & CHECK-INS
exports.getOnboarding = listModel("onboardingChecklist", { createdAt: "asc" });

exports.createOnboarding = wrap(async (req, res) => {
  const { title, items } = req.body;
  let employeeId = req.body.employeeId || req.employee?.id;
  if (!employeeId) {
    const emp = await prisma.employee.findFirst({ where: { workspaceId: wsId(req) }, select: { id: true } });
    employeeId = emp?.id;
  }
  if (!employeeId) return res.status(400).json({ success: false, message: "No employee found in workspace" });

  const data = await prisma.onboardingChecklist.create({
    data: {
      workspace: { connect: { id: wsId(req) } },
      employee: { connect: { id: employeeId } },
      title,
      items: Array.isArray(items) ? items : [{ id: "1", title, completed: false }],
    },
  });
  res.status(201).json({ success: true, data });
});

exports.toggleOnboarding = wrap(async (req, res) => {
  const checklist = await prisma.onboardingChecklist.findFirst({
    where: { id: req.params.id, workspaceId: wsId(req) },
  });
  if (!checklist) return res.status(404).json({ success: false, message: "Onboarding checklist not found" });

  const existingItems = Array.isArray(checklist.items) ? checklist.items : [];
  const completed = Boolean(req.body.completed);
  const updatedItems = req.body.items
    ? req.body.items
    : existingItems.map((item) => ({ ...item, completed }));

  const data = await prisma.onboardingChecklist.update({
    where: { id: checklist.id },
    data: { items: updatedItems },
  });
  res.json({ success: true, data });
});

exports.getCheckIns = listModel("checkIn");

const MOOD_SCORES = {
  GREAT: 5,
  GOOD: 4,
  OKAY: 3,
  STRESSED: 2,
  BURNT_OUT: 1,
};

exports.submitCheckIn = wrap(async (req, res) => {
  const { mood, highlights, wins, blockers } = req.body;
  const moodStr = String(mood).toUpperCase();
  const moodScore = typeof mood === "number" ? mood : MOOD_SCORES[moodStr] ?? (Number(mood) || 3);

  const data = await prisma.checkIn.create({
    data: {
      workspaceId: wsId(req),
      ...(req.employee?.id && { employeeId: req.employee.id }),
      moodScore,
      wins: wins ?? highlights ?? null,
      blockers: blockers || null,
    },
  });
  res.status(201).json({ success: true, data });
});

// 6. SURVEYS, HOLIDAYS, ASSETS & AUDIT LOGS
exports.getSurveys = listModel("survey");
exports.getSurveyById = findOne("survey", "Survey");
exports.deleteSurvey = delOne("survey", "Survey deleted");
exports.getHolidays = listModel("holiday", { date: "asc" });
exports.getAssets = listModel("asset");
exports.getAuditLogs = listModel("auditLog", { createdAt: "desc" }, 50);

exports.createSurvey = wrap(async (req, res) => {
  const { title, questions, status } = req.body;
  const data = await prisma.survey.create({
    data: {
      workspaceId: wsId(req),
      title,
      questions,
      ...(status && { status }),
    },
  });
  res.status(201).json({ success: true, data });
});

exports.updateSurvey = wrap(async (req, res) => {
  const data = await prisma.survey.updateMany({ where: { id: req.params.id, workspaceId: wsId(req) }, data: req.body });
  res.json({ success: true, data });
});

exports.submitSurveyResponse = wrap(async (req, res) => {
  const survey = await prisma.survey.findFirst({
    where: { id: req.params.id, workspaceId: wsId(req) },
  });
  if (!survey) return res.status(404).json({ success: false, message: "Survey not found" });

  const existing = Array.isArray(survey.responses) ? survey.responses : [];
  const entry = {
    employeeId: req.employee?.id || req.auth?.userId || null,
    answers: req.body.answers,
    submittedAt: new Date().toISOString(),
  };

  const data = await prisma.survey.update({
    where: { id: survey.id },
    data: { responses: [...existing, entry] },
  });
  res.status(201).json({ success: true, data });
});

// 7. ROUTE ALIASES
Object.assign(exports, {
  getEmployee: exports.getEmployeeById,
  listEmployees: exports.getEmployees,
  removeEmployee: exports.deleteEmployee,
  getOnboardingTasks: exports.getOnboarding,
  listOnboarding: exports.getOnboarding,
  toggleOnboardingTask: exports.toggleOnboarding,
  completeOnboardingTask: exports.toggleOnboarding,
  updateOnboarding: exports.toggleOnboarding,
  updateOnboardingTask: exports.toggleOnboarding,
  listCheckIns: exports.getCheckIns,
  listSurveys: exports.getSurveys,
  getSurvey: exports.getSurveyById,
  closeSurvey: exports.updateSurvey,
});