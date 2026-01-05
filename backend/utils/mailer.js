import nodemailer from "nodemailer";

let transporter;

export function getMailer() {
  if (transporter) return transporter;

  const {
    FEEDBACK_SMTP_HOST,
    FEEDBACK_SMTP_PORT,
    FEEDBACK_SMTP_SECURE,
    FEEDBACK_SMTP_USER,
    FEEDBACK_SMTP_PASS,
    FEEDBACK_SMTP_FROM,
  } = process.env;

  if (!FEEDBACK_SMTP_HOST || !FEEDBACK_SMTP_USER || !FEEDBACK_SMTP_PASS) {
    throw new Error("SMTP credentials are not configured for feedback email delivery.");
  }

  transporter = nodemailer.createTransport({
    host: FEEDBACK_SMTP_HOST,
    port: FEEDBACK_SMTP_PORT ? Number.parseInt(FEEDBACK_SMTP_PORT, 10) : 587,
    secure: FEEDBACK_SMTP_SECURE === "true",
    auth: {
      user: FEEDBACK_SMTP_USER,
      pass: FEEDBACK_SMTP_PASS,
    },
  });

  transporter.verify().catch((err) => {
    console.error("SMTP transporter verification failed", {
      message: err?.message,
      code: err?.code,
      response: err?.response,
      responseCode: err?.responseCode,
    });
  });

  transporter.defaultFrom = FEEDBACK_SMTP_FROM || FEEDBACK_SMTP_USER;

  return transporter;
}

export async function sendFeedbackCode({ to, code }) {
  const mailer = getMailer();
  const from = mailer.defaultFrom;

  const subject = "Verify your AheadTerra feedback";
  const text = `Namaste!\n\nYour verification code is ${code}.\nEnter this on aheadterra.com within 30 minutes to deliver your message.\n\nIf you did not request this, you can ignore it.`;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2a44;">
      <p>Namaste!</p>
      <p>Your AheadTerra feedback verification code is</p>
      <p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;">${code}</p>
      <p>Enter this code on <a href="https://aheadterra.com" style="color: #0d47a1;">aheadterra.com</a> within 30 minutes to deliver your note to Himanshu.</p>
      <p>If you did not request this, you can ignore this email.</p>
      <p>— AheadTerra</p>
    </div>
  `;

  try {
    await mailer.sendMail({ from, to, subject, text, html });
  } catch (err) {
    const details = {
      message: err?.message,
      code: err?.code,
      response: err?.response,
      responseCode: err?.responseCode,
    };
    console.error("Feedback mail send failed", details);

    const error = new Error(
      [
        details.message,
        details.code ? `code=${details.code}` : null,
        details.response ? `response=${details.response}` : null,
        details.responseCode ? `responseCode=${details.responseCode}` : null,
      ]
        .filter(Boolean)
        .join(" | ") || "SMTP send failed"
    );
    error.status = 502;
    throw error;
  }
}
