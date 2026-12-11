
require("dotenv").config();

const express = require("express");
const prisma = require("./config/prisma");
const cors = require("cors");

const authRoutes = require("./routes/authRoutes");
const workspaceRoutes = require("./features/taskFlows/routes/workspaceRoutes");

const invitationRoutes = require("./features/taskFlows/routes/invitationRoutes");
const acceptInvitationRoutes = require("./features/taskFlows/routes/acceptInvitationRoutes");
const employeeRoutes = require("./features/taskFlows/routes/employeeRoutes");

const { authenticateUser } = require("./middleware/authMiddleware");

const app = express();

app.use(express.json());

app.use(cors({
  origin: [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
  ],
}));

// Existing routes
app.use("/api/auth", authRoutes);
app.use("/api/workspaces", workspaceRoutes);

// Invitation endpoints (authentication required)
app.use("/api/invitations", authenticateUser, invitationRoutes);
app.use("/api/invitations/accept", authenticateUser, acceptInvitationRoutes);

// Employee directory endpoints (authentication required)
app.use("/api/employees", authenticateUser, employeeRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    message: "HRStack Backend API is running",
  });
});

const PORT = process.env.PORT || 8080;

async function startServer() {
  try {
    await prisma.$connect();

    console.log("Database connected successfully");

    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Database connection failed:", error);
    process.exit(1);
  }
}

startServer();
