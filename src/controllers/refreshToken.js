const { refreshAuthToken } = require("../features/taskFlows/services/authService");

const refreshToken = async (req, res, next) => {
  try {
    const result = await refreshAuthToken(req.body.refreshToken);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { refreshToken };