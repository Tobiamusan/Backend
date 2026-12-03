
import express from "express";
import { randomBytes } from "node:crypto";
import { prisma } from "../lib/prisma.js";
import { sendInvitationEmail } from "../services/email.services.js";

const router = express.Router();

// Invite an employee by email
router.post("/", async (req, res) => {
try {
const { email } = req.body;

if (!email) {
return res.status(400).json({
message: "Email is required",
});
}

const token = randomBytes(32).toString("hex");

const invitation = await prisma.invitation.create({
data: {
email: email.toLowerCase(),
token,
expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
},
});

await sendInvitationEmail(invitation.email, invitation.token);

return res.status(201).json({
message: "Invitation created successfully",
invitation,
});
} catch (error) {
console.error(error);

return res.status(500).json({
message: "Failed to create invitation",
});
}
});

// Accept an employee invitation
router.post("/accept", async (req, res) => {
try {
const { token, firstName, lastName, jobTitle, department, phone } = req.body;

if (!token || !firstName || !lastName) {
return res.status(400).json({
message: "Token, first name and last name are required",
});
}

const invitation = await prisma.invitation.findUnique({
where: { token },
});

if (!invitation) {
return res.status(404).json({
message: "Invalid invitation token",
});
}

if (invitation.status !== "PENDING") {
return res.status(400).json({
message: "This invitation has already been used",
});
}

if (invitation.expiresAt < new Date()) {
await prisma.invitation.update({
where: { id: invitation.id },
data: { status: "EXPIRED" },
});

return res.status(400).json({
message: "This invitation has expired",
});
}

const employee = await prisma.employee.create({
data: {
email: invitation.email,
firstName,
lastName,
jobTitle,
department,
phone,
},
});

await prisma.invitation.update({
where: { id: invitation.id },
data: {
status: "ACCEPTED",
acceptedAt: new Date(),
},
});

return res.status(200).json({
message: "Invitation accepted successfully",
employee,
});
} catch (error) {
console.error(error);

return res.status(500).json({
message: "Failed to accept invitation",
});
}
});

export default router;