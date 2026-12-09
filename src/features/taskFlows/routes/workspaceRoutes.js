const express = require("express");
const {
  validateWorkspaceSlug,
  validateCreateWorkspace,
} = require("../middleware/requestValidation");
const {
  checkSlug,
  create,
} = require("../controllers/workspaceSlugController");

const router = express.Router();

router.get("/slug/:slug", validateWorkspaceSlug, checkSlug);
router.post("/", validateCreateWorkspace, create);

module.exports = router;
