import express from "express";
import rateLimit from "express-rate-limit";
import { getMailer } from "../utils/mailer.js";

const router = express.Router();

const commentLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
});

function normalizeText(value) {
  return String(value || "").trim();
}

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/i;

router.post("/", commentLimiter, async (req, res, next) => {
  try {
    const {
      comment,
      moonHouse,
      moonSign,
      ascSign,
      birthDate,
      birthTime,
      birthPlace,
      email,
      honeypot,
    } = req.body || {};

    if (normalizeText(honeypot)) {
      return res.status(204).end();
    }

    const cleanComment = normalizeText(comment);
    const cleanEmail = normalizeText(email);
    if (!cleanComment) {
      return res.status(400).json({ message: "Please write a comment before sending." });
    }
    if (cleanComment.length < 10) {
      return res.status(400).json({ message: "Please add a little more detail (10+ characters)." });
    }

    const mailer = getMailer();
    const from = mailer.defaultFrom;
    const to = "himanshu@aheadterra.com";

    const subject = "New D1 Moon comment";
    const text = [
      "New D1 Moon comment:",
      "",
      `Moon house: ${normalizeText(moonHouse) || "(not provided)"}`,
      `Moon sign: ${normalizeText(moonSign) || "(not provided)"}`,
      `Ascendant sign: ${normalizeText(ascSign) || "(not provided)"}`,
      birthDate ? `Birth date: ${normalizeText(birthDate)}` : null,
      birthTime ? `Birth time: ${normalizeText(birthTime)}` : null,
      birthPlace ? `Birth place: ${normalizeText(birthPlace)}` : null,
      cleanEmail ? `Email: ${cleanEmail}` : null,
      "",
      `Comment: ${cleanComment}`,
    ].filter(Boolean).join("\n");

    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #1f2a44;">
        <h2 style="margin: 0 0 12px 0;">New D1 Moon comment</h2>
        <table cellpadding="6" cellspacing="0" border="0" style="border-collapse: collapse; width: 100%; max-width: 680px;">
          <tr><td style="font-weight: 700; width: 160px;">Moon house</td><td>${normalizeText(moonHouse) || "(not provided)"}</td></tr>
          <tr><td style="font-weight: 700;">Moon sign</td><td>${normalizeText(moonSign) || "(not provided)"}</td></tr>
          <tr><td style="font-weight: 700;">Ascendant sign</td><td>${normalizeText(ascSign) || "(not provided)"}</td></tr>
          ${birthDate ? `<tr><td style="font-weight: 700;">Birth date</td><td>${normalizeText(birthDate)}</td></tr>` : ""}
          ${birthTime ? `<tr><td style="font-weight: 700;">Birth time</td><td>${normalizeText(birthTime)}</td></tr>` : ""}
          ${birthPlace ? `<tr><td style="font-weight: 700;">Birth place</td><td>${normalizeText(birthPlace)}</td></tr>` : ""}
          ${cleanEmail ? `<tr><td style="font-weight: 700;">Email</td><td>${cleanEmail}</td></tr>` : ""}
        </table>
        <div style="margin-top: 14px;">
          <div style="font-weight: 700; margin-bottom: 6px;">Comment</div>
          <div style="white-space: pre-wrap; background: #f5f5f5; padding: 10px 12px; border-radius: 8px; border: 1px solid #d1d9de;">${cleanComment}</div>
        </div>
      </div>
    `;

    await mailer.sendMail({
      from,
      to,
      subject,
      text,
      html,
      ...(cleanEmail && emailRegex.test(cleanEmail) ? { replyTo: cleanEmail } : {}),
    });

    return res.status(201).json({ message: "Thanks! Your comment was sent." });
  } catch (err) {
    return next(err);
  }
});

export default router;