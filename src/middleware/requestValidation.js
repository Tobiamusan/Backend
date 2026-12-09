const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const validateFields = (requiredFields) => (req, res, next) => {
  for (const field of requiredFields) {
    if (typeof req.body[field] !== "string" || !req.body[field].trim()) {
      return res.status(400).json({ message: `${field} is required` });
    }
  }
  next();
};

const validateEmail = (req, res, next) => {
  if (typeof req.body.email !== "string" || !emailPattern.test(req.body.email.trim())) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  next();
};

const validateSignup = (req, res, next) => {
  if (typeof req.body.email !== "string" || !emailPattern.test(req.body.email.trim())) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  if (typeof req.body.password !== "string" || req.body.password.length < 8) {
    return res.status(400).json({ message: "Password must be at least 8 characters" });
  }
  next();
};

const validateLogin = (req, res, next) => {
  if (typeof req.body.email !== "string" || !emailPattern.test(req.body.email.trim())) {
    return res.status(400).json({ message: "A valid email is required" });
  }
  if (typeof req.body.password !== "string" || !req.body.password) {
    return res.status(400).json({ message: "Password is required" });
  }
  next();
};

const validateRefreshToken = validateFields(["refreshToken"]);
const validateResetPassword = (req, res, next) => {
  if (typeof req.body.token !== "string" || !req.body.token.trim()) {
    return res.status(400).json({ message: "Reset token is required" });
  }
  if (typeof req.body.newPassword !== "string" || req.body.newPassword.length < 8) {
    return res.status(400).json({ message: "New password must be at least 8 characters" });
  }
  next();
};
const validateVerification = validateFields(["token"]);

module.exports = {
  validateFields,
  validateEmail,
  validateSignup,
  validateLogin,
  validateRefreshToken,
  validateResetPassword,
  validateVerification,
};
