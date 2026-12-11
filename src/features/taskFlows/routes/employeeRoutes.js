
const express = require("express");

const {
  getAll,
  getOne,
  create,
  update,
  remove,
} = require("../controllers/employeeController");

const {
  authorizeWorkspace,
} = require("../../../middleware/workspaceAuthorization");

const router = express.Router();

// All workspace members can view employees
router.get(
  "/:workspaceId",
  authorizeWorkspace("ADMIN", "HR_MANAGER", "EMPLOYEE"),
  getAll
);

router.get(
  "/:workspaceId/:employeeId",
  authorizeWorkspace("ADMIN", "HR_MANAGER", "EMPLOYEE"),
  getOne
);

// Only Admins and HR Managers can create employees
router.post(
  "/:workspaceId",
  authorizeWorkspace("ADMIN", "HR_MANAGER"),
  create
);

// Only Admins and HR Managers can update employees
router.put(
  "/:workspaceId/:employeeId",
  authorizeWorkspace("ADMIN", "HR_MANAGER"),
  update
);

// Only Admins and HR Managers can delete employees
router.delete(
  "/:workspaceId/:employeeId",
  authorizeWorkspace("ADMIN", "HR_MANAGER"),
  remove
);

module.exports = router;
