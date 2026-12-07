const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const prisma = require("../config/prisma");
const { env } = require("../config/env");

async function authenticateUser(req, res, next) {
try {
const authHeader = req.headers.authorization || "";
const token = authHeader.startsWith("Bearer ")
? authHeader.slice(7).trim()
: null;

if (!token) {
return res.status(401).json({
error: "Authentication token required",
code: "UNAUTHORIZED",
});
}

const payload = jwt.verify(token, env.jwtSecret);

const tokenHash = crypto
.createHash("sha256")
.update(token)
.digest("hex");

const revoked = await prisma.revokedToken.findUnique({
where: { tokenHash },
});

if (revoked) {
return res.status(401).json({
error: "Token has been revoked",
code: "TOKEN_REVOKED",
});
}

req.auth = {
userId: payload.userId,
token,
tokenHash,
};

return next();
} catch (err) {
return res.status(401).json({
error: "Invalid or expired token",
code: "UNAUTHORIZED",
});
}
}

async function authenticateAndScope(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({ error: "Authentication token required", code: "UNAUTHORIZED" });
    }

    const payload = jwt.verify(token, env.jwtSecret);
    const tokenHash = crypto.createHash("sha256").update(token).digest("hex");

    const revoked = await prisma.revokedToken.findUnique({ where: { tokenHash } });
    if (revoked) {
      return res.status(401).json({ error: "Token has been revoked", code: "TOKEN_REVOKED" });
    }

    const requestedWorkspaceId = req.headers["x-workspace-id"] || req.query.workspaceId;
    const memberships = await prisma.workspaceMember.findMany({
      where: { userId: payload.userId },
      orderBy: { createdAt: "asc" },
    });

    if (memberships.length === 0) {
      return res.status(403).json({ error: "No workspace membership found", code: "FORBIDDEN" });
    }

    const membership = requestedWorkspaceId
      ? memberships.find((m) => m.workspaceId === requestedWorkspaceId)
      : memberships[0];

    if (!membership) {
      return res.status(403).json({ error: "Access denied to requested workspace", code: "FORBIDDEN" });
    }

    const employee = await prisma.employee.findFirst({
      where: { workspaceId: membership.workspaceId, userId: payload.userId },
    });

    req.auth = {
      userId: payload.userId,
      workspaceId: membership.workspaceId,
      role: membership.role,
      token,
      tokenHash,
    };
    req.employee = employee;

    return next();
  } catch (err) {
    return res.status(401).json({ error: "Invalid or expired token", code: "UNAUTHORIZED" });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.auth || !allowedRoles.includes(req.auth.role)) {
      return res.status(403).json({ error: "Insufficient permissions", code: "FORBIDDEN" });
    }
    return next();
  };
}

module.exports = { authenticateUser, authenticateAndScope, requireRole };