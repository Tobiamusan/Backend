
const prisma = require("../../../config/prisma");
const transporter = require("../../../config/email");
const crypto = require("crypto");

const createInvitation = async ({
  workspaceId,
  invitedById,
  email,
  role = "EMPLOYEE",
}) => {
  const normalizedEmail = String(email || "").trim().toLowerCase();

  if (!workspaceId || !invitedById) {
    const error = new Error("Workspace and inviter are required");
    error.statusCode = 400;
    throw error;
  }

  if (!normalizedEmail) {
    const error = new Error("Email is required");
    error.statusCode = 400;
    throw error;
  }

  if (!["ADMIN", "HR_MANAGER", "EMPLOYEE"].includes(role)) {
    const error = new Error("Invalid invitation role");
    error.statusCode = 400;
    throw error;
  }

  // Verify the inviter's workspace membership and role.
  const membership = await prisma.workspaceMember.findUnique({
    where: {
      workspaceId_userId: {
        workspaceId,
        userId: invitedById,
      },
    },
  });

  if (!membership) {
    const error = new Error("You are not a member of this workspace");
    error.statusCode = 403;
    throw error;
  }

  if (!["ADMIN", "HR_MANAGER"].includes(membership.role)) {
    const error = new Error("You do not have permission to send invitations");
    error.statusCode = 403;
    throw error;
  }

  // Only an ADMIN can invite another ADMIN.
  if (membership.role === "HR_MANAGER" && role === "ADMIN") {
    const error = new Error("HR Managers cannot invite ADMIN users");
    error.statusCode = 403;
    throw error;
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
  });

  if (!workspace) {
    const error = new Error("Workspace not found");
    error.statusCode = 404;
    throw error;
  }

  const rawToken = crypto.randomBytes(32).toString("hex");

  const tokenHash = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const invitation = await prisma.invite.create({
    data: {
      workspaceId,
      invitedById,
      email: normalizedEmail,
      role,
      tokenHash,
      expiresAt,
    },
  });

  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    await prisma.invite.delete({
      where: { id: invitation.id },
    });

    throw new Error("APP_URL is not configured");
  }

  const invitationLink =
    `${appUrl.replace(/\/+$/, "")}/accept-invitation?token=${rawToken}`;

  try {
    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: normalizedEmail,
      subject: `Invitation to join ${workspace.name} on HRStack`,
      text: `You have been invited to join ${workspace.name} on HRStack. Accept your invitation here: ${invitationLink}`,
      html: `
        <h2>You're invited to HRStack!</h2>
        <p>You have been invited to join <strong>${workspace.name}</strong>.</p>
        <p>Click below to accept your invitation:</p>
        <a href="${invitationLink}">Accept Invitation</a>
        <p>This invitation expires in 7 days.</p>
      `,
    });
  } catch (error) {
    await prisma.invite.delete({
      where: { id: invitation.id },
    });

    throw error;
  }

  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    expiresAt: invitation.expiresAt,
  };
};

module.exports = { createInvitation };
