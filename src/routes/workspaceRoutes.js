const express = require("express");
const workspaceController = require("../controllers/workspaceController");

const {
  authenticateUser,
  authenticateAndScope,
} = require("../middleware/tenantContext");

const {
  validateUpdateWorkspace,
  validateCreateRole,
  validateCreateInvite,
  validateAcceptInvite,
  validateIdParam,
  validateCreateEmployee,
  validateUpdateEmployee,
  validateToggleOnboarding,
  validateSubmitCheckIn,
  validateCreateSurvey,
  validateSubmitSurveyResponse,
} = require("../validators/workspaceValidator");

const router = express.Router();

router.post("/invites/accept", authenticateUser, validateAcceptInvite, workspaceController.acceptInvite);

router.use(authenticateAndScope);

// Workspace settings
router.get("/", workspaceController.getWorkspace);
router.patch("/", validateUpdateWorkspace, workspaceController.updateWorkspace);

// Roles
router.get("/roles", workspaceController.getRoles);
router.post("/roles", validateCreateRole, workspaceController.createRole);

// Invites
router.get("/invites", workspaceController.getInvites);
router.post("/invites", validateCreateInvite, workspaceController.createInvite);
router.delete("/invites/:id", validateIdParam, workspaceController.revokeInvite);

// Employees
router.get("/employees", workspaceController.getEmployees);
router.post("/employees", validateCreateEmployee, workspaceController.createEmployee);
router.patch("/employees/:id", validateUpdateEmployee, workspaceController.updateEmployee);

// Onboarding
router.get("/onboarding", workspaceController.getOnboardingTasks);
router.post("/onboarding", workspaceController.createOnboarding);
router.patch("/onboarding/:id", validateToggleOnboarding, workspaceController.toggleOnboardingTask);

// Check-ins
router.get("/check-ins", workspaceController.getCheckIns);
router.post("/check-ins", validateSubmitCheckIn, workspaceController.submitCheckIn);

// Pulse Surveys
router.get("/surveys", workspaceController.getSurveys);
router.post("/surveys", validateCreateSurvey, workspaceController.createSurvey);
router.post(
  "/surveys/:id/responses",
   validateIdParam, validateSubmitSurveyResponse,
   workspaceController.submitSurveyResponse);

module.exports = router;