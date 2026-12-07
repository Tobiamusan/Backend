const nodemailer = require("nodemailer");
const logger = require("../utils/logger");

const hasSmtpConfig = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER);

const transporter = hasSmtpConfig
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null;

async function sendEmail({ to, subject, html, text }) {
  if (!transporter) {
    logger.info(`[DEV EMAIL SKIPPED - No SMTP_HOST] To: ${to} | Subject: ${subject}`);
    return { mocked: true };
  }

  return transporter.sendMail({
    from: process.env.EMAIL_FROM || "noreply@hrstack.local",
    to,
    subject,
    text,
    html,
  });
}

async function sendVerificationEmail(to, tokenOrUrl) {
  if (!transporter) {
    logger.info(`[DEV VERIFICATION EMAIL] To: ${to} | Token/Link: ${tokenOrUrl}`);
    return { mocked: true };
  }

  return sendEmail({
    to,
    subject: "Verify your HRStack account",
    text: `Verify your email using this token or link: ${tokenOrUrl}`,
    html: `<p>Verify your email using this token or link: <strong>${tokenOrUrl}</strong></p>`,
  });
}

async function sendPasswordResetEmail(to, tokenOrUrl) {
  if (!transporter) {
    logger.info(`[DEV PASSWORD RESET EMAIL] To: ${to} | Token/Link: ${tokenOrUrl}`);
    return { mocked: true };
  }

  return sendEmail({
    to,
    subject: "Reset your HRStack password",
    text: `Reset your password using this token or link: ${tokenOrUrl}`,
    html: `<p>Reset your password using this token or link: <strong>${tokenOrUrl}</strong></p>`,
  });
}

async function sendInvitationEmail(to, inviteUrl) {
if (!transporter) {
logger.info(
`[DEV INVITATION EMAIL] To: ${to} | Invitation Link: ${inviteUrl}`
);
return { mocked: true };
}

return sendEmail({
to,
subject: "You're invited to join HRStack",
text: `You have been invited to join HRStack. Accept your invitation here: ${inviteUrl}`,
html: `<p>You have been invited to join HRStack.</p>
<p><a href="${inviteUrl}">Accept your invitation</a></p>`,
});
}

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendInvitationEmail,
};
