
const prisma = require("../config/prisma");

const authorizeWorkspace = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      // Get the authenticated user's ID
      const userId = req.user?.id || req.user?.userId;

      if (!userId) {
        return res.status(401).json({
          message: "Authentication required.",
        });
      }

      // Get workspace ID from the route or request body
      const workspaceId =
        req.params.workspaceId || req.body.workspaceId;

      if (!workspaceId) {
        return res.status(400).json({
          message: "Workspace ID is required.",
        });
      }

      // Check whether the user belongs to this workspace
      const membership = await prisma.workspaceMember.findUnique({
        where: {
          workspaceId_userId: {
            workspaceId,
            userId,
          },
        },
      });

      if (!membership) {
        return res.status(403).json({
          message: "You are not a member of this workspace.",
        });
      }

      // Check whether the user's role is permitted
      if (!allowedRoles.includes(membership.role)) {
        return res.status(403).json({
          message: "You do not have permission to perform this action.",
        });
      }

      // Make workspace membership available to controllers
      req.workspaceMember = membership;

      return next();
    } catch (error) {
      return next(error);
    }
  };
};

module.exports = { authorizeWorkspace };
