import nodemailer from "nodemailer";

let transporter;

export function canSendMail() {
  const {
    FEEDBACK_SMTP_HOST,
    FEEDBACK_SMTP_USER,
    FEEDBACK_SMTP_PASS,
  } = process.env;
  return Boolean(FEEDBACK_SMTP_HOST && FEEDBACK_SMTP_USER && FEEDBACK_SMTP_PASS);
}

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

export async function sendWelcomeEmail({ to, name }) {
  if (!to) return;
  if (!canSendMail()) return;

  const mailer = getMailer();
  const from = mailer.defaultFrom;

  const safeName = String(name || "there").trim() || "there";
  const subject = "Welcome to AheadTerra";
  const text = `Namaste ${safeName},\n\nThanks for registering on aheadterra.com.\n\nIf you need any help, reply to this email (Himanshu) or WhatsApp +91 9336254564.\n\n— AheadTerra`;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2a44;">
      <p>Namaste ${safeName},</p>
      <p>Thanks for registering on <a href="https://aheadterra.com" style="color:#0d47a1;">aheadterra.com</a>.</p>
      <p>If you need any help, just reply to this email (Himanshu) or WhatsApp <strong>+91 9336254564</strong>.</p>
      <p style="margin-top: 18px;">— AheadTerra</p>
    </div>
  `;

  await mailer.sendMail({ from, to, subject, text, html });
}

export async function sendAdminNewUserNotification({ to, name, email, role, userId }) {
  if (!to) return;
  if (!canSendMail()) return;

  const mailer = getMailer();
  const from = mailer.defaultFrom;

  const subject = `New user signup — ${String(name || "").trim() || "(no name)"}`;
  const text = [
    "A new user registered:",
    `Name: ${String(name || "").trim() || "(not provided)"}`,
    `Email: ${String(email || "").trim() || "(not provided)"}`,
    `Role: ${String(role || "").trim() || "usernormal"}`,
    userId ? `UserId: ${userId}` : null,
  ].filter(Boolean).join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2a44;">
      <h2 style="margin: 0 0 12px 0;">New user registered</h2>
      <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
        <tr><td style="font-weight:700; width: 120px;">Name</td><td>${String(name || "").trim() || "(not provided)"}</td></tr>
        <tr><td style="font-weight:700;">Email</td><td>${String(email || "").trim() || "(not provided)"}</td></tr>
        <tr><td style="font-weight:700;">Role</td><td>${String(role || "").trim() || "usernormal"}</td></tr>
        ${userId ? `<tr><td style="font-weight:700;">UserId</td><td>${userId}</td></tr>` : ""}
      </table>
    </div>
  `;

  await mailer.sendMail({ from, to, subject, text, html });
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
    console.error("Feedback mail send failed", {
      message: err?.message,
      code: err?.code,
      response: err?.response,
      responseCode: err?.responseCode,
    });

    const error = new Error("We could not send the verification email. Please try again in a moment.");
    error.status = 503;
    throw error;
  }
}

export async function sendPaypalConsultationEmail({
  referenceId,
  paymentDate,
  paymentMethod,
  name,
  email,
  birthDate,
  birthTime,
  birthPlace,
  questions,
  sourceUrl,
}) {
  if (!canSendMail()) return;

  const mailer = getMailer();
  const from = mailer.defaultFrom;
  const to = "himanshu@aheadterra.com";

  const subject = `New Consultation Enquiry ${referenceId ? `(${referenceId})` : ""} — ${name} (${email})`;

  const textLines = [
    "New Paypal Consultation Enquiry:",
    "",
    referenceId ? `Reference ID: ${referenceId}` : null,
    `Payment Date: ${paymentDate}`,
    `Payment Method: ${paymentMethod || "paypal"}`,
    `Name: ${name}`,
    `Email: ${email}`,
    `Birth Date: ${birthDate}`,
    `Birth Time: ${birthTime}`,
    `Birth Place: ${birthPlace}`,
    "",
    `Questions: ${questions}`,
    "",
    sourceUrl ? `Source: ${sourceUrl}` : null,
  ].filter(Boolean);

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #1f2a44;">
      <h2 style="margin: 0 0 12px 0;">New Paypal Consultation Enquiry</h2>
      <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
        ${referenceId ? `<tr><td style="font-weight: 700; width: 160px;">Reference ID</td><td>${referenceId}</td></tr>` : ""}
        <tr><td style="font-weight: 700; width: 160px;">Payment Date</td><td>${paymentDate}</td></tr>
        <tr><td style="font-weight: 700; width: 160px;">Payment Method</td><td>${paymentMethod || "paypal"}</td></tr>
        <tr><td style="font-weight: 700; width: 160px;">Name</td><td>${name}</td></tr>
        <tr><td style="font-weight: 700;">Email</td><td>${email}</td></tr>
        <tr><td style="font-weight: 700;">Birth Date</td><td>${birthDate}</td></tr>
        <tr><td style="font-weight: 700;">Birth Time</td><td>${birthTime}</td></tr>
        <tr><td style="font-weight: 700;">Birth Place</td><td>${birthPlace}</td></tr>
      </table>
      <div style="margin-top: 14px;">
        <div style="font-weight: 700; margin-bottom: 6px;">Questions</div>
        <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${questions}</div>
      </div>
      ${sourceUrl ? `<p style="margin-top: 12px; color: #4a6071;">Source: <a href="${sourceUrl}">${sourceUrl}</a></p>` : ""}
    </div>
  `;

  const mailPayload = {
    from,
    to,
    cc: "himanshu.inperson@gmail.com",
    subject,
    text: textLines.join("\n"),
    html,
    replyTo: email,
  };

  await mailer.sendMail(mailPayload);
}

export async function sendPaypalConsultationCustomerReceipt({
  to,
  name,
  referenceId,
  paymentMethod,
  paymentDate,
}) {
  if (!to) return;
  if (!canSendMail()) return;

  const mailer = getMailer();
  const from = mailer.defaultFrom;
  const safeName = String(name || "there").trim() || "there";
  const safeRef = String(referenceId || "Pending").trim();
  const safeMethod = String(paymentMethod || "paypal").trim().toUpperCase();

  const subject = `AheadTerra Consultation Request: ${safeRef}`;
  const text = [
    `Namaste ${safeName},`,
    "",
    "We received your consultation details and saved your reference.",
    `Reference ID: ${safeRef}`,
    `Selected Payment Method: ${safeMethod}`,
    `Request Date: ${paymentDate}`,
    "",
    "Please keep this reference for support and follow-up after you continue to payment.",
    "",
    "- AheadTerra",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2a44;">
      <p>Namaste ${safeName},</p>
      <p>We received your consultation details and saved your reference.</p>
      <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
        <tr><td style="font-weight:700; width: 160px;">Reference ID</td><td>${safeRef}</td></tr>
        <tr><td style="font-weight:700;">Selected Payment Method</td><td>${safeMethod}</td></tr>
        <tr><td style="font-weight:700;">Request Date</td><td>${paymentDate}</td></tr>
      </table>
      <p style="margin-top: 12px;">Please keep this reference for support and follow-up after you continue to payment.</p>
      <p>- AheadTerra</p>
    </div>
  `;

  await mailer.sendMail({ from, to, subject, text, html });
}
