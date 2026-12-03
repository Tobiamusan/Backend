import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
host: process.env.SMTP_HOST,
port: Number(process.env.SMTP_PORT),
secure: process.env.SMTP_SECURE === "true",
auth: {
user: process.env.SMTP_USER,
pass: process.env.SMTP_PASS,
},
});

export const sendInvitationEmail = async (email, token) => {
const invitationLink = `http://localhost:3000/api/invitations/accept?token=${token}`;

await transporter.sendMail({
from: process.env.SMTP_USER,
to: email,
subject: "You're invited to join HRStack",
html: `
<h2>Welcome to HRStack</h2>
<p>You have been invited to join your organization's HRStack workspace.</p>
<p>Click the link below to accept your invitation:</p>
<a href="${invitationLink}">Accept Invitation</a>
<p>This invitation expires in 24 hours.</p>
`,
});
};