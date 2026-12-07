
const { body, param } = require("express-validator");
const { validate } = require("../middleware/validate");

// Shared :id param validator
const idParamRule = [
param("id")
.trim()
.notEmpty()
.withMessage("Resource ID is required")
.isLength({ min: 8, max: 64 })
.withMessage("Invalid ID format"),
validate,
];

// ==========================================
// 1. WORKSPACES
// ==========================================

exports.validateUpdateWorkspace = [
body("name")
.optional()
.trim()
.isLength({ min: 2, max: 100 })
.withMessage("Workspace name must be between 2 and 100 characters"),

body("timezone")
.optional()
.trim()
.isLength({ min: 2, max: 60 })
.withMessage("Timezone must be a valid string"),

body().custom((value, { req }) => {
if (!req.body.name && !req.body.timezone) {
throw new Error(
"At least one field (name or timezone) must be provided"
);
}
return true;
}),

validate,
];

// ==========================================
// 2. ROLES
// ==========================================

exports.validateCreateRole = [
body("name")
.trim()
.notEmpty()
.withMessage("Role name is required")
.isLength({ min: 2, max: 50 })
.withMessage("Role name must be 2–50 characters"),

body("permissions")
.optional()
.isArray()
.withMessage("Permissions must be an array of strings"),

body("permissions.*")
.optional()
.isString()
.withMessage("Each permission entry must be a string"),

validate,
];

// ==========================================
// 3. INVITATIONS
// ==========================================

exports.validateCreateInvite = [
body("email")
.trim()
.notEmpty()
.withMessage("Email is required")
.isEmail()
.withMessage("Valid email address is required")
.normalizeEmail(),

body("role")
.optional()
.isIn(["ADMIN", "HR_MANAGER", "EMPLOYEE"])
.withMessage("Invalid workspace role"),

validate,
];

exports.validateAcceptInvite = [
body("token")
.trim()
.notEmpty()
.withMessage("Invite token is required")
.isLength({ min: 16 })
.withMessage("Invalid invite token format"),

body("fullName")
.trim()
.notEmpty()
.withMessage("Full name is required")
.isLength({ max: 150 })
.withMessage("Full name cannot exceed 150 characters"),

body("department")
.trim()
.notEmpty()
.withMessage("Department is required")
.isLength({ max: 80 })
.withMessage("Department cannot exceed 80 characters"),

body("jobTitle")
.trim()
.notEmpty()
.withMessage("Job title is required")
.isLength({ max: 100 })
.withMessage("Job title cannot exceed 100 characters"),

validate,
];

exports.validateIdParam = idParamRule;

// ==========================================
// 4. EMPLOYEES
// ==========================================

exports.validateCreateEmployee = [
body("fullName")
.trim()
.notEmpty()
.withMessage("Full name is required")
.isLength({ max: 150 })
.withMessage("Full name cannot exceed 150 characters"),

body("department")
.trim()
.notEmpty()
.withMessage("Department is required")
.isLength({ max: 80 })
.withMessage("Department cannot exceed 80 characters"),

body("jobTitle")
.trim()
.notEmpty()
.withMessage("Job title is required")
.isLength({ max: 100 })
.withMessage("Job title cannot exceed 100 characters"),

body("userId")
.optional()
.trim()
.notEmpty()
.withMessage("userId cannot be empty"),

validate,
];

exports.validateUpdateEmployee = [
param("id")
.trim()
.notEmpty()
.withMessage("Employee ID is required"),

body("fullName")
.optional()
.trim()
.notEmpty()
.withMessage("Full name cannot be empty")
.isLength({ max: 150 })
.withMessage("Full name cannot exceed 150 characters"),

body("department")
.optional()
.trim()
.notEmpty()
.withMessage("Department cannot be empty")
.isLength({ max: 80 })
.withMessage("Department cannot exceed 80 characters"),

body("jobTitle")
.optional()
.trim()
.notEmpty()
.withMessage("Job title cannot be empty")
.isLength({ max: 100 })
.withMessage("Job title cannot exceed 100 characters"),

body().custom((value, { req }) => {
const allowedFields = ["fullName", "department", "jobTitle"];

if (!allowedFields.some((field) => req.body[field] !== undefined)) {
throw new Error("At least one employee field must be provided");
}

return true;
}),

validate,
];

// ==========================================
// 5. ONBOARDING
// ==========================================

exports.validateToggleOnboarding = [
param("id")
.trim()
.notEmpty()
.withMessage("Onboarding task ID is required"),

body("completed")
.exists()
.withMessage("completed field is required")
.isBoolean()
.withMessage("completed must be a boolean (true or false)"),

validate,
];

// ==========================================
// 6. CHECK-INS
// ==========================================

exports.validateSubmitCheckIn = [
body("mood")
.notEmpty()
.withMessage("mood is required")
.isIn(["GREAT", "GOOD", "OKAY", "STRESSED", "BURNT_OUT", 1, 2, 3, 4, 5])
.withMessage(
"mood must be a valid rating (1–5 or GREAT, GOOD, OKAY, STRESSED, BURNT_OUT)"
),

body("blockers")
.optional({ nullable: true })
.isString()
.isLength({ max: 1000 })
.withMessage("blockers cannot exceed 1000 characters"),

body("highlights")
.optional({ nullable: true })
.isString()
.isLength({ max: 1000 })
.withMessage("highlights cannot exceed 1000 characters"),

validate,
];

// ==========================================
// 7. PULSE SURVEYS
// ==========================================

exports.validateCreateSurvey = [
body("title")
.trim()
.notEmpty()
.withMessage("Survey title is required")
.isLength({ min: 3, max: 150 })
.withMessage("Survey title must be between 3 and 150 characters"),

body("questions")
.isArray({ min: 1 })
.withMessage("questions must be a non-empty array"),

body("closesAt")
.optional({ nullable: true })
.isISO8601()
.withMessage("closesAt must be a valid ISO-8601 date"),

validate,
];

exports.validateSubmitSurveyResponse = [
param("id")
.trim()
.notEmpty()
.withMessage("Survey ID is required"),

body("answers")
.exists()
.withMessage("answers payload is required")
.custom((val) => {
if (typeof val !== "object" || val === null) {
throw new Error("answers must be an object or array");
}
return true;
}),

validate,
];