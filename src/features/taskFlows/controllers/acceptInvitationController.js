
const { acceptInvitation } = require("../services/acceptInvitationService");

const accept = async (req, res, next) => {
  try {
    const { token } = req.body;

    const userId = req.user?.id || req.user?.userId;
    const email = req.user?.email;

    const result = await acceptInvitation({
      token,
      userId,
      email,
    });

    return res.status(200).json(result);
  } catch (error) {
    return next(error);
  }
};

module.exports = { accept };
