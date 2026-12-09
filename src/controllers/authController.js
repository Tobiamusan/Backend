
const { loginUser } = require("../features/taskFlows/services/authService");
const { signupUser, 
    forgotPasswordUser,
    resetPasswordUser,
    verifyEmailUser
 } = require("../services/authService");

 const { googleAuthUser } = require("../services/googleAuthService");

// Handles the signup request and sends the response
const signup = async (req, res) => {
  try {
    // Get email and password from the request body
    const { email, password } = req.body;

    // Check if email and password were provided
    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    // Call the signup service to create the account
    const user = await signupUser(email, password);

    return res.status(201).json({
      message: "Account created successfully",
      user,
    });
  } catch (error) {
    console.error("Signup error:", error);

    // Return the appropriate status code if available
    return res.status(error.statusCode || 500).json({
      message: error.statusCode ? error.message : "Something went wrong during signup",
    });
  }
};

// Login API embedded by Elder Michael 

const login = async (req, res, next) => {
  try {
    const result = await loginUser(req.body.email, req.body.password);
    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    return next(error);
  }
};

// Handles the forgot password request and sends the response
const forgotPassword = async (req, res) => {
  try {
    // Get the email from the request body
    const { email } = req.body;

    // Check if an email was provided
    if (!email) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    // Call the service to generate a password-reset token
    await forgotPasswordUser(email);

    // Use the same response whether the email exists or not
    return res.status(200).json({
      message: "If an account with that email exists, a password reset link will be sent",
    });
  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Something went wrong while requesting a password reset",
    });
  }
};

// Handles the reset password request and sends the response
const resetPassword = async (req, res) => {
  try {
    // Get the reset token and new password from the request body
    const { token, newPassword } = req.body;

    // Check if both fields were provided
    if (!token || !newPassword) {
      return res.status(400).json({
        message: "Reset token and new password are required",
      });
    }

    // Call the service to reset the user's password
    await resetPasswordUser(token, newPassword);

    return res.status(200).json({
      message: "Password reset successfully",
    });
  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Something went wrong while resetting your password",
    });
  }
};

// Handles the email verification request and sends the response
const verifyEmail = async (req, res) => {
  try {
    // Get the verification token from the request body
    const { token } = req.body;

    // Check if a token was provided
    if (!token) {
      return res.status(400).json({
        message: "Verification token is required",
      });
    }

    // Call the service to verify the user's email
    await verifyEmailUser(token);

    return res.status(200).json({
      message: "Email verified successfully",
    });
  } catch (error) {
    console.error("Email verification error:", error);

    return res.status(error.statusCode || 500).json({
      message: error.statusCode
        ? error.message
        : "Something went wrong during email verification",
    });
  }
};


// Handles Google OAuth sign-in requests
const googleAuth = async (req, res) => {
  try {
    // Get the Google ID token from the request body
    const { token } = req.body;

    // Check if the token was provided
    if (!token) {
      return res.status(400).json({
        message: "Google ID token is required",
      });
    }

    // Authenticate the user with Google
   const result = await googleAuthUser(token);

return res.status(200).json({
  message: "Google authentication successful",
  token: result.token,
  user: result.user,
});
  } catch (error) {
    console.error("Google authentication error:", error.message);

    return res.status(401).json({
      message: "Google authentication failed",
    });
  }
};


module.exports = { 
    signup, 
    login,
    forgotPassword, 
    resetPassword,
    verifyEmail,
    googleAuth
 };
