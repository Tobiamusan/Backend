
import express from "express";
import invitationRoutes from "./routes/invitation.routes.js";
import employeeRoutes from "./routes/employee.routes.js";

const app = express();

app.use(express.json());

app.use(express.static("public"));

app.use("/api/invitations", invitationRoutes);
app.use("/api/employees", employeeRoutes);

export default app;