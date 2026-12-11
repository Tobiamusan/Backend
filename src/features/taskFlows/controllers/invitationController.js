
const { createInvitation } = require("../services/invitationService");

const sendInvitation = async (req, res, next) => {
  try {
    const { workspaceId, email, role } = req.body;

    const invitedById = req.user?.id || req.user?.userId;

    if (!invitedById) {
      return res.status(401).json({
        message: "Authenticated user information is missing",
      });
    }

    const invitation = await createInvitation({
      workspaceId,
      invitedById,
      email,
      role,
    });

    return res.status(201).json({
      message: "Invitation sent successfully",
      invitation,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { sendInvitation };
