
const prisma = require("../../../config/prisma");
const crypto = require("crypto");

const acceptInvitation = async ({ token, userId, email }) => {
  if (!token || !userId || !email) {
    const error = new Error("Token, user ID, and email are required");
    error.statusCode = 400;
    throw error;
  }

  const normalizedEmail = String(email).trim().toLowerCase();

  const tokenHash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  return prisma.$transaction(async (tx) => {
    const invitation = await tx.invite.findUnique({
      where: { tokenHash },
    });

    if (!invitation) {
      const error = new Error("Invalid invitation");
      error.statusCode = 404;
      throw error;
    }

    if (invitation.acceptedAt) {
      const error = new Error("Invitation has already been accepted");
      error.statusCode = 400;
      throw error;
    }

    if (invitation.expiresAt <= new Date()) {
      const error = new Error("Invitation has expired");
      error.statusCode = 400;
      throw error;
    }

    if (invitation.email.trim().toLowerCase() !== normalizedEmail) {
      const error = new Error(
        "This invitation belongs to another email address"
      );
      error.statusCode = 403;
      throw error;
    }

    await tx.workspaceMember.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: invitation.workspaceId,
          userId,
        },
      },
      update: {},
      create: {
        workspaceId: invitation.workspaceId,
        userId,
        role: invitation.role,
      },
    });

    await tx.invite.update({
      where: { id: invitation.id },
      data: { acceptedAt: new Date() },
    });

    return {
      message: "Invitation accepted successfully",
      workspaceId: invitation.workspaceId,
      role: invitation.role,
    };
  });
};

module.exports = { acceptInvitation };
