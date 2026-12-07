
const crypto = require("crypto");
const prisma = require("../config/prisma");
const { sendInvitationEmail } = require("../services/emailService");

// ==========================================
// 1. WORKSPACES
// ==========================================

exports.getWorkspace = async (req, res, next) => {
try {
const workspace = await prisma.workspace.findUnique({
where: { id: req.auth.workspaceId },
});

if (!workspace) {
return res.status(404).json({
success: false,
message: "Workspace not found",
});
}

return res.json({ success: true, data: workspace });
} catch (error) {
next(error);
}
};

exports.updateWorkspace = async (req, res, next) => {
try {
const { name, timezone } = req.body;

const updated = await prisma.workspace.update({
where: { id: req.auth.workspaceId },
data: {
...(name !== undefined && { name }),
...(timezone !== undefined && { timezone }),
},
});

return res.json({ success: true, data: updated });
} catch (error) {
next(error);
}
};

// ==========================================
// 2. ROLES
// ==========================================

exports.getRoles = async (req, res, next) => {
try {
const roles = await prisma.role.findMany({
where: { workspaceId: req.auth.workspaceId },
orderBy: { createdAt: "asc" },
});

return res.json({ success: true, data: roles });
} catch (error) {
next(error);
}
};

exports.createRole = async (req, res, next) => {
try {
const { name, permissions } = req.body;

const role = await prisma.role.create({
data: {
workspaceId: req.auth.workspaceId,
name,
permissions: permissions || [],
},
});

return res.status(201).json({ success: true, data: role });
} catch (error) {
next(error);
}
};

// ==========================================
// 3. INVITATIONS
// ==========================================

exports.getInvites = async (req, res, next) => {
try {
const invites = await prisma.invite.findMany({
where: { workspaceId: req.auth.workspaceId },
orderBy: { createdAt: "desc" },
});

return res.json({
success: true,
data: invites,
});
} catch (error) {
next(error);
}
};

exports.createInvite = async (req, res, next) => {
try {
const { email, role } = req.body;

const token = crypto.randomBytes(32).toString("hex");

const tokenHash = crypto
.createHash("sha256")
.update(token)
.digest("hex");

const expiresAt = new Date(
Date.now() + 7 * 24 * 60 * 60 * 1000
);

const invite = await prisma.invite.create({
data: {
workspaceId: req.auth.workspaceId,
email: email.trim().toLowerCase(),
role: role || "EMPLOYEE",
tokenHash,
expiresAt,
},
});

const appUrl = (
process.env.APP_URL || "http://localhost:8080"
).replace(/\/$/, "");

const inviteUrl =
`${appUrl}/accept-invitation?token=${encodeURIComponent(token)}`;

await sendInvitationEmail(invite.email, inviteUrl);

return res.status(201).json({
success: true,
message: "Invitation sent successfully",
data: {
id: invite.id,
email: invite.email,
role: invite.role,
expiresAt: invite.expiresAt,
},
});
} catch (error) {
next(error);
}
};

exports.acceptInvite = async (req, res, next) => {
try {
const { token, fullName, department, jobTitle } = req.body;

const tokenHash = crypto
.createHash("sha256")
.update(token)
.digest("hex");

const invite = await prisma.invite.findUnique({
where: { tokenHash },
});

if (
!invite ||
invite.acceptedAt ||
invite.expiresAt <= new Date()
) {
return res.status(400).json({
success: false,
message: "Invalid, expired, or already used invitation",
});
}

const user = await prisma.user.findUnique({
where: { id: req.auth.userId },
select: {
id: true,
email: true,
},
});

if (!user) {
return res.status(404).json({
success: false,
message: "User account not found",
});
}

if (
user.email.toLowerCase() !== invite.email.toLowerCase()
) {
return res.status(403).json({
success: false,
message: "This invitation belongs to a different email address",
});
}

const employeeCode =
`EMP-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

const result = await prisma.$transaction(async (tx) => {
const existingMembership = await tx.workspaceMember.findUnique({
where: {
workspaceId_userId: {
workspaceId: invite.workspaceId,
userId: user.id,
},
},
});

if (existingMembership) {
throw new Error(
"You are already a member of this workspace"
);
}

const membership = await tx.workspaceMember.create({
data: {
workspaceId: invite.workspaceId,
userId: user.id,
role: invite.role,
},
});

const employee = await tx.employee.create({
data: {
workspaceId: invite.workspaceId,
userId: user.id,
employeeCode,
fullName,
department,
jobTitle,
},
});

await tx.invite.update({
where: { id: invite.id },
data: { acceptedAt: new Date() },
});

return { membership, employee };
});

return res.status(201).json({
success: true,
message: "Invitation accepted successfully",
data: result,
});
} catch (error) {
if (
error.message === "You are already a member of this workspace"
) {
return res.status(409).json({
success: false,
message: error.message,
});
}

next(error);
}
};

exports.revokeInvite = async (req, res, next) => {
try {
const existing = await prisma.invite.findFirst({
where: {
id: req.params.id,
workspaceId: req.auth.workspaceId,
},
});

if (!existing) {
return res.status(404).json({
success: false,
message: "Invite not found",
});
}

await prisma.invite.delete({
where: { id: existing.id },
});

return res.json({
success: true,
message: "Invitation revoked successfully",
});
} catch (error) {
next(error);
}
};

// ==========================================
// 4. EMPLOYEE DIRECTORY
// ==========================================

exports.getEmployees = async (req, res, next) => {
try {
const employees = await prisma.employee.findMany({
where: {
workspaceId: req.auth.workspaceId,
},
include: {
user: {
select: {
id: true,
email: true,
},
},
},
orderBy: {
createdAt: "desc",
},
});

return res.status(200).json({
success: true,
message: "Employees retrieved successfully",
total: employees.length,
data: employees,
});
} catch (error) {
next(error);
}
};

exports.createEmployee = async (req, res, next) => {
try {
const { fullName, department, jobTitle, userId } = req.body;

const employeeCode =
`EMP-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;

const employee = await prisma.employee.create({
data: {
workspaceId: req.auth.workspaceId,
employeeCode,
fullName,
department,
jobTitle,
...(userId && { userId }),
},
});

return res.status(201).json({
success: true,
message: "Employee created successfully",
data: employee,
});
} catch (error) {
next(error);
}
};

exports.updateEmployee = async (req, res, next) => {
try {
const { fullName, department, jobTitle } = req.body;

const existingEmployee = await prisma.employee.findFirst({
where: {
id: req.params.id,
workspaceId: req.auth.workspaceId,
},
});

if (!existingEmployee) {
return res.status(404).json({
success: false,
message: "Employee not found",
});
}

const employee = await prisma.employee.update({
where: { id: existingEmployee.id },
data: {
...(fullName !== undefined && { fullName }),
...(department !== undefined && { department }),
...(jobTitle !== undefined && { jobTitle }),
},
});

return res.json({
success: true,
message: "Employee updated successfully",
data: employee,
});
} catch (error) {
next(error);
}
};

// ==========================================
// 5. ONBOARDING
// ==========================================

exports.getOnboardingTasks = async (req, res, next) => {
try {
const tasks = await prisma.onboardingTask.findMany({
where: { workspaceId: req.auth.workspaceId },
orderBy: { dueDate: "asc" },
});

return res.json({ success: true, data: tasks });
} catch (error) {
next(error);
}
};

exports.toggleOnboardingTask = async (req, res, next) => {
try {
const existing = await prisma.onboardingTask.findFirst({
where: {
id: req.params.id,
workspaceId: req.auth.workspaceId,
},
});

if (!existing) {
return res.status(404).json({
success: false,
message: "Onboarding task not found",
});
}

const completed = Boolean(req.body.completed);

const task = await prisma.onboardingTask.update({
where: { id: existing.id },
data: {
completed,
completedAt: completed ? new Date() : null,
},
});

return res.json({ success: true, data: task });
} catch (error) {
next(error);
}
};

// Keep the controller name expected by workspaceRoutes.js
exports.toggleOnboarding = exports.toggleOnboardingTask;

// ==========================================
// 6. CHECK-INS
// ==========================================

exports.getCheckIns = async (req, res, next) => {
try {
const checkIns = await prisma.checkIn.findMany({
where: { workspaceId: req.auth.workspaceId },
orderBy: { createdAt: "desc" },
});

return res.json({ success: true, data: checkIns });
} catch (error) {
next(error);
}
};

exports.submitCheckIn = async (req, res, next) => {
try {
if (!req.employee) {
return res.status(404).json({
success: false,
message: "Employee profile not found",
});
}

const { mood, blockers, highlights } = req.body;

const checkIn = await prisma.checkIn.create({
data: {
workspaceId: req.auth.workspaceId,
employeeId: req.employee.id,
mood,
blockers,
highlights,
},
});

return res.status(201).json({
success: true,
data: checkIn,
});
} catch (error) {
next(error);
}
};

// ==========================================
// 7. PULSE SURVEYS
// ==========================================

exports.getSurveys = async (req, res, next) => {
try {
const surveys = await prisma.survey.findMany({
where: { workspaceId: req.auth.workspaceId },
include: {
_count: {
select: { responses: true },
},
},
orderBy: { createdAt: "desc" },
});

return res.json({ success: true, data: surveys });
} catch (error) {
next(error);
}
};

exports.createSurvey = async (req, res, next) => {
try {
const { title, questions, closesAt } = req.body;

const survey = await prisma.survey.create({
data: {
workspaceId: req.auth.workspaceId,
title,
questions,
closesAt: closesAt ? new Date(closesAt) : null,
},
});

return res.status(201).json({
success: true,
data: survey,
});
} catch (error) {
next(error);
}
};

exports.submitSurveyResponse = async (req, res, next) => {
try {
if (!req.employee) {
return res.status(404).json({
success: false,
message: "Employee profile not found",
});
}

const survey = await prisma.survey.findFirst({
where: {
id: req.params.id,
workspaceId: req.auth.workspaceId,
},
});

if (!survey) {
return res.status(404).json({
success: false,
message: "Survey not found",
});
}

if (survey.closesAt && new Date() > survey.closesAt) {
return res.status(400).json({
success: false,
message: "Survey is closed",
});
}

const response = await prisma.surveyResponse.create({
data: {
surveyId: survey.id,
employeeId: req.employee.id,
answers: req.body.answers,
},
});

return res.status(201).json({
success: true,
data: response,
});
} catch (error) {
next(error);
}
};