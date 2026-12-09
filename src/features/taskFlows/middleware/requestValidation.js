const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateFields = (requiredFields) => (req, res, next) => {
  const body = req.body || {};
  for (const field of requiredFields) {
    if (typeof body[field] !== "string" || !body[field].trim()) {
      return res.status(400).json({ message: `${field} is required` });
    }
  }
  next();
};

const validateLogin = (req, res, next) => {
  const email = req.body?.email;
  const password = req.body?.password;
  if (typeof email !== "string" || !emailPattern.test(email.trim())) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  if (typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Password is required" });
  }
  next();
};

const validateRefreshToken = validateFields(["refreshToken"]);
const validateVerification = validateFields(["token"]);

const validateWorkspaceSlug = (req, res, next) => {
  const slug = req.params?.slug;
  if (typeof slug !== "string" || !/[a-z0-9]/i.test(slug)) {
    return res.status(400).json({ message: "A valid workspace slug is required" });
  }
  next();
};

const validateCreateWorkspace = (req, res, next) => {
  const body = req.body || {};
  if (typeof body.ownerId !== "string" || !body.ownerId.trim()) {
    return res.status(400).json({ message: "ownerId is required" });
  }
  if (typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 100) {
    return res.status(400).json({ message: "Workspace name must be between 1 and 100 characters" });
  }
  if (typeof body.slug !== "string" || !/[a-z0-9]/i.test(body.slug)) {
    return res.status(400).json({ message: "A valid workspace slug is required" });
  }
  next();
};

module.exports = {
  validateLogin,
  validateRefreshToken,
  validateVerification,
  validateWorkspaceSlug,
  validateCreateWorkspace,
};
