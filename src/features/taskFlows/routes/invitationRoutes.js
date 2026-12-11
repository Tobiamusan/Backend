
const express = require("express");

const {
  sendInvitation,
} = require("../controllers/invitationController");

const {
  authorizeWorkspace,
} = require("../../../middleware/workspaceAuthorization");

const router = express.Router();

// Only Admins and HR Managers can send invitations
router.post(
  "/",
  authorizeWorkspace("ADMIN", "HR_MANAGER"),
  sendInvitation
);

module.exports = router;
