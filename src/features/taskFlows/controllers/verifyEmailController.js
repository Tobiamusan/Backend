const { verifyEmailUser } = require("../services/authService");

const verifyEmail = async (req, res, next) => {
  try {
    await verifyEmailUser(req.body.token);
    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { verifyEmail };
