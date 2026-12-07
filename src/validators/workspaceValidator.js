const { body, param } = require("express-validator");
const { validate } = require("../middleware/validate");

const ROLES = ["OWNER", "ADMIN", "MANAGER", "EMPLOYEE"];
const STATUSES = ["ACTIVE", "ON_LEAVE", "SUSPENDED", "TERMINATED"];
const WORK_MODES = ["ONSITE", "HYBRID", "REMOTE"];
const MOODS = ["GREAT", "GOOD", "OKAY", "STRESSED", "BURNT_OUT", 1, 2, 3, 4, 5];

const idParam = param("id")
  .trim()
  .notEmpty()
  .withMessage("Resource ID is required")
  .isLength({ min: 8, max: 64 })
  .withMessage("Invalid ID format");

const optionalRole = (field) =>
  body(field)
    .optional()
    .trim()
    .toUpperCase()
    .isIn(ROLES)
    .withMessage(`Role must be one of: ${ROLES.join(", ")}`);

exports.validateIdParam = [idParam, validate];

// 1. WORKSPACES
exports.validateUpdateWorkspace = [
  body("name").optional().trim().isLength({ min: 2, max: 100 }).withMessage("Workspace name must be 2–100 characters"),
  body("slug").optional().trim().isLength({ min: 2, max: 60 }).withMessage("Slug must be 2–60 characters"),
  body().custom((_, { req }) => {
    if (!req.body.name && !req.body.slug) {
      throw new Error("At least one field (name or slug) must be provided");
    }
    return true;
  }),
  validate,
];

// 2. ROLES
exports.validateCreateRole = [
  body("name").trim().notEmpty().withMessage("Role name is required").isLength({ min: 2, max: 50 }).withMessage("Role name must be 2–50 characters"),
  body("permissions").optional().isArray().withMessage("Permissions must be an array of strings"),
  body("permissions.*").optional().isString().withMessage("Each permission entry must be a string"),
  validate,
];

// 3. INVITES
exports.validateCreateInvite = [
  body("email").trim().notEmpty().withMessage("Email is required").isEmail().withMessage("Valid email address is required").normalizeEmail(),
  optionalRole("role"),
  optionalRole("roleId"),
  validate,
];

exports.validateAcceptInvite = [
  body("token").trim().notEmpty().withMessage("Invite token is required").isLength({ min: 16 }).withMessage("Invalid invite token format"),
  validate,
];

// 4. EMPLOYEES
exports.validateCreateEmployee = [
  body("userId").trim().notEmpty().withMessage("userId is required"),
  optionalRole("role"),
  optionalRole("roleId"),
  body("fullName").optional().trim().isLength({ min: 2, max: 100 }).withMessage("fullName must be 2–100 characters"),
  body("department").optional().trim().isLength({ max: 80 }).withMessage("Department cannot exceed 80 characters"),
  body("jobTitle").optional().trim().isLength({ max: 100 }).withMessage("Job title cannot exceed 100 characters"),
  body("workMode").optional().trim().toUpperCase().isIn(WORK_MODES).withMessage(`workMode must be one of: ${WORK_MODES.join(", ")}`),
  validate,
];

exports.validateUpdateEmployee = [
  idParam,
  body("department").optional().trim().isLength({ max: 80 }).withMessage("Department cannot exceed 80 characters"),
  body("jobTitle").optional().trim().isLength({ max: 100 }).withMessage("Job title cannot exceed 100 characters"),
  body("status").optional().trim().toUpperCase().isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(", ")}`),
  body("workMode").optional().trim().toUpperCase().isIn(WORK_MODES).withMessage(`workMode must be one of: ${WORK_MODES.join(", ")}`),
  optionalRole("role"),
  optionalRole("roleId"),
  validate,
];

// 5. ONBOARDING
exports.validateToggleOnboarding = [
  idParam,
  body("completed").exists().withMessage("completed field is required").isBoolean().withMessage("completed must be a boolean"),
  validate,
];

// 6. CHECK-INS
exports.validateSubmitCheckIn = [
  body("mood").notEmpty().withMessage("mood is required").isIn(MOODS).withMessage("Invalid mood value"),
  body("blockers").optional({ nullable: true }).isString().isLength({ max: 1000 }).withMessage("blockers cannot exceed 1000 characters"),
  body("highlights").optional({ nullable: true }).isString().isLength({ max: 1000 }).withMessage("highlights cannot exceed 1000 characters"),
  validate,
];

// 7. PULSE SURVEYS
exports.validateCreateSurvey = [
  body("title").trim().notEmpty().withMessage("Survey title is required").isLength({ min: 3, max: 150 }).withMessage("Survey title must be 3–150 characters"),
  body("questions").isArray({ min: 1 }).withMessage("questions must be a non-empty array"),
  body("closesAt").optional({ nullable: true }).isISO8601().withMessage("closesAt must be a valid ISO-8601 date"),
  validate,
];

exports.validateSubmitSurveyResponse = [
  idParam,
  body("answers")
    .exists()
    .withMessage("answers payload is required")
    .custom((val) => {
      if (typeof val !== "object" || val === null) throw new Error("answers must be an object or array");
      return true;
    }),
  validate,
];