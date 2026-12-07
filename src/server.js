require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const prisma = require("./config/prisma");
const { env, validateEnv } = require("./config/env");
const { LOCAL_UPLOAD_DIR } = require("./config/storage");
const logger = require("./utils/logger");
const errorHandler = require("./middleware/errorHandler");
const tenantContextModule = require("./middleware/tenantContext");

const authRoutes = require("./routes/authRoutes");
const adminRoutes = require("./routes/adminRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const workspaceRoutes = require("./routes/workspaceRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const documentRoutes = require("./routes/documentRoutes");

validateEnv();

const tenantContext = tenantContextModule.authenticateAndScope;

if (!tenantContext) {
throw new Error(
"authenticateAndScope middleware is not exported from tenantContext.js"
);
}

const app = express();

app.use(express.json());

app.get("/accept-invitation", (req, res) => {
res.sendFile(path.join(__dirname, "../public/accept-invitation.html"));
});

// Allow requests from local frontend and Google OAuth test pages
app.use(
  cors({
    origin: [
      "http://localhost:5500",
      "http://127.0.0.1:5500",
      "http://localhost:5173",
    ],
  })
);

// Serve local uploads when not using S3/MinIO
if ((process.env.STORAGE_DRIVER || "local") === "local") {
  app.use("/uploads", express.static(LOCAL_UPLOAD_DIR));
}

// Health check
app.get("/api/health", async (req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ success: true, status: "ok", database: "connected" });
  } catch (error) {
    res.status(503).json({ success: false, status: "error", database: "disconnected" });
  }
});

// Existing routes
app.use("/api/auth", authRoutes);
app.use("/auth", authRoutes);
app.use("/admin", adminRoutes);
app.use("/employee", employeeRoutes);
app.use("/notifications", notificationRoutes);

// Milestone 1 tenant routes
app.use("/api/workspace", workspaceRoutes);;
app.use("/api/leave", tenantContext, leaveRoutes);
app.use("/api/documents", tenantContext, documentRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    message: "HRStack Backend API is running",
  });
});

// Must come after all routes
app.use(errorHandler);

async function startServer() {
  try {
    await prisma.$connect();
    logger.info("Database connected successfully");

    app.listen(env.port, () => {
      logger.info(`Server is running on port ${env.port}`);
    });
  } catch (error) {
    logger.error("Database connection failed", { error: error.message });
    process.exit(1);
  }
}

startServer();