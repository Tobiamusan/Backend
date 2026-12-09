
const { OAuth2Client } = require("google-auth-library");
const prisma = require("../config/prisma");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");


// Create a Google OAuth client
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Verify the Google ID token and authenticate the user
const googleAuthUser = async (token) => {
  // Verify the token with Google
  const ticket = await client.verifyIdToken({
    idToken: token,
    audience: process.env.GOOGLE_CLIENT_ID,
  });

  // Get the user's information from Google
  const payload = ticket.getPayload();

  // Check that Google returned user information
if (!payload) {
  throw new Error("Google user information is missing");
}

  const { sub: googleId, email: googleEmail, email_verified } = payload;

  // Check that Google has verified the user's email
  if (!googleEmail || !email_verified) {
    throw new Error("Google email is not verified");
  }

// Convert the email address to lowercase
const email = googleEmail.toLowerCase();

  // Check whether this Google account already exists
  let user = await prisma.user.findUnique({
    where: { googleId },
  });

  // If the Google account does not exist, check the email
  if (!user) {
    user = await prisma.user.findUnique({
      where: { email },
    });

    // Link the Google account to an existing email account
    if (user) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId,
          isEmailVerified: true,
        },
      });
    } else {
      // Create a new account for a first-time Google user
      user = await prisma.user.create({
        data: {
          email,
          googleId,
          isEmailVerified: true,
        },
      });
    }
  }

  // Check that the JWT secret is configured
if (!process.env.JWT_SECRET) {
  throw new Error("JWT secret is not configured");
}

 // Create a JWT for the authenticated user
const jwtToken = jwt.sign(
  { userId: user.id },
  process.env.JWT_SECRET,
  { expiresIn: "1d" }
);

const refreshToken = crypto.randomBytes(64).toString("hex");
const refreshTokenHash = crypto.createHash("sha256").update(refreshToken).digest("hex");

await prisma.refreshToken.create({
  data: {
    tokenHash: refreshTokenHash,
    userId: user.id,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  },
});

// Return the token and safe user details
return {
  token: jwtToken,
  refreshToken: refreshToken,
  user: {
    id: user.id,
    email: user.email,
    isEmailVerified: user.isEmailVerified,
  },
};
};

// Export the Google authentication function
module.exports = { googleAuthUser };
