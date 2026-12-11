
const express = require("express");

const {
  validateWorkspaceSlug,
  validateCreateWorkspace,
} = require("../middleware/requestValidation");

const {
  checkSlug,
  create,
} = require("../controllers/workspaceSlugController");

const {
  authenticateUser,
} = require("../../../middleware/authMiddleware");

const router = express.Router();

// Public route: check whether a workspace slug is available
router.get("/slug/:slug", validateWorkspaceSlug, checkSlug);

// Protected route: create a workspace
router.post(
  "/",
  authenticateUser,
  validateCreateWorkspace,
  create
);

module.exports = router;
